// App 7723776 on mench.com: Context (@Context). Until when an intent holds, and who says whether it still does. What Mench is, in full: https://mench.com/about
'use strict';
/* An intent says it on a line of its own, as it gives any other field its value (apps/4592.js):

     "@HoldsUntil 2027-03-01"      the last day it holds
     "@CheckAgainOn 2027-03-01"    the day whoever wrote it is asked in At Work whether it still does (apps/7887041.js)

   After that day no AI model goes by it. It is told among nothing an entity holds, nor of whoever asks (apps/7723776.context.js), it is no rule (apps/10430366.js, apps/7704294.rules.js), no skill (apps/7704290.js), no goal and no decision (apps/7880042.js), no loop runs by it
   (apps/3904406.ends.js), and what gave way to it holds again (apps/3904406.tied.js). One that was to be checked is gone by again once its writer says that it still holds.

   Nothing is written when a day is over: whoever tells a model something asks here which hold no more (`past`). Which day it is says the clock of the project the intent names, or that of the site (zones.js). The intent stays where it is, and its page says how long ago its day
   was. A model that is asked about that very intent is shown it, with its day beside it. */
const mench = require('../interactions'), spaces = require('../spaces'), zones = require('../zones'), { made } = require('../memory'), { MENTION } = require('../ids');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const N = Number, BORN = { until: 'HoldsUntil', check: 'CheckAgainOn' }, DAY = /^\d{4}-\d{2}-\d{2}(?!\d)/;
/** the day before that one @param {string} day */
const before = day => new Date(Date.parse(day + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
/** How one stands on a day: { day: the last it held, asked: its writer has not said yet whether it still holds }, or null while it holds. Pure @param {{ until?: string, check?: string }} x @param {string} today */
const over = (x, today) => (x.until && x.until < today ? { day: x.until, asked: false } : x.check && x.check < today ? { day: x.check, asked: true } : null);

/* q, born         asks the database; the handles things were born with
   change(site, me, body)    changes one line of an intent for whoever may (apps/4592.js)
   Say             what a refusal is thrown as */
module.exports = ({ q, born, change = async () => ({}), Say = Error, now = () => Date.now() }) => {
  const at = () => made('what says until when an intent holds', async () => { const k = await born.idsOf(q, Object.values(BORN)); return { until: N(k[BORN.until.toLowerCase()]) || 0, check: N(k[BORN.check.toLowerCase()]) || 0 }; });
  // what every intent says of it: Map(intent → { until, check, space: the project it names first }). Of two lines that say the same, the one written last
  const said = async () => {
    const k = await at(), both = [k.until, k.check].filter(Boolean); if (!both.length) return new Map();
    return made('until when which intents hold', async () => {
      const out = new Map(), p = await spaces.now(); for (const r of await mench.links(q, { entity_in: both, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.value', 'l.id')) { const day = (DAY.exec(String(r.value || '').trim()) || [])[0]; if (day) out.set(N(r.intent_in), { ...out.get(N(r.intent_in)), [N(r.entity_in) === k.until ? 'until' : 'check']: day }); }
      for (const r of out.size ? await mench.links(q, { intent_in: [...out.keys()], entity_in: [...p.byId.keys()], entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in', 'l.id DESC') : []) out.get(N(r.intent_in)).space = N(r.entity_in);
      return out;
    }, { names: m => [...both, ...m.keys()] });
  };
  // the day it is for one of them
  const clock = async () => { const z = await zones.now(q), days = new Map(); return x => { const zone = z.of(x.space || 0); if (!days.has(zone)) days.set(zone, zones.dayIn(zone, now())); return days.get(zone); }; };

  /** Which intents hold no more today: Map(each → { day: the last day it held, asked: whether its writer was asked and has not said yet }) */
  async function past() { const all = await said(), out = new Map(); if (!all.size) return out; const today = await clock(); for (const [id, x] of all) { const o = over(x, today(x)); if (o) out.set(id, o); } return out; }

  /** Which say until when they hold, and still do: an AI model that is told one is told to mind its day */
  async function lasts() { const all = await said(); if (!all.size) return new Set(); const today = await clock(); return new Set([...all].filter(([, x]) => x.until && !over(x, today(x))).map(([id]) => id)); }

  /** What waits for a member: what they wrote, and were to be asked about by now. A line of At Work each: { kind: 'until', intent, day, over: no AI model goes by it until they say, at } @param {any} me */
  async function waits(me) {
    if (!me || !me.id || me.viaKey) return []; const all = await said(), today = await clock(), due = [...all].filter(([id, x]) => x.check && x.check <= today(x) && !(x.until && x.until < today(x))); if (!due.length) return [];
    const mine = new Set((await mench.intents(q, { id: due.map(([id]) => id), entity_creator: N(me.id) }, 'id')).map(r => N(r.id)));
    return due.filter(([id]) => mine.has(id)).map(([id, x]) => ({ kind: 'until', intent: id, day: x.check, over: x.check < today(x), at: Date.parse(x.check + 'T12:00:00Z') }));
  }
  /** The line of an intent that says it: `field` one of the two by the name it was born with, `day` a day that is not over where it is @param {any} field @param {any} day @param {number} [space] the project it is for */
  async function line(field, day, space = 0) {
    const k = await at(), which = Object.keys(BORN).find(x => BORN[x] === String(field)), id = which && k[which], [u] = id ? await mench.entities(q, { id }, 'handle') : [], d = String(day || '').trim(); if (!u) return '';
    if (!DAY.test(d) || d.length !== 10 || d < (await clock())({ space })) throw new Say(Sx('SayChooseADayThatIsStillToCome', "Choose a day that is still to come")); return '@' + u.handle + ' ' + d;
  }
  /** POST /api/context/holds { intent: its hashtag, holds: whether it still does, again: the next day to ask, where there is to be one }. What does no more keeps the day it was to be checked as the last it held @param {any} site @param {any} me @param {any} body */
  async function say(site, me, body = {}) {
    const k = await at(), tag = String(body.intent || '').replace(/^#/, ''), [p] = /^[A-Za-z0-9]{1,55}$/.test(tag) ? await mench.intents(q, { named: tag }, 'id, hashtag') : [], x = p && (await said()).get(N(p.id)); if (!x || !x.check) throw new Say(Sx('SayThatWasSaidAlreadyOrIsNotThereAnyMore5l3q', "That was said already, or is not there any more"));
    const called = new Map((await mench.entities(q, { id: [k.until, k.check].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])), today = (await clock())(x), again = String(body.again || '').trim(), one = { intent: p.hashtag, field: called.get(k.check), was: x.check }; if (body.holds !== false && again && !(DAY.test(again) && again > today)) throw new Say(Sx('SayChooseADayThatIsStillToCome', "Choose a day that is still to come"));
    return change(site, me, body.holds === false ? { ...one, to: called.get(k.until), value: x.check < today ? x.check : before(today) } : again ? { ...one, value: again } : { ...one, gone: true });
  }
  return { past, lasts, waits, line, say };
};
Object.assign(module.exports, { BORN, over, before });
