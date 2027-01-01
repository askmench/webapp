// App 3904406 on mench.com: Loops (@Loops). When a loop ends by itself.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A loop runs until somebody pauses it, until the day it holds until is over, until what it works toward is reached, or until it has cost what its writer set:

     until when it holds    the last day its intent says, as any intent may (@HoldsUntil, @CheckAgainOn: apps/7723776.until.js)
     what it works toward   the goals and the tasks its intent leads to, each by its hashtag on a line of its own. It ends once every one of them is over: a task that is finished or cancelled, a goal that is reached or whose day is past
     what it may cost       its intent stands on the list @LoopMayCost, the amount in US dollars as the value. It ends once the answers its runs brought have cost that, at list price, all of them together

   All of it is looked at before each run whose time came, and before one that something started (apps/3904406.run.js, endsNow). A loop that ends is paused by Loops itself, the view of the run it did not make says why, and its writer is told once. Set going again, it runs until the same is so once more.
   Run by hand it runs whatever stands here: whoever presses it is there to see. */
const Sx = require('../say');
const mench = require('../interactions'), N = Number, LIST = 'LoopMayCost', { LISTED_INTENT: LISTED } = require('../ids');

/** Why a loop is over, in words, or ''. Pure @param {{ over?: { day: string, asked: boolean }, towards?: { title: string, done?: boolean, past?: boolean }[], most?: number, spent?: number }} at */
function why({ over: day, towards = [], most = 0, spent = 0 }) {
  if (day) return day.asked ? Sx('SayItEndedItWasToBeCheckedOnAndItsWriterHasNotS0rfq', "it ended: it was to be checked on {}, and its writer has not said whether it still holds", day.day) : Sx('SayItEndedWasTheLastDayItHeld6l1q', "it ended: {} was the last day it held", day.day);
  const over = towards.filter(t => t.done || t.past); if (towards.length && over.length === towards.length) { const names = over.map(t => '“' + t.title + '”').join(', '); return over.every(t => !t.done) ? Sx('SayItEndedTheDayOfIsPast21ph', "it ended: the day of {} is past", names) : Sx('SayItEndedIsDone6wwu', "it ended: {} is done", names); }
  return most > 0 && spent >= most ? Sx('SayItEndedItHasCostUSDollarsTheMostItsWriterSet66so', "it ended: it has cost {} US dollars, the most its writer set", spent.toFixed(2)) : '';
}

/* q                  the database
   under(me, ids)     the steps an intent leads to, each with whether it is a task and how it stands (apps/3897375.js);  goals(me): the goals a member reads, each with how far it is (apps/9884069.js)
   past()             which intents hold no more today: Map(id → { day, asked }) (apps/7723776.until.js)
   titles(ids)        the titles of these intents: Map;  spent(intent): what the answers to it cost so far, in US dollars (apps/3895805.costs.js) */
module.exports = ({ q, born, under, goals, titles, spent, past = async () => new Map(), Say }) => {
  const list = async () => N(await born.idOf(q, LIST).catch(() => 0)) || 0;
  // what a loop leads to that can be done: [{ id, tag, title, goal, far, done, past }]
  async function towards(me, intent) {
    const its = ((await under(me, [N(intent)])).get(N(intent)) || []).filter(s => s.task); if (!its.length) return []; const ids = its.map(s => s.id), [far, said] = await Promise.all([goals(me).catch(() => []), titles(ids)]), of = new Map(far.map(g => [N(g.id), g]));
    return its.map(s => { const g = of.get(s.id), t = said.get(s.id) || {}; return { id: s.id, tag: t.tag || '', title: t.title || '', goal: !!g || undefined, far: g ? g.far : undefined, done: !!s.done || (!!g && !g.none && g.far >= 1) || undefined, past: (!!g && g.pace === 'late') || undefined }; });
  }
  const mostOf = async intent => { const at = await list(), [l] = at ? await mench.links(q, { entity_type: LISTED, entity_out: at, intent_out: N(intent), intent_in: mench.NONE }, 'l.id, l.value', 'l.id DESC', 1) : []; return { most: l ? N(l.value) || 0 : 0, link: l ? N(l.id) : 0 }; };
  /** How one loop ends: { over: the day it held until, where that is past, towards, most, spent } @param {any} me its writer @param {number} intent */
  async function of(me, intent) { const [t, m, ended] = await Promise.all([towards(me, intent).catch(() => []), mostOf(intent), past()]); return { over: ended.get(N(intent)), towards: t, most: m.most, spent: await spent(N(intent)).catch(() => 0) }; }
  /** Sets the most it may cost, or takes that back (nothing, or 0) @param {any} site @param {any} me @param {number} intent @param {any} amount */
  async function set(site, me, intent, amount) {
    const at = await list(), typed = String(amount ?? '').replace(/[$,\s]/g, ''), v = typed === '' ? 0 : N(typed), had = await mostOf(intent); if (!at) throw new Say(Sx('SayHowALoopEndsCannotBeSaidHereYet', "How {a loop} ends cannot be said here yet")); if (!(Number.isFinite(v) && v >= 0 && v < 1e7)) throw new Say(Sx('SayALimitIsAnAmountInUSDollarsSuchAs108xzw', "A limit is an amount in US dollars, such as 10"));
    if (v === had.most) return 0; if (!v) { await mench.takeBack(q, site.id, me.id, had.link); return 1; } await mench.write(q, site.id, me.id, LISTED, { entity_in: me.id, entity_out: at, intent_out: N(intent), value: String(Math.round(v * 100) / 100), replaces: had.link || null }); return 1;
  }
  return { of, set, towards };
};
Object.assign(module.exports, { LIST, why });
