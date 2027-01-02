// App 7970735 on mench.com: Genie Scorecard (@GenieScorecard): how Genie AI did with what guests wrote, and which topics may go out alone. A tab of Genie AI. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it. Every reading of a guest's message says how it stood, how sure it was and what it took (lookBack, apps/7704294.js), and is added up each time somebody looks:

     an answer          a reading with a reply, from a skill or from what is known of the home and the stay. One nothing answers is read, and is no answer
     by itself          Genie AI sent it, with nobody reading it first
     right              somebody sent it as it was written, says that it was right, or answered the same in all that counts, as an AI model held it against what was sent (apps/7704294.holds.js). Not right: somebody answered
                        otherwise, changed it, set it aside, or says that it was not. What somebody says counts over all of that, and an answer nobody dealt with is not known to be either
     asked again        it was sent, and what the guest wrote next was about the same: it did not settle it
     a topic            what a guest wants, as the tree has it (@GuestWants). It is ready to go out alone once enough of its answers were looked at (@AnswersBeforeATopicGoesAlone) and enough of those were right
                        (@PercentRightForATopicToGoAlone). Whoever runs the space lets it out or takes it back (setAuto, apps/7704294.js); nothing here does that by itself
     what it cost       as each answer says it, in US dollars, with the key of whoever turned reading on

   Only what this member reads is counted: the conversations about the listings Genie is on for, in the space they chose. */
const Sx = require('../say');
const mench = require('../interactions'), N = Number;
const NEED = require('../numbers')({ looked: 'AnswersBeforeATopicGoesAlone', right: 'PercentRightForATopicToGoAlone', shown: 'AnswersShownOfATopic' });

/* ---------- the rules: pure: no database ---------- */
const BECAME = { sent: 'good', edited: 'bad', dismissed: 'bad' }, standsAs = x => (x.states[0] || {}).state || '', went = x => x.states.some(s => s.state === 'sent' || s.state === 'edited' || s.state === 'auto');
/** was an answer right: 'good', 'bad', or '' where nobody can tell @param {any} x a line of lookBack */
const wasRight = x => (!x.reply ? '' : x.said || (standsAs(x) === 'sent' ? 'good' : '') || (x.held === 'good' || x.held === 'bad' ? x.held : '') || BECAME[standsAs(x)] || '');
/** the ones that did not settle it: the next message of the conversation was about the same @param {any[]} list @returns {Set<number>} */
function askedAgain(list) { const last = new Map(), out = new Set(); for (const x of [...list].sort((a, b) => a.id - b.id)) { const had = last.get(x.head); if (had && had.want && x.want && had.want.tag === x.want.tag && went(had)) out.add(had.id); last.set(x.head, x); } return out; }
/** Readings added up: { read, answers, alone, looked, right, again, sure (of a hundred, on average), cost, priced: how many say what they took } @param {any[]} list @param {Set<number>} again */
function tally(list, again) {
  const out = { read: list.length, answers: 0, alone: 0, looked: 0, right: 0, again: 0, sure: 0, cost: 0, priced: 0 };
  for (const x of list) { if (x.cost !== null) { out.cost += x.cost; out.priced++; } if (!x.reply) continue; const was = wasRight(x); out.answers++; out.sure += x.confidence; if (x.states.some(s => s.state === 'auto')) out.alone++; if (was) out.looked++; if (was === 'good') out.right++; if (again.has(x.id)) out.again++; }
  return { ...out, sure: out.answers ? Math.round(out.sure / out.answers) : 0, cost: Math.round(out.cost * 1e6) / 1e6 };
}
/** may a topic go out alone: 'ready', 'few' (too few were looked at), 'poor' (too few of those were right) or 'none' (nothing can answer it) @param {any} t @param {boolean} skill */
const fit = (t, skill) => (!skill ? 'none' : t.looked < NEED.looked ? 'few' : t.right * 100 >= NEED.right * t.looked ? 'ready' : 'poor');
/** How right it was by how sure it said it was, by tens, the surest first: [{ from, to, answers, looked, right }], those with an answer alone @param {any[]} list */
function bySure(list) {
  const out = [90, 80, 70, 60, 50, 0].map(from => ({ from, to: from === 90 ? 100 : from ? from + 9 : 49, answers: 0, looked: 0, right: 0 }));
  for (const x of list) if (x.reply) { const b = out.find(o => x.confidence >= o.from), was = wasRight(x); b.answers++; if (was) b.looked++; if (was === 'good') b.right++; }
  return out.filter(b => b.answers);
}

/* `genie`: Genie AI (apps/7704294.js), which knows what it read and what may go out */
module.exports = ({ q, pub, genie, skills }) => {
  const Say = pub.Say, back = days => Math.max(1, Math.min(365, Math.round(N(days)) || 30));
  /* GET /api/geniescorecard?space=&days=: a space, all of it added up and topic by topic: those guests asked about first, the most asked first, and the rest in the order of the tree. ?topic= (a hashtag, or '-' for what is about none of
     them): the answers of one, the newest first */
  async function page(me, { space = '', days = '', topic = '' } = {}) {
    if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const spaces = await skills.spacesOf(me), want = String(space).replace(/^@/, '').toLowerCase(), p = spaces.find(x => x.handle.toLowerCase() === want) || spaces[0]; if (!p) return { ok: true, ready: true, none: true };
    const [all, tree, auto, reader] = await Promise.all([genie.lookBack(me, { days: back(days) }), genie.wants.page(me, { space: p.handle }), genie.autoOf(p), genie.readBy(me)]); if (!all || tree.loading) return { ok: true, ready: true, loading: true };
    const list = all.filter(x => x.space === p.id), again = askedAgain(list), out = { ok: true, ready: true, may: true, spaces: spaces.map(x => ({ handle: x.handle, name: x.name })), space: p.handle, runs: !!p.runs, days: back(days), reader, auto: { on: auto.on, sure: auto.sure }, need: { looked: NEED.looked, right: NEED.right } };
    const by = new Map(); for (const x of list) { const k = x.want ? x.want.tag.toLowerCase() : ''; by.set(k, [...(by.get(k) || []), x]); }
    const known = new Set(tree.wants.map(w => w.tag.toLowerCase())), rows = tree.wants.map((w, i) => { const of = by.get(w.tag.toLowerCase()) || [], t = tally(of, again), skill = w.by.find(s => !s.old) || w.above, out$ = auto.topics.find(x => x.id === w.id); return { i, w, of, t, skill, goes: out$ ? out$.sure : 0 }; })
      .filter(r => r.of.length || r.goes || !(r.w.group && !r.w.depth))      // (a group at the top gathers wants, and is asked about by itself seldom)
      .sort((a, b) => b.t.read - a.t.read || a.i - b.i), any = !!(tree.free || []).length, line = r => ({ tag: r.w.tag, name: r.w.name, skill: r.skill ? { tag: r.skill.tag, name: r.skill.name } : null, goes: r.goes, fit: fit(r.t, !!r.skill || r.t.answers > 0 || any), ...r.t });      // (goes: how sure it has to be to go out alone, 0 where it does not. any: skills that are beside no topic are looked through for every one of them)
    const other = [...by].filter(([k]) => !known.has(k)).flatMap(([, of]) => of);      // what no topic of the tree is about, or one that is there no more
    if (topic) {
      const one = rows.find(r => r.w.tag.toLowerCase() === String(topic).replace(/^#/, '').toLowerCase()), of = topic === '-' ? other : one ? one.of : null; if (!of) throw new Say(Sx('SayChooseWhatTheGuestWantsFromTheList', "Choose what the {guest} wants from the list"));
      const some = of.slice(0, NEED.shown), heads = new Map((some.length ? await mench.intents(q, { id: [...new Set(some.map(x => x.head))] }, 'id, hashtag') : []).map(h => [N(h.id), h.hashtag]));
      return { ...out, topic: { ...(one ? line(one) : { tag: '-', name: '', skill: null, goes: 0, fit: 'none', ...tally(of, again) }), more: of.length - some.length,
        list: some.map(x => ({ reading: x.tag, time: x.time, thread: heads.get(x.head) || '', listing: x.listing, asked: x.asked, intent: x.intent, skill: x.skill, known: x.known, confidence: x.confidence, reply: x.reply || '', note: x.note || '', became: standsAs(x) === 'read' ? '' : genie.STANDS.name(standsAs(x)), said: x.said, held: x.held || undefined, why: x.why || undefined, again: again.has(x.id) || undefined, cost: x.cost })) } };
    }
    return { ...out, all: tally(list, again), topics: rows.map(line), other: other.length ? tally(other, again) : undefined, sure: bySure(list) };
  }
  // the number beside its tab: of the answers of the last 30 days somebody looked at, how many of a hundred were right. null where none was
  async function count(me) { const all = me && !me.viaKey ? await genie.lookBack(me, { days: back('') }) : null; if (!all) return null; const t = tally(all, new Set()); return t.looked ? Math.round(t.right / t.looked * 100) : null; }
  return { page, count };
};
Object.assign(module.exports, { wasRight, askedAgain, tally, fit, bySure });
