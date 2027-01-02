// App 3541686 on mench.com: Messages (@Messages). How a conversation stands for somebody, said in one way whoever it is with.
// What Mench is, in full: https://mench.com/about
'use strict';
/* It stands on a list, for whoever says so, and the value says how. There is a list for each thing that can be said of one:

     read       @ConversationRead       up to where they read it, 0 where they marked it unread
     done       @PMSConversationDone    up to where they dealt with it (one with a guest is done for everybody who reads it: its first intent references that entity itself, 3541686.js)
     starred    @ConversationStarred    1, or 0
     priority   @ConversationPriority   1, or 0
     snoozed    @ConversationSnoozed    the moment it comes back. A moment that is past makes it pending by hand, until it is answered or done
     begun      @MessageBegun           what they began to write in it and did not send. Of a conversation with a guest the moment it was written says that they are writing (`writing`), and to others nothing but that

   A conversation that begins with an intent (a guest's, an email, a chat of a few people) stands there by that intent: List Intent, the list, whoever says it, the intent. One with an entity (a person, an AI
   model, a space, an app) begins with none: whoever says it is placed under the list, and the number of that link is whom the conversation is with (Include). So one question finds what somebody starred, or
   what they read last, whatever kind of conversation it is.

   Up to where: of a guest's the second it was read, since its messages are as old as their service says; of a member's own the number of the newest interaction that stood there. The newest of each stands, and
   takes the place of the one the same member wrote before it. What was said before stays in Mench's history: that is how the eye beside a message knows when it was looked at (`reads`).

   Of a member's own all of it was one value once, "@… 4390112, @… 4390112, @…", on a View of whom it was with. `kept` reads one, `anew` says it as it is said now, once, as their conversations are read. */
const mench = require('../interactions'), together = require('../together'), { firstId } = require('../listed');
const { INCLUDE, SEEN_ENTITY, SEEN_INTENT, LISTED_INTENT: LISTED } = require('../ids');
const LISTS = { read: 'ConversationRead', done: 'PMSConversationDone', starred: 'ConversationStarred', priority: 'ConversationPriority', snoozed: 'ConversationSnoozed', begun: 'MessageBegun' };
const SAYS = require('../named')({ read: 'ConversationRead', done: 'MessagesDone', unread: 'MessagesShowUnread', pending: 'MessagesPending', starred: 'MessagesShowStarred', priority: 'MessagesShowPriority', snoozed: 'MessagesSnoozed' });
const WAS = 'in messages: ', MARK = col => `(${SAYS.at(col, 'read')} OR ${col} LIKE '${WAS}%')`, UNMARKED = col => `${MARK(col)} IS NOT TRUE`;      // (WAS: how Mench's history says it)
const N = Number, AT = a => `${a}.entity_out IS NULL AND ${a}.intent_out IS NULL`, isMark = value => SAYS.of(value) === 'read' || String(value || '').startsWith(WAS);

/** What a mark said while all of it was one value. Pure */
function kept(value) {
  const out = { read: 0, done: 0, unread: false, pending: false, starred: false, priority: false, snoozed: 0 }, t = String(value || ''), was = t.startsWith(WAS); if (!was && SAYS.of(t) !== 'read') return out;
  for (const part of (was ? t.slice(WAS.length) : t).split(', ')) { const [word, v] = part.split(' '), k = was ? word : SAYS.of(word); if (k in out) out[k] = k === 'read' || k === 'done' ? N(v) || 0 : k === 'snoozed' ? Date.parse(v) || 0 : true; }
  return out;
}
/** The same, each on its list: what is said there now. Pure. `then`: the moment the mark was written */
const apart = (s, then) => ({ ...(s.unread ? { read: '0' } : s.read ? { read: String(s.read) } : {}), ...(s.done ? { done: String(s.done) } : {}), ...(s.starred ? { starred: '1' } : {}), ...(s.priority ? { priority: '1' } : {}),
  ...(s.snoozed || s.pending || s.unread ? { snoozed: new Date(s.snoozed || then).toISOString() } : {}) });

/** How a conversation stands for whoever said these things of it, before they say any. `unread`, `over`, `slept`, `wrote`: the number of the link that says it is unread, done, snoozed, and what they began to write in it;
    `ahead`: the moment a snooze ends was still to come as it was said (one that was past is how a member says that it is pending) */
const bare = () => ({ read: 0, unread: 0, done: 0, over: 0, starred: false, priority: false, snoozed: 0, slept: 0, ahead: false, begun: '', wrote: 0 });
/** One link more. Pure. `at`: its number; `time`: when it was written */
function put(s, k, value, at, time) {
  const v = String(value ?? '');
  if (k === 'read') { s.read = N(v) || 0; s.unread = s.read ? 0 : at; } else if (k === 'done') { s.done = N(v) || 0; s.over = at; } else if (k === 'snoozed') { s.snoozed = Date.parse(v) || 0; s.slept = at; s.ahead = s.snoozed > new Date(time || 0).getTime(); } else if (k === 'begun') { s.begun = v; s.wrote = at; } else s[k] = v === '1';
  return s;
}
/** What is so of a member's own conversation today. Pure. `s`: how it stands; `mine`: the number of their last message; `waits`: what there is of the other side, [{ id, seen, … }].
    Gives { left: what is neither answered nor dealt with, asleep: it is snoozed, woke: a snooze ran out, hand: that, or somebody said that it is pending or unread, fresh: that makes it unread } */
function stands(s, mine, waits, now) {
  const left = waits.filter(x => x.id > Math.max(s.done, mine)), holds = at => at > 0 && mine <= at && s.over <= at, slept = s.snoozed > 0 && holds(s.slept);      // (holds: nothing was answered since it was said, and it was not done since)
  const back = slept && s.snoozed <= now, woke = back && s.ahead, unread = holds(s.unread);
  return { left, asleep: slept && s.snoozed > now && left.every(x => x.id <= s.slept), woke, hand: back || unread, fresh: woke || unread };
}

module.exports = ({ q, pool, idsOf }) => {
  /** The lists by what the code calls them, each with its number; 0 for one Mench does not hold yet */
  const lists = async () => { const at = await idsOf(q, Object.values(LISTS)); return Object.fromEntries(Object.entries(LISTS).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); };
  const named = L => new Map(Object.entries(L).filter(([, id]) => id).map(([k, id]) => [id, k])), group = c => c.kind === 'groups' && c.first;
  /** where what is said of a conversation of a member's own stands: at its first intent, or with whom it is */
  const placeOf = c => (group(c) ? { intent: c.first } : { entity: c.who[0] });

  /** How a member's own conversations stand for them: Map(key → how), those they said nothing of left out. `rows`: [{ key, kind, who, first }] */
  async function of(me, rows) {
    const what = named(await lists()), ids = [...what.keys()], few = new Map(rows.filter(group).map(c => [c.first, c.key])), out = new Map(); if (!ids.length) return out;
    const sql = 'l.value, c.time, ' + firstId('c') + ' AS at', [one, several] = await Promise.all([mench.links(q, { with: { c: 'id' }, entity_out: me.id, entity_in: ids, entity_creator: me.id, entity_type: INCLUDE, alone: true, num: mench.SOME }, 'l.id, l.entity_in AS list, l.num AS whom, ' + sql, 'l.id'),
      few.size ? mench.links(q, { with: { c: 'id' }, entity_in: me.id, entity_out: ids, intent_in: [...few.keys()], entity_creator: me.id, entity_type: LISTED, intent_out: mench.NONE }, 'l.id, l.entity_out AS list, l.intent_in AS whom, ' + sql, 'l.id') : []]);
    for (const [links, keyOf] of [[one, l => String(l.whom)], [several, l => few.get(N(l.whom))]]) for (const l of links) { const key = keyOf(l); if (!out.has(key)) out.set(key, bare()); put(out.get(key), what.get(N(l.list)), l.value, N(l.at) || N(l.id), l.time); }
    return out;
  }
  /** What a member says of a conversation from now on, where it is something else than they said last: { read, done, starred, priority, snoozed, begun }, each as its value, null for nothing. `at`: { intent } or
      { entity }; `shared`: others say it of the same conversation too, and the newest of all stands: that it says nothing is said as well. Gives how many links were written. Inside a change (together.js) */
  async function say(run, site, me, at, says, shared = false) {
    const L = await lists(), want = Object.entries(says).filter(([k]) => L[k]), ids = want.map(([k]) => L[k]); if (!ids.length) return 0;
    const had = await mench.links(run, at.intent ? { entity_in: me.id, entity_out: ids, intent_in: at.intent, entity_creator: me.id, entity_type: LISTED, intent_out: mench.NONE } : { entity_out: me.id, entity_in: ids, num: at.entity, entity_creator: me.id, entity_type: INCLUDE, alone: true }, `id, ${at.intent ? 'entity_out' : 'entity_in'} AS list, value`, 'id'); let n = 0;
    for (const [k, value] of want) {
      const last = had.filter(l => N(l.list) === L[k]).pop(), v = value === null || value === '' ? null : String(value); if (!shared && (last ? (last.value ?? null) === v : v === null)) continue;      // (of what others say it too the newest stands, so it is said again)
      if (v === null && !shared) await mench.takeBack(run, site.id, me.id, N(last.id));
      else await mench.write(run, site.id, me.id, at.intent ? LISTED : INCLUDE, { ...(at.intent ? { entity_in: me.id, entity_out: L[k], intent_in: at.intent } : { entity_in: L[k], entity_out: me.id, num: at.entity }), value: v, replaces: last ? N(last.id) : undefined });
      n++;
    }
    return n;
  }

  /** What a member began to write in the conversations that begin with an intent, and did not send: Map(that intent → { text, at: the number of the link that says it }). `intent`: of one alone */
  async function begun(me, intent) {
    const L = await lists(), out = new Map(); if (!L.begun) return out;
    for (const l of await mench.links(q, { entity_in: me.id, entity_out: L.begun, intent_in: intent || mench.SOME, entity_creator: me.id, entity_type: LISTED, intent_out: mench.NONE, value: mench.SOME }, 'l.id, l.intent_in AS intent, l.value', 'l.id')) out.set(N(l.intent), { text: l.value, at: N(l.id) });
    return out;
  }
  /** Who of these, but for the member who asks, began to write in the conversations that begin with an intent, and when they last wrote something: Map(that intent → [{ who, at }]), the last first. What they wrote is not asked for: nobody is told it */
  async function writing(me, who) {
    const L = await lists(), others = who.filter(id => id !== me.id), out = new Map(); if (!L.begun || !others.length) return out;
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_in: others, entity_out: L.begun, intent_in: mench.SOME, entity_type: LISTED, intent_out: mench.NONE, value: mench.SOME, if: 'l.entity_creator = l.entity_in' }, 'l.entity_in AS who, l.intent_in AS intent, c.time', 'l.id DESC')) out.set(N(l.intent), [...(out.get(N(l.intent)) || []), { who: N(l.who), at: new Date(l.time).getTime() }]);
    return out;
  }
  /** Who read a conversation of a member's own, when, and up to which interaction, the oldest first: [{ who, at, upto }], as Mench's history has it. `c`: the conversation; `others`: whoever else is in it */
  async function reads(me, c, others) {
    const L = await lists(), all = [me.id, ...others], first = c.kind === 'groups' ? c.first : 0, whom = c.kind === 'spaces' ? c.who[0] : me.id; if (c.kind === 'groups' && !first) return [];
    const given = { me: me.id, x: c.who[0], whom, others }, rows = await Promise.all([
      !L.read ? [] : mench.interactions(q, first ? { intent_in: first, entity_type: LISTED, entity_out: L.read, entity_in: all } : { entity_type: INCLUDE, entity_in: L.read, if: '((c.entity_out = :me AND c.num = :x) OR (c.num = :whom AND c.entity_out = ANY(:others::bigint[])))', given }, `c.${first ? 'entity_in' : 'entity_out'} AS who, c.time, c.value`, 'c.id'),
      mench.interactions(q, first ? { intent_in: first, entity_type: SEEN_INTENT, entity_in: all, if: MARK('c.value') } : { entity_type: SEEN_ENTITY, if: `${MARK('c.value')} AND ((c.entity_out = :me AND c.entity_in = :x) OR (c.entity_in = :whom AND c.entity_out = ANY(:others::bigint[])))`, given }, `c.${first ? 'entity_in' : 'entity_out'} AS who, c.time, c.value`, 'c.id')]);
    return rows.flat().map(r => ({ who: N(r.who), at: r.time, upto: isMark(r.value) ? kept(r.value).read : N(r.value) || 0 })).filter(r => r.upto).sort((a, b) => new Date(a.at) - new Date(b.at));
  }

  // what a member said of their conversations before each thing had a list of its own, said anew in their name: looked for once, as their conversations are read first
  const looked = new Set();
  async function anew(me, rows) {
    const L = await lists(); if (looked.has(me.id) || !L.read || !L.done) return 0;
    const few = rows.filter(group), find = run => Promise.all([mench.links(run, { with: { c: 'id' }, entity_out: me.id, entity_type: SEEN_ENTITY, entity_creator: me.id, alone: true, if: MARK('l.value') }, 'l.id, l.entity_in AS entity, l.value, c.time, c.entity_domain AS site', 'l.id'),
      few.length ? mench.links(run, { with: { c: 'id' }, entity_in: me.id, intent_in: few.map(c => c.first), entity_type: SEEN_INTENT, entity_creator: me.id, if: `${AT('l')} AND ${MARK('l.value')}` }, 'l.id, l.intent_in AS intent, l.value, c.time, c.entity_domain AS site', 'l.id') : []]).then(x => x.flat());
    const n = !(await find(q)).length ? 0 : await together(pool, async run => { let n = 0;
      for (const l of await find(run)) { const says = Object.entries(apart(kept(l.value), Date.parse(l.time))).map(([k, value]) => (l.intent ? { type: LISTED, entity_in: me.id, entity_out: L[k], intent_in: N(l.intent), value } : { type: INCLUDE, entity_in: L[k], entity_out: me.id, num: N(l.entity), value }));
        if (!says.length) await mench.takeBack(run, N(l.site), me.id, N(l.id)); else await mench.writeAll(run, N(l.site), me.id, says.map(x => ({ ...x, replaces: N(l.id) }))); n++; }
      return n; });
    looked.add(me.id); return n;
  }
  return { lists, of, say, reads, anew, placeOf, begun, writing };
};
Object.assign(module.exports, { LISTS, bare, put, stands, kept, apart, MARK, UNMARKED, isMark, WAS });
