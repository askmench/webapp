// App 11211337 on mench.com: Guest Care (@GuestCare). How fast guests are answered, home by home, and what they ask there. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written for it. A conversation with a guest is a row of turns:

     a turn        what a guest wrote, from their first message that nobody had answered, until somebody answers it. What a program wrote answers nobody: a message every guest gets, or a line of the service itself. Who such a
                   writer is says the line "a program wrote a message" of #KnowWhatOtherServicesMean. One that nobody answered counts only while its guest waits, as Messages has it: "Thank you" needs no answer
     half          of the turns that were answered, half were within so many minutes
     in time       of a hundred turns, how many were answered within @MinutesToAnswerAGuest. One that waits longer than that already is not in time, and one that waits less is not known yet
     the longest   the turn that waited longest, waiting still or answered since, and the conversation it stands in
     asked         what guests wanted most in the conversations about that home, as Genie AI read them (lookBack, apps/7704294.js)

   The home whose guest waits longest right now stands first, then whichever took longest for half of its guests. Two of these are numbers a key result can take by itself (apps/9884069.numbers.js). No AI model is asked. */
const mench = require('../interactions'), { REPLY } = require('../ids'), { means } = require('../theirwords'), listOrder = require('../listorder');
const N = Number, MAY = require('../numbers')({ soon: 'MinutesToAnswerAGuest', asked: 'WantsNamedOfAHome' });

/* ---------- the rules: pure: no database ---------- */
const WAY = { '←': 'in', '→': 'out', '•': 'note' };
/** What the line in brackets says that opens a message (read, apps/3541686.js): { way, program: no person wrote it } @param {string | null} line */
function saidBy(line) { const m = /^\[\s*(.)\s*([^\]]*)\]/u.exec(String(line || '')), way = (m && WAY[m[1]]) || 'out', parts = m ? m[2].split(' · ').map(x => x.trim()) : [], who = parts[/^\d{4}-\d\d-\d\d/.test(parts[0] || '') ? 1 : 0] || ''; return { way, program: way === 'out' && who.split(',').some(x => x.trim() && means('program', x, true)) }; }
/** The turns of one conversation: [{ at, took: how many seconds until somebody answered, null where nobody did }] @param {{ sec: number, way: string, program?: boolean }[]} messages the oldest first */
function turnsOf(messages) {
  const out = []; let open = null;
  for (const m of messages) { if (m.way === 'in') { if (!open) out.push(open = { at: m.sec, took: null }); } else if (m.way === 'out' && !m.program && open) { open.took = Math.max(0, m.sec - open.at); open = null; } }
  return out;
}
/** Turns added up: { asked, half: minutes, or null, soon: of a hundred, or null, longest: the one that waited longest } @param {{ at: number, took: number | null, waits?: number }[]} turns those that count: answered, or waiting for so many seconds @param {number} within seconds */
function summed(turns, within) {
  const took = turns.filter(t => t.took !== null).map(t => N(t.took)).sort((a, b) => a - b), k = took.length, half = k ? (k % 2 ? took[(k - 1) / 2] : (took[k / 2 - 1] + took[k / 2]) / 2) : null, known = turns.filter(t => t.took !== null || N(t.waits) > within), len = t => (t.took === null ? N(t.waits) : t.took);
  return { asked: turns.length, half: half === null ? null : Math.round(half / 60), soon: known.length ? Math.round(known.filter(t => t.took !== null && t.took <= within).length / known.length * 100) : null, longest: turns.reduce((a, t) => (!a || len(t) > len(a) ? t : a), /** @type {any} */ (null)) };
}

/* `inbox`: Messages (index);  `genie`: Genie AI, what it read (lookBack) */
module.exports = ({ q, inbox, genie, now = Date.now }) => {
  // the turns of these conversations since a moment: Map(a conversation's first intent → its turns)
  async function turns(rows, from) {
    const out = new Map(), heads = rows.map(r => N(r.intent)), began = new Map(rows.map(r => [N(r.intent), N(r.began)])), LINE = `substring(p.body from E'\\n\\n(\\\\[[^\\\\]\\n]*\\\\])')`; if (!heads.length) return out;
    const put = (head, sec, line) => { const had = out.get(head) || []; had.push({ sec, ...saidBy(line) }); out.set(head, had); };
    // (a turn that began a little earlier is known by what stands before it: so each is read from two weeks before)
    const [first, rest] = await Promise.all([mench.intents(q, { id: heads }, 'p.id, ' + LINE + ' AS line'), mench.links(q, { with: { p: 'intent_in' }, entity_type: REPLY, intent_out: heads, intent_in: mench.SOME, num: { from: from - 14 * 86400 } }, 'l.intent_out AS head, l.num AS sec, ' + LINE + ' AS line', 'l.num, l.id')]);
    for (const r of first) { const sec = began.get(N(r.id)) || 0; if (sec >= from - 14 * 86400) put(N(r.id), sec, r.line); } for (const r of rest) put(N(r.head), N(r.sec), r.line);
    for (const [head, list] of out) out.set(head, turnsOf(list.sort((a, b) => a.sec - b.sec)).filter(t => t.at >= from || t.took === null));
    return out;
  }
  /** Every turn of the last `days` in the conversations this member reads: { turns: [{ at, took, waits, head, home: the listing it is about }], rows } or null while they are still being read. `of`: about these listings (ids) alone @param {any} me @param {{ days: number, of?: Set<number> | null }} how */
  async function read(me, { days, of = null }) {
    const ix = await inbox.index(me).catch(() => null); if (!ix || !ix.rows || ix.waiting) return null;
    const sec = Math.floor(now() / 1000), from = sec - days * 86400, rows = ix.rows.filter(r => r.kind === 'Conversations' && r.listing && r.last >= from && !r.gone && (!of || of.has(N(r.listing)))), at = await turns(rows, from), out = [];
    for (const r of rows) for (const t of at.get(N(r.intent)) || []) if (t.took !== null) out.push({ ...t, head: N(r.intent), home: N(r.listing) }); else if (r.waits) out.push({ ...t, waits: sec - t.at, head: N(r.intent), home: N(r.listing) });
    return { turns: out, rows, names: ix.listings };
  }
  /** What the page shows: { days, soon: the minutes that count as in time, all, rows: [{ listing: { h, t }, asked, half, soon, longest: { minutes, waits, at, thread }, wants: [{ name, n }] }] } @param {any} me @param {{ days: number, of?: Set<number> | null }} how */
  async function page(me, how) {
    const got = await read(me, how); if (!got) return null; const within = MAY.soon * 60, by = new Map(), head$ = new Map(got.rows.map(r => [N(r.intent), N(r.listing)])), wants = new Map(), minutes = t => Math.round((t.took === null ? t.waits : t.took) / 60);
    for (const t of got.turns) by.set(t.home, [...(by.get(t.home) || []), t]); const readings = await genie.lookBack(me, { days: how.days }).catch(() => null);
    for (const x of readings || []) { const home = head$.get(N(x.head)); if (!home || !x.want) continue; const m = wants.get(home) || new Map(), w = m.get(x.want.tag) || { name: x.want.name, n: 0 }; w.n++; m.set(x.want.tag, w); wants.set(home, m); }
    const rows = [...by].map(([home, turns]) => ({ home, ...summed(turns, within), waits: Math.max(0, ...turns.filter(t => t.took === null).map(t => N(t.waits))) })).filter(r => got.names.has(r.home)), tags = new Map((rows.length ? await mench.intents(q, { id: [...new Set(rows.map(r => r.longest.head))] }, 'id, hashtag') : []).map(h => [N(h.id), h.hashtag]));
    rows.sort((a, b) => b.waits - a.waits || N(b.half) - N(a.half) || listOrder.titles(got.names.get(a.home).name, got.names.get(b.home).name)); const all = summed(got.turns, within), open = got.turns.filter(t => t.took === null);
    return { days: how.days, soon: MAY.soon, late: readings === null || undefined, all: { asked: all.asked, half: all.half, soon: all.soon, waiting: open.length, since: open.length ? Math.round(Math.max(...open.map(t => N(t.waits))) / 60) : 0 },
      rows: rows.map(r => { const l = got.names.get(r.home); return { listing: { h: l.handle, t: l.name }, asked: r.asked, half: r.half, soon: r.soon, longest: { minutes: minutes(r.longest), waits: r.longest.took === null || undefined, at: new Date(r.longest.at * 1000).toISOString(), thread: tags.get(r.longest.head) || '' }, wants: [...(wants.get(r.home) || new Map()).values()].sort((a, b) => b.n - a.n).slice(0, MAY.asked) }; }) };
  }
  /** For a goal: of what guests wrote about these listings, or about any, how much was answered in time, and within how many minutes half of it was: { soon: [%, from how many], half: [minutes, from how many] }, each null where nothing says it; undefined while it is still being read */
  async function numbers(me, { days, of = null }) { const got = await read(me, { days, of }); if (!got) return undefined; const s = summed(got.turns, MAY.soon * 60), k = got.turns.filter(t => t.took !== null).length; return { soon: s.soon === null ? null : [s.soon, s.asked], half: s.half === null ? null : [s.half, k] }; }
  return { page, numbers };
};
Object.assign(module.exports, { saidBy, turnsOf, summed });
