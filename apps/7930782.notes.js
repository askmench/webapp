// App 7930782 on mench.com: Payout Monitor (born @Reconciliation). What was done about a payout, written right on it. What Mench is, in full: https://mench.com/about
'use strict';
/* Somebody asked a channel for its money, charged a card once more, or was told when it comes. That is an intent, which references @DoneAboutAPayout and each reservation it is about, a line each:

     Asked Booking.com, they pay by January 9

     @DoneAboutAPayout
     @S00000000000040
     @HoldsUntil 2027-01-09          the day it is to be there by, where somebody named one
     ;@<the project its listing is of, or its writer alone>

   So whoever opens the reservation finds it, an AI model that is asked about it is told it, and it is answered, changed and archived as any other intent is. It may say what a host is paid, so it is read by whoever runs the project, and by
   nobody else there (@OnlyWhoRunsTheSpace). Any intent that says these lines is one, whoever wrote it, and wherever.

   Up to the day it names the payout waits: it is not called overdue (weighed, apps/7930782.board.js). The day after it is again, and nothing is written for that. Of several, the newest that names a day counts. */
const mench = require('../interactions'), { MENTION } = require('../ids'), { dayNo } = require('./7930787.pace');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const N = Number, BORN = { kind: 'DoneAboutAPayout', until: 'HoldsUntil' }, DAY = /^\d{4}-\d{2}-\d{2}(?!\d)/;
const SAYS = require('../numbers')({ words: 'CharactersInAnIntent' });

/** The intent of some of them. Pure @param {{ words: string, stays: string[], until?: string, kind: string, holds: string, to: string }} w all but the words and the day by its handle */
const written = ({ words, stays, until = '', kind, holds, to }) => [words.trim(), '', '@' + kind, ...stays.map(h => '@' + h), ...(until ? ['@' + holds + ' ' + until] : []), ';@' + to].join('\n');
/** The day a payout waits for, by what was written about it up to a moment: that of the newest that names one, else undefined. Pure @param {{ at: number, until?: number }[]} notes the newest first @param {number} [by] */
const waits = (notes, by = Infinity) => (notes.find(x => x.until && x.at < by) || {}).until;

/* readable(id)        in SQL, whether the member of this number may read the intent `p`   says(rows, me)   the words of intents as this member reads them, by their number
   write(site, me, text)   writes an intent as this member   spaces   the spaces there are */
module.exports = ({ q, pub, born, readable, says, write, spaces }) => {
  const at = async () => { const k = await born.idsOf(q, Object.values(BORN)); return { kind: N(k[BORN.kind.toLowerCase()]) || 0, until: N(k[BORN.until.toLowerCase()]) || 0 }; };
  /** What was written about these stays, as far as this member reads it: Map(stay → [{ h: its hashtag, says, by: who wrote it, at: when, until: the day it names }]), the newest first @param {any} me @param {{ has: (id: number) => boolean }} stays */
  async function of(me, stays) {
    const k = await at(), out = new Map(); if (!k.kind) return out;
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: k.kind, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: readable(me.id) }, `DISTINCT p.id, p.hashtag, p.entity_creator AS creator, ${pub.TITLE_PLAIN('p.body')} AS body`, 'p.id DESC'); if (!rows.length) return out;
    const ids = rows.map(r => N(r.id)), [lines, times, who, words] = await Promise.all([mench.links(q, { intent_in: ids, entity_in: mench.SOME, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.value', 'l.id'), mench.interactions(q, { id: ids }, 'c.id, c.time'),
      mench.entities(q, { id: [...new Set(rows.map(r => N(r.creator)))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), says(rows, me)]), when = new Map(times.map(r => [N(r.id), new Date(r.time).getTime()])), by = new Map(who.map(u => [N(u.id), { h: u.handle, name: u.name }]));
    for (const r of rows) {
      const id = N(r.id), its = lines.filter(l => N(l.intent_in) === id), day = its.filter(l => N(l.entity_in) === k.until).map(l => (DAY.exec(String(l.value || '').trim()) || [])[0]).filter(Boolean).pop();
      const note = { h: r.hashtag, says: String(words.get(String(r.id)) || '').trim(), by: by.get(N(r.creator)), at: when.get(id) || 0, until: day ? dayNo(day) : undefined }; for (const s of new Set(its.map(l => N(l.entity_in)))) if (stays.has(s)) out.set(s, [...(out.get(s) || []), note]);
    }
    return out;
  }
  /** Writes one about these stays: one intent for each space their listings are of, or for whoever writes it alone. `today`: the day it is there. { ok, notes: how many were written } @param {any} site @param {any} me @param {{ h: string, l: { spaces: number[] } }[]} stays @param {{ words?: any, until?: any, today: string }} w */
  async function put(site, me, stays, { words, until, today }) {
    const k = await at(), say = String(words ?? '').replace(/\r/g, '').trim(), day = String(until ?? '').trim(), held = await spaces.now(), named = new Map((await mench.entities(q, { id: [k.kind, k.until].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])); if (!named.has(k.kind) || !named.has(k.until)) throw new pub.Say(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    if (!stays.length) throw new pub.Say(Sx('SayTickAReservationFirst', "Tick {a reservation} first")); if (!say) throw new pub.Say(Sx('SaySayWhatWasDoneAboutIt', "Say what was done about it")); if (say.length > SAYS.words) throw new pub.Say(Sx('SayThatIsTooLong', "That is too long")); if (day && (!DAY.test(day) || day.length !== 10 || isNaN(dayNo(day)) || day < today)) throw new pub.Say(Sx('SayChooseADayThatIsStillToCome', "Choose a day that is still to come"));
    const to = new Map(); for (const s of stays) { const home = (s.l.spaces || []).map(id => held.byId.get(id)).find(Boolean), h = home ? home.handle : me.handle; to.set(h, [...(to.get(h) || []), s.h]); }
    for (const [h, its] of to) await write(site, me, written({ words: say, stays: its, until: day, kind: named.get(k.kind), holds: named.get(k.until), to: h })); return { ok: true, notes: to.size };
  }
  return { of, put };
};
Object.assign(module.exports, { written, waits });
