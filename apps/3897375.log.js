// App 3897375 on mench.com: Tasks (@tasks). What happened to a task, from its first word to now.  What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written to keep this. Every change of a task is an interaction, and an interaction is never written over, so the whole of it is read from the interactions themselves, each with who wrote it and when:

     made, changed   a version of its intent, and the references that came and went with it: whom it was given to and who was taken off it, whom it names an administrator of it, when it is due and when it may start, what it
                     pays, its space, who reads it, its steps, what it names, its title and its words
     state, step     a status that was set, on it or on one of its steps. `spent`: the time on the clocks that this stopped
     say             a yes or a no that was said to one of its steps. The status a no gives it is not told beside it
     update          what was written under it
     time            a stretch of time that was written by hand, put right or taken away, and one that ended with no status set, because its member went on with another task
     shelf           put away, and brought back

   A change of an intent is its version and, right behind it, the links that came with it (publish.js). Each interaction has a moment of its own, so what follows a version within SOON is of that change. */
const { INTENT, REMOVAL, INCLUDE, NEXT, LISTED_INTENT: LISTED } = require('../ids'), mench = require('../interactions'), given = require('../given'), { ANSWERS } = require('../readers');
const N = Number, SOON = 5000, ms = t => Date.parse(t), near = (a, b) => Math.abs(ms(a) - ms(b)) < SOON;      // thousandths of a second
const REF = /^\s*[-+!?:;.,|=_~^*]{0,2}[@#]\d+(\s.*)?$/;      // a line of an intent as Mench keeps it (every name by its number) that opens with a reference

/** What one change did, of the links that came and went with it. `means`: what a link says of the task, as [kind, number, value, whether the value is told] each; the same said before and
    after is no change. Gives, by kind, each with on (it came), off (it went), or the value it has now and had before
    @param {{ id: any, type: any, e: any, p: any, value: any, wId: any, wType: any, wE: any, wP: any, was: any }[]} rows */
function turned(rows, means) {
  const came = new Map(), went = new Map(), put = (to, said) => { for (const x of said) to.set(x.slice(0, 3).join(' '), x); };
  for (const r of rows) { if (N(r.type) !== REMOVAL) put(came, means({ type: N(r.type), id: N(r.id), e: N(r.e), p: N(r.p), value: r.value })); if (r.wType) put(went, means({ type: N(r.wType), id: N(r.wId), e: N(r.wE), p: N(r.wP), value: r.was })); }
  for (const key of [...came.keys()]) if (went.delete(key)) came.delete(key);
  const out = {};
  for (const [list, on] of [[went, false], [came, true]]) for (const [kind, id, value, told] of list.values()) {
    const of = out[kind] || (out[kind] = new Map()), had = of.get(id) || of.set(id, { id }).get(id);
    had[on ? 'on' : 'off'] = true; if (told) had[on ? 'now' : 'was'] = value;
  }
  return Object.fromEntries(Object.entries(out).map(([kind, of]) => [kind, [...of.values()]]));
}
/** What a version of an intent says besides its references: its title, and its words under it */
function saysOf(value) { const [first, ...rest] = String(value || '').split('\n').slice(1).filter(l => l.trim() && !REF.test(l)).map(l => l.trim()); return { title: first || '', words: rest.join('\n') }; }

module.exports = ({ q, pub, members, limits, spaceIds }) => {
  /** @param {{ id: any, k: any, subs: any[], fields: Map<number, string>, opens: (ids: any[]) => Promise<Map<string, { hashtag: string, title: string }>> }} x
        k: the numbers Tasks goes by; subs: its steps that are tasks themselves; fields: those whose values are told, each with what it counts; opens: which of these intents its reader may open */
  return async function log({ id, k, subs, fields, opens }) {
    const types = (await pub.types(q)).refIds, yn = k.yn ? [k.yn.yes, k.yn.no] : [], states = [...k.stateIds, ...yn];
    const REFS = a => `${a}.entity_out IS NULL AND ${a}.entity_type = ANY($2::bigint[]) AND num_nonnulls(${a}.entity_in, ${a}.intent_out) = 1`;
    // a status was a type of its own once: such an interaction says it by its type, unless it was written again as one on a list, with the time it had
    const STATE = `CASE WHEN c.entity_type = ${LISTED} THEN c.entity_out ELSE c.entity_type END AS state`, SET = `((c.entity_type = ${LISTED} AND c.entity_out = ANY($2::bigint[])) OR (c.entity_type = ANY($2::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.interactions v WHERE v.replaces = c.id AND v.entity_type = ${LISTED})))`;
    const [refs, set, shelf, said, spans] = await Promise.all([
      q(`SELECT c.id, c.time, c.entity_creator AS creator, c.entity_type AS type, c.entity_in AS e, c.intent_out AS p, c.value, v.entity_type AS "wType", v.entity_in AS "wE", v.intent_out AS "wP", v.value AS was, v.id AS "wId" FROM mench.interactions c LEFT JOIN mench.interactions v ON v.id = c.replaces
          WHERE c.intent_in = $1 AND ((c.entity_type = ${INTENT} AND num_nonnulls(c.entity_in, c.entity_out, c.intent_out) = 0) OR (${REFS('c')}))
        UNION ALL SELECT c.id, c.time, c.entity_creator, c.entity_type, NULL, NULL, NULL, v.entity_type, v.entity_in, v.intent_out, v.value, v.id FROM mench.interactions v JOIN mench.interactions c ON c.replaces = v.id AND c.entity_type = ${REMOVAL} WHERE v.intent_in = $1 AND ${REFS('v')} ORDER BY 1`, [id, types]),
      q(`SELECT c.id, c.time, c.entity_creator AS creator, c.intent_in AS p, ${STATE} FROM mench.interactions c WHERE c.intent_out = $1 AND ${SET}
        UNION ALL SELECT c.id, c.time, c.entity_creator, c.intent_in, ${STATE} FROM mench.interactions c WHERE c.intent_out = ANY($3::bigint[]) AND c.intent_in = c.intent_out AND ${SET} ORDER BY 1`, [id, states, subs]),
      k.archive ? q(`SELECT c.id, c.time, c.entity_creator AS creator, true AS on FROM mench.interactions c WHERE c.entity_type = ${LISTED} AND c.entity_out = $2 AND c.intent_out = $1
        UNION ALL SELECT c.id, c.time, c.entity_creator, false FROM mench.interactions v JOIN mench.interactions c ON c.replaces = v.id AND c.entity_type = ${REMOVAL} WHERE v.entity_type = ${LISTED} AND v.entity_out = $2 AND v.intent_out = $1`, [id, k.archive]) : [],
      mench.links(q, { intent_out: id, entity_type: ANSWERS, entity_in: mench.NONE, entity_out: mench.NONE, intent_in: mench.SOME }, 'l.id, l.entity_creator AS creator, l.intent_in AS p, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time'),
      k.time ? q(`SELECT c.id, c.time, c.entity_creator AS creator, c.entity_in AS s, x.id AS gone, x.time AS "goneAt", x.entity_creator AS "goneBy" FROM mench.interactions c LEFT JOIN mench.interactions x ON x.replaces = c.id AND x.entity_type = ${REMOVAL} WHERE c.intent_in = $1 AND c.entity_type = ${LISTED} AND c.entity_out = $2 ORDER BY 1`, [id, k.time.link]) : []]);
    const held = spaceIds(), named = [...new Set(refs.flatMap(r => [N(r.e), N(r.wE)]).filter(Boolean))], folk = new Set(named.length ? (await mench.links(q, { entity_type: INCLUDE, entity_in: await members(), entity_out: named, alone: true }, 'entity_out')).map(r => N(r.entity_out)) : []);
    const means = ({ type, id, e, p, value }) => p ? (type === NEXT ? [['step', p]] : []) : !e || e === k.todo ? [] : fields.has(e) ? [['field', e, value || '', true]] : given.works({ type, id }) && folk.has(e) ? [['given', e]] : given.runs({ type, id }) ? [['runs', e]]
      : [...(held.has(e) ? [['space', e]] : []), ...(limits.includes(type) ? [['reads', e]] : []), ...(held.has(e) || limits.includes(type) ? [] : [[value ? 'field' : 'names', e, value || '']])];
    const out = []; let at = null, before = null;
    for (const r of refs) {
      const by = N(r.creator), version = N(r.type) === INTENT;
      if (version || !at || !near(at.last, r.time) || (at.by !== by && at.what !== 'made')) out.push(at = { id: N(r.id), time: r.time, by, what: out.length || !version ? 'changed' : 'made', rows: [], last: r.time });
      at.last = r.time; if (!version) { at.rows.push(r); continue; }
      const now = saysOf(r.value); if (before) { if (now.title !== before.title) at.title = true; if (now.words !== before.words) at.words = true; } before = now;
    }
    for (const c of out) { c.did = turned(c.rows, means); if (c.what === 'made') c.did = c.did.given ? { given: c.did.given } : {}; delete c.rows; delete c.last; }
    const told = set.map(r => ({ id: N(r.id), time: r.time, by: N(r.creator), ...(yn.includes(N(r.state)) ? { what: 'say', say: N(r.state) === yn[0] ? 'yes' : 'no' } : { what: String(r.p) === String(id) ? 'state' : 'step', state: k.stateOf.get(N(r.state)) }), p: String(r.p) })), noes = told.filter(x => x.say === 'no');
    const last = new Map(); for (const x of told) if (x.what === 'step') { if (x.state === 'Pending' && last.get(x.p) === 'Cancelled') x.was = 'Cancelled'; last.set(x.p, x.state); }      // (opened again: no check was taken off it)
    const stood = told.filter(x => !(x.state === 'Cancelled' && noes.some(y => y.p === x.p && y.by === x.by && near(y.time, x.time))));
    out.push(...stood, ...shelf.map(r => ({ id: N(r.id), time: r.time, by: N(r.creator), what: 'shelf', on: r.on })), ...said.map(r => ({ id: N(r.id), time: r.time, by: N(r.creator), what: 'update', p: String(r.p) })));
    // the stretches of time: one that the clock wrote began when it was written, and ended with a status that was set, which then says how long it was
    const cut = spans.length ? await mench.interactions(q, { with: { 'c2?': 'replaces' }, entity_type: INCLUDE, entity_in: [k.time.from, k.time.to], entity_out: spans.map(r => r.s), alone: true }, 'c.id, c.time, c.entity_creator AS creator, c.entity_in AS f, c.entity_out AS s, c.value, c2.value AS was', 'c.id') : [];
    for (const s of spans) {
      const whose = N(s.creator), span = { start: '', end: '' }, own = cut.filter(c => N(c.s) === N(s.s)), first = own.find(c => N(c.f) === k.time.from), clock = !!first && near(first.value, first.time); let had = null;
      for (const c of own) {
        const end = N(c.f) === k.time.to, was = { ...span }; span[end ? 'end' : 'start'] = c.value; const tells = { id: N(c.id), time: c.time, by: N(c.creator), what: 'time', whose, start: span.start, end: span.end };
        if (c.was !== null && c.was !== undefined) { if (had && had.by === tells.by && near(had.time, c.time)) Object.assign(had, { start: span.start, end: span.end }); else out.push(had = { ...tells, how: 'changed', was }); continue; }
        if (!end) continue;
        if (!clock) { out.push({ ...tells, how: 'added' }); continue; }
        const secs = Math.max(0, Math.round((ms(span.end) - ms(span.start)) / 1000)), by = stood.find(x => x.what === 'state' && x.state !== 'Working' && near(x.time, c.time)); if (by) by.spent = (by.spent || 0) + secs; else out.push({ ...tells, how: 'stopped', spent: secs });
      }
      if (s.gone) out.push({ id: N(s.gone), time: s.goneAt, by: N(s.goneBy), what: 'time', how: 'removed', whose, start: span.start, end: span.end });
    }
    // every name, and what of the rest its reader may open: a step they may not, or that is none any more to them, is left out
    const lists = c => Object.values(c.did || {}).flat(), who = [...new Set(out.flatMap(c => [c.by, c.whose, ...Object.entries(c.did || {}).flatMap(([kind, list]) => (kind === 'step' ? [] : list.map(x => x.id)))]).filter(Boolean))];
    const face = new Map((await mench.entities(q, { id: who }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`)).map(u => [N(u.id), { handle: u.handle, name: u.name, cover: u.cover }])), nobody = { handle: '', name: '' };
    const open = await opens([...new Set(out.flatMap(c => [...(c.p && c.p !== String(id) ? [c.p] : []), ...((c.did || {}).step || []).map(x => String(x.id))]))]);
    return out.sort((a, b) => b.id - a.id).map(({ id: interaction, by, whose, p, ...c }) => {
      if (['step', 'say', 'update'].includes(c.what) && !open.has(p)) return null;
      if (c.did) { for (const [kind, list] of Object.entries(c.did)) c.did[kind] = list.map(({ id: x, ...how }) => { const u = kind === 'step' ? open.get(String(x)) : face.get(x); return u ? { ...u, ...how, ...(kind === 'field' && fields.get(x) ? { unit: fields.get(x) } : {}) } : null; }).filter(Boolean); if (!lists(c).length) delete c.did; }
      if (c.what === 'step' || c.what === 'say') c.step = open.get(p); if (c.what === 'update') c.tag = open.get(p).hashtag; if (whose && whose !== by) c.whose = face.get(whose) || nobody;
      return { ...c, by: face.get(by) || nobody };
    }).filter(Boolean);
  };
};
Object.assign(module.exports, { turned, saysOf });
