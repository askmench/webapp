// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). What a member changed of something a connection keeps, as it stands on Mench until the connected app has it, and after.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Every value that is changed is a link of its own, written by whoever changed it, from a list to the thing. So whoever may read it, a search or an AI model too, reads what is to become what. The value
   names by its number each thing it is about, and what follows is what was typed:

     @PMSChanges          how it stands, the connection, the field, what it is to be      "@ChangeWaits @GuestyCanada @CheckInTime 4 pm"
     @PMSChangedFrom      the field, what it was as it was changed                        "@CheckInTime 3 pm"
     @PMSHoldsInstead     the field, what the app holds, where it was changed there too   "@CheckInTime 5 pm"
     @PMSSaidOfAChange    the connection, what the app said when it did not take it       "@GuestyCanada not a time"

   Of a part of the thing that is sent by itself (its licenses, its custom fields, its tags, its amenities) the part is named before the field; and of a list, what comes to it or goes from it is the
   field, "@ChangeWaits @GuestyCanada @ListingTags @SeaView @ChangeAdds". The task that asks which of two values stands is on the list @PMSChanges for the thing (listed.js), the connection its number.

   How it stands is an entity (named.js): it waits, it was sent and is not read back yet, the app did not take it, or it asks which of two values stands. Once the app has it, it is taken, and what it was
   stays beside it: so the thing's own list says who changed what of it, when. What else a member did there from here, such as giving a booking other nights, is written so at once, with why.

   In the code a change is one object: { c: the connection, obj: the thing, by, state: 'waiting' | 'refused' | 'asks' | 'taken', s: sent and not read back, k: its part, set: { field: value }, from, both, e, t: the
   task, words }. A field goes by the word the model has for it, any other by @ and its number, a list by the word of its kind and what comes and goes, "+@123 -@456". */
const mench = require('../interactions'), named = require('../named');
const { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const N = Number, STATE = named({ waiting: 'ChangeWaits', sent: 'ChangeWasSent', refused: 'ChangeNotTaken', asks: 'ChangeAsksWhichStands', taken: 'ChangeTaken' }), LIST = named({ comes: 'ChangeAdds', goes: 'ChangeTakesOff' });
const LISTS = ['PMSChanges', 'PMSChangedFrom', 'PMSHoldsInstead', 'PMSSaidOfAChange'], OPEN = ['waiting', 'refused', 'asks'];
// which entities come to a list and which go, said "+@123 -@456": id → true or false, the later one where two are said of one
const marksIn = v => new Map([...String(v || '').matchAll(/([+-])@(\d+)/g)].map(m => [N(m[2]), m[1] === '+'])), marksSaid = m => [...m].map(([id, comes]) => (comes ? '+' : '-') + '@' + id).join(' ');
// what was typed is kept apart from what is named before it, where it begins like one, by the invisible sign that keeps a sign a sign
const JOIN = '\u2060', with$ = (named$, words) => named$ + (words === '' ? '' : ' ' + (/^@\d/.test(words) ? JOIN : '') + words), of$ = (...ids) => ids.filter(Boolean).map(id => '@' + N(id)).join(' ');
const parted = value => { const m = /^(@\d+(?: @\d+)*)(?: ([\s\S]*))?$/.exec(String(value ?? '')), words = (m && m[2]) || ''; return m ? { ids: m[1].split(' '), words: words[0] === JOIN && /^@\d/.test(words.slice(1)) ? words.slice(1) : words } : null; };
/** What a link of @PMSChanges says, by number: { how, c, part, field, mark, words }, or null. Pure */
function said(value) {
  const p = parted(value), how = p ? STATE.of(p.ids[0]) : ''; if (!how) return null; const mark = p.ids.length > 3 ? LIST.of(p.ids[p.ids.length - 1]) : '', at = p.ids.slice(1, mark ? -1 : undefined).map(x => N(x.slice(1)));
  return { how, c: at[0] || 0, part: at.length > 2 ? at[1] : 0, field: at.length > 1 ? at[at.length - 1] : 0, mark, words: p.words };
}

// the entity a field of a change is: one of the model, a list or a kind, or any other by @ and its number
const fieldId = (E, k) => (k[0] === '@' ? N(k.slice(1)) : N(E.field.get(k) || E.kind.get(k) || (E.choice && E.choice.get(k))) || 0);
/** The links a change is written as, in their order. E: the entities of the model (engine.ids), at: the lists by their births in small letters. Pure */
function linksOf(E, at, ch) {
  const out = [], link = (list, value) => { if (N(list)) out.push({ type: INCLUDE, entity_in: N(list), entity_out: N(ch.obj), value }); }, head = STATE[ch.s ? 'sent' : ch.state] + ' ' + of$(ch.c, ch.k ? E.kind.get(ch.k) : 0);
  for (const [k, to] of Object.entries(ch.set || {})) {
    const marks = k === ch.k ? marksIn(to) : new Map(); if (marks.size) { for (const [id, comes] of marks) link(at.pmschanges, head + ' ' + of$(id) + ' ' + LIST[comes ? 'comes' : 'goes']); continue; }
    const field = fieldId(E, k); if (!field) continue; const was = String((ch.from || {})[k] ?? ''), holds = (ch.both || {})[k];
    link(at.pmschanges, with$(head + ' ' + of$(field), String(to ?? ''))); if (was) link(at.pmschangedfrom, with$(of$(field), was)); if (holds !== undefined) link(at.pmsholdsinstead, with$(of$(field), String(holds ?? '')));
  }
  for (const w of ch.words || []) link(at.pmschanges, with$(head, String(w)));
  if (ch.e) link(at.pmssaidofachange, with$(of$(ch.c), String(ch.e)));
  return out;
}
/** The changes some links say, the oldest first: linksOf read back. rows: { id, entity_in, entity_out, creator, value }, and of a task { id, entity_in: the thing, creator, num, task }, in their order. Pure */
function changesIn(E, at, rows) {
  const out = new Map(), fields = new Map([...E.field].map(([k, id]) => [N(id), k])), kinds = new Map([...E.kind].map(([k, id]) => [N(id), k])), last = new Map(), asks = new Map();
  for (const r of rows) {
    const obj = N(r.task ? r.entity_in : r.entity_out), whose = obj + ':' + N(r.creator), list = N(r.entity_in), id = N(r.id);
    if (r.task) { const ch = asks.get(whose + ':' + N(r.num)); if (ch) { ch.t = r.task; ch.links.push(id); } continue; }
    if (list === N(at.pmschanges)) {
      const x = said(r.value); if (!x) continue;
      const k = x.part ? kinds.get(x.part) || '' : '', state = x.how === 'sent' ? 'waiting' : x.how, key = [whose, x.c, k, state].join(':'), ch = out.get(key) || { c: x.c, obj, by: N(r.creator), state, ...(k ? { k } : {}), set: {}, from: {}, links: [] };
      out.set(key, ch); ch.links.push(id); last.set(whose, ch); if (x.how === 'sent') ch.s = true; if (state === 'asks') asks.set(whose + ':' + x.c, ch);
      if (x.mark) { ch.set[k] = ((ch.set[k] || '') + ' ' + (x.mark === 'comes' ? '+' : '-') + '@' + x.field).trim(); continue; }
      if (!x.field) { ch.words = [...(ch.words || []), x.words]; continue; }
      const field = fields.get(x.field) || '@' + x.field; ch.set[field] = x.words; last.set(whose + ':' + x.field, [ch, field]); continue;
    }
    const p = parted(r.value); if (!p) continue;
    if (list === N(at.pmssaidofachange)) { const ch = last.get(whose); if (ch) { ch.e = p.words; ch.links.push(id); } continue; }
    const [ch, field] = last.get(whose + ':' + N(p.ids[0].slice(1))) || []; if (!ch) continue;
    ch.links.push(id); if (list === N(at.pmschangedfrom)) ch.from[field] = p.words; else ch.both = { ...(ch.both || {}), [field]: p.words };
  }
  return [...out.values()].map(ch => { for (const k of Object.keys(ch.set)) if (!(k in ch.from)) ch.from[k] = ''; return ch; });
}

module.exports = ({ engine }) => {
  // The changes that stand so: through one connection, of one thing, of one member. Whatever else was changed of the same things is read with them, so that what each was before is known apart
  async function open(q, at, { obj = 0, by = 0, conn = 0, states = OPEN } = {}) {
    if (!at.pmschanges) return [];
    const some = await mench.links(q, { entity_in: at.pmschanges, entity_type: INCLUDE, alone: true, entity_out: obj ? N(obj) : mench.SOME, ...(by ? { entity_creator: N(by) } : {}), if: STATE.at('l.value', ...states, ...(states.includes('waiting') ? ['sent'] : [])) + (conn ? ` AND split_part(l.value, ' ', 2) = :conn` : ''), ...(conn ? { given: { conn: '@' + N(conn) } } : {}) }, 'DISTINCT l.entity_out AS obj');
    if (!some.length) return [];
    const objs = some.map(r => N(r.obj)), rows = await mench.links(q, { entity_in: LISTS.map(h => N(at[h.toLowerCase()])).filter(Boolean), entity_out: objs, entity_type: INCLUDE, alone: true }, 'l.id, l.entity_in, l.entity_out, l.entity_creator AS creator, l.value', 'l.id');
    const tasks = states.includes('asks') ? await mench.links(q, { with: { p: 'intent_in' }, entity_type: LISTED, entity_out: at.pmschanges, entity_in: objs }, 'l.id, l.entity_in, l.entity_creator AS creator, l.num, p.hashtag AS task', 'l.id') : [];
    return changesIn(await engine.ids(), at, [...rows, ...tasks].sort((a, b) => N(a.id) - N(b.id))).filter(ch => states.includes(ch.state) && (!conn || ch.c === N(conn)) && (!by || ch.by === N(by)));
  }
  /* Changes as they are from now on, each in the place of what stood of it: list = [{ now: a change, or nothing where there is none left to send, was: the changes it takes in }]. `still`: one that somebody changed
     anew meanwhile is left alone, since the newer one holds what it held. Gives how many interactions were written */
  async function put(run, own, by, at, list, { still = false } = {}) {
    const linked = x => (x.was || []).flatMap(o => o.links), ids = [...new Set(list.flatMap(linked))], live = new Set((ids.length ? await mench.links(run, { id: ids }, 'l.id') : []).map(r => N(r.id)));
    const some = still ? list.filter(x => !linked(x).length || linked(x).some(id => live.has(id))) : list, gone = some.flatMap(linked).filter(id => live.has(id)), E = await engine.ids();
    const now = some.map(x => x.now).filter(ch => ch && (Object.keys(ch.set || {}).length || (ch.words || []).length)), tags = now.filter(ch => ch.t && ch.state === 'asks'), links = now.flatMap(ch => linksOf(E, at, ch));
    for (const ch of tags) { const [p] = await mench.intents(run, { named: ch.t }, 'id'); if (p) links.push({ type: LISTED, entity_out: N(at.pmschanges), entity_in: N(ch.obj), intent_in: N(p.id), num: N(ch.c) }); }
    if (gone.length) await mench.takeBack(run, own.id, by, gone);
    if (links.length) await mench.writeAll(run, own.id, by, links);
    return gone.length + links.length;
  }
  /* What was changed of a thing so far, the newest first: [{ id, at, by: { handle, name }, lines: [{ field, mark, from, words }] }]. What one member wrote of it in one go is one of them. Of several things (`obj` a list), each
     says which it is of. `conns`: what was changed through these connections alone. `how`: what an app did not take as well, where it is asked for: such a line says so (`how`), with what the app holds instead or what it said */
  async function before(q, at, obj, most = 8, { conns = null, how = ['taken'] } = {}) {
    const many = Array.isArray(obj), lists = [at.pmschanges, at.pmschangedfrom, at.pmsholdsinstead, at.pmssaidofachange].map(N), out = [], last = new Map(), newest = new Map();
    for (const r of at.pmschanges && (!many || obj.length) ? await mench.links(q, { with: { u: 'entity_creator', c: 'id' }, entity_in: lists.filter(Boolean), entity_out: many ? obj.map(N) : N(obj), entity_type: INCLUDE, alone: true }, 'l.id, l.entity_in, l.entity_out, l.value, l.entity_creator AS creator, u.handle, u.name, c.time AS at', 'l.id') : []) {
      const when = new Date(r.at).getTime(), to = N(r.entity_out), by = N(r.creator), whose = to + ':' + by, list = lists.indexOf(N(r.entity_in)), now = newest.get(to);
      if (list > 0) {
        const p = parted(r.value), line = p && last.get(whose + ':' + p.ids[0]); if (!p) continue;
        if (list === 3) { for (const l of (now && now.whose === by && now.lines) || []) if (l.how && l.said === undefined) l.said = p.words; } else if (line) line[list === 1 ? 'from' : 'holds'] = p.words; continue;
      }
      const x = said(r.value); if (!x) continue; const line = { field: x.field, mark: x.mark, from: '', words: x.words, ...(x.how === 'taken' ? {} : { how: x.how }) }; last.set(whose + ':@' + x.field, line); if (!how.includes(x.how) || (conns && !conns.includes(x.c))) continue;
      if (now && now.whose === by && when - now.when < 2000) { now.lines.push(line); now.when = when; } else { const one = { id: N(r.id), ...(many ? { obj: to } : {}), whose: by, when, at: r.at, by: { handle: r.handle, name: r.name || r.handle }, lines: [line] }; out.push(one); newest.set(to, one); }
    }
    return out.reverse().slice(0, most).map(({ whose, when, ...x }) => x);
  }
  return { open, put, before };
};
Object.assign(module.exports, { STATE, LIST, LISTS, marksIn, marksSaid, parted, said, fieldId, linksOf, changesIn });
