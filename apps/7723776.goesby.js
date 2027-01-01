// App 7723776 on mench.com: Context (@Context). What a conversation with an AI model goes by, as whoever asks chose it there. What Mench is, in full: https://mench.com/about
'use strict';
/* Before a question is sent, whoever asks sees what the AI model that answers will go by: themselves, the agent, a project, a home. They press one away, and from then on it is told nothing of it there; they add one, and it is told of that too. Each
   choice is one link, written by them on the intent they asked with it (List Intent, listed.js):

     pressed away   the intent stands on the list @OffTheRecord, for the entity
     added          the intent stands on the list @IsAbout, for the entity, which brings it as a reference does (apps/7723776.context.js, TELLS)

   It holds for every intent of that conversation from there on (apps/7723776.conversation.js, up), until they put the entity back, which takes the link back, or name it again in what they write. Whoever presses themselves away asks off the record: nothing
   of theirs is told, and nothing is looked up for the answer (apps/3467924.js). An intent that references @OffTheRecord says the same in words.

   What somebody chose holds for what they ask themselves. Nobody chooses for somebody else, and nothing is opened by it: an entity that is added brings what everybody who reads the answer may read, as any does. */
const mench = require('../interactions'), { LISTED_INTENT: LISTED, MENTION } = require('../ids');
const N = Number, MOST = require('../numbers')({ entities: 'EntitiesToldOfAnIntent' });
const handles = list => [...new Set((Array.isArray(list) ? list : []).map(h => String(h ?? '').replace(/^@/, '').trim()).filter(h => /^[A-Za-z0-9_]{1,80}$/.test(h)))].slice(0, MOST.entities * 2);

/* q, born          asks the database; the handles things were born with
   up(id)           the intents above an intent, the nearest first: [{ id }] (apps/7723776.conversation.js)
   about()          the types of link by which an intent is about an entity (apps/7723776.context.js, known)
   namedBy(ids)     the entities these intents bring (the same) */
module.exports = ({ q, born, up, about, namedBy }) => {
  const lists = async () => { const at = await born.idsOf(q, ['OffTheRecord', 'IsAbout']); return { off: N(at.offtherecord) || 0, about: N(at.isabout) || 0 }; };
  /** What this member pressed away in these intents of one conversation, as it stands: Map(the entity's id → the links that say so; none where their words do) @param {any} me @param {any[]} ids */
  async function away(me, ids) {
    const k = await lists(), list = [...new Set((ids || []).map(N).filter(Boolean))], out = new Map(); if (!k.off || !me || !me.id || !list.length) return out;
    const [rows, words] = await Promise.all([mench.links(q, { entity_type: LISTED, entity_out: k.off, entity_in: mench.SOME, intent_in: list, entity_creator: me.id }, 'l.id, l.entity_in AS of, l.intent_in AS at'), mench.links(q, { entity_type: MENTION, entity_in: k.off, entity_out: mench.NONE, intent_in: list, intent_out: mench.NONE, entity_creator: me.id }, 'l.id')]);
    const again = rows.length ? await mench.links(q, { entity_type: await about(), entity_in: [...new Set(rows.map(r => N(r.of)))], entity_out: mench.NONE, intent_in: list, intent_out: mench.NONE, entity_creator: me.id }, 'l.entity_in AS of, l.intent_in AS at') : [];      // (named again in what they wrote since: it is told again)
    for (const r of rows) if (!again.some(a => N(a.of) === N(r.of) && N(a.at) > N(r.at))) out.set(N(r.of), [...(out.get(N(r.of)) || []), N(r.id)]);
    if (words.length) for (const of of [N(me.id), k.off]) if (!out.has(of)) out.set(of, []);      // (said in words: the reference that says it is nothing to be told of either)
    return out;
  }
  /** What they added to these intents themselves, by the list alone: [id] @param {any} me @param {any[]} ids */
  async function added(me, ids) { const k = await lists(); return k.about && me && me.id && ids.length ? [...new Set((await mench.links(q, { entity_type: LISTED, entity_out: k.about, entity_in: mench.SOME, intent_in: ids.map(N), entity_creator: me.id }, 'l.entity_in AS of', 'l.id')).map(r => N(r.of)))] : []; }
  /** The same as somebody says it before they ask, by handles: { off: Set of ids, adds: [ids] }, or null where they say nothing of it @param {any} said */
  async function read(said) {
    if (!said || typeof said !== 'object') return null; const off = handles(said.off), adds = handles(said.adds), at = new Map((off.length || adds.length ? await mench.entities(q, { named: [...off, ...adds].map(h => h.toLowerCase()) }, 'id, handle') : []).map(u => [u.handle.toLowerCase(), N(u.id)])), ids = list => list.map(h => at.get(h.toLowerCase())).filter(Boolean);
    return { off: new Set(ids(off)), adds: ids(adds) };
  }
  /** Writes what they chose as they asked with this intent, all of it as it is to stand from here on: what they pressed away, what they put back and what they added @param {any} site @param {any} me @param {any} intent @param {any} said */
  async function keep(site, me, intent, said) {
    const k = await lists(), want = me && me.id && !me.viaKey && !me.viaLoop ? await read(said) : null; if (!want || !k.off) return 0;
    const over = await above(intent), was = await away(me, over), back = [...was].filter(([of]) => !want.off.has(of)).flatMap(([, links]) => links);
    const adds = want.adds.filter(of => !want.off.has(of)), has = adds.length ? new Set(await namedBy([N(intent), ...over])) : new Set();
    const rows = [...[...want.off].filter(of => !was.has(of)).map(of => ({ type: LISTED, entity_out: k.off, entity_in: of, intent_in: N(intent) })), ...(k.about ? adds.filter(of => !has.has(of)).map(of => ({ type: LISTED, entity_out: k.about, entity_in: of, intent_in: N(intent) })) : [])];
    if (back.length) await mench.takeBack(q, site.id, me.id, back); if (rows.length) await mench.writeAll(q, site.id, me.id, rows);
    return back.length + rows.length;
  }
  /** The intents a conversation holds above this one: [id] @param {any} id */
  const above = async id => (await up(N(id))).map(r => N(r.id));
  return { away, added, read, keep, above };
};
