// App 9884071 on mench.com: Business Model (@BusinessModel). How a space makes its living, on one page: the nine blocks of a business model canvas, each with the intents of that space in it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* The blocks are the entities under @BusinessModelBlocks, in Mench's order, each with what it asks for its description. What stands in one, for a space, is said by one link and nothing else:

     a List Intent (listed.js)   entity_out the block, entity_in the space, intent_in the intent, num its place among the others there

   So one intent can stand on the canvas of several spaces: what is brought in from another space is the same intent, linked for this one as well, and whoever changes its words changes them on each. Taken off one, it stands on
   the others. An intent that is typed on a canvas is kept to that space and no further (@OnlyThisSpace). It is archived with the last canvas it is taken off, where it was written through this app and whoever takes it off may.

   Whoever opens a space reads its canvas, and whoever runs it changes it. An intent there that is kept from its reader is not told: how many are, is. Brought in from a space its reader runs, or written by them, one that is
   kept to that space is opened to the people of the new one as well (;@Space): the window says so before.

   An AI model that is asked about a space is told its canvas with it (told; apps/7723776.context.js), and an agent looks it up (apps/5699954.pages.js), so its answers fit the business. */
const mench = require('../interactions'), spaces = require('../spaces'), entities = require('../entities'), together = require('../together'), often = require('../often'), { made } = require('../memory');
const { idsOf } = require('../born'), { INTENT, LISTED_INTENT: LISTED } = require('../ids');
const { inert, oneLine, whole } = require('./7663199');
const Sx = require('../say');
const MOST = require('../numbers')({ block: 'IntentsInABlock', hour: 'CanvasChangesAnHour' });
const N = Number, low = v => String(v ?? '').trim().replace(/^[@#]/, '').toLowerCase(), LIST = 'BusinessModelBlocks', APP = 'BusinessModel';

/** What somebody typed for a block, a line each: [{ title }, or { tag } where a line is the hashtag of an intent there is], each once. A sign that lists it (- • 1.) is no word of it @param {any} text @param {number} most */
function linesOf(text, most = 60) {
  const had = new Set(), out = [];
  for (const l of whole(text).split('\n')) {
    const said = oneLine(l.replace(/^\s*(?:[-*•–]|\d{1,2}[.)])\s+/, ''), 300), tag = /^#([A-Za-z0-9]{1,55})$/.exec(said), title = tag ? '' : inert(said), key = tag ? '#' + low(tag[1]) : title.toLowerCase();
    if (!key || had.has(key)) continue; had.add(key); out.push(tag ? { tag: tag[1] } : { title }); if (out.length >= most) break;
  }
  return out;
}

/* q, pool     the database.   pub: Say, Refuse, writes an intent
   reads(me)   SQL that is true of an intent `p` this member may read.   LIMITS: the types of link that keep an intent to some
   source      the words of an intent as its writer has them: (site, hashtag, me) → { id, text }
   archive     (site, me, id, hashtag) archives an intent, where that member may */
module.exports = ({ q, pool, pub, reads, LIMITS = [], source, archive = async () => {}, changed = () => {}, log = () => {} }) => {
  const { Say, Refuse } = pub, wrote = often(() => MOST.hour, { of: { type: INTENT, app: 'BusinessModel' } });
  const known = () => made('the blocks of a business model', async () => { const t = await entities.tree(q, LIST), ids = await idsOf(q, [APP]); return t && t.kids && t.kids.length ? { app: N(ids[APP.toLowerCase()]) || 0, blocks: t.kids.map(u => ({ id: N(u.id), handle: u.handle, name: u.name, about: u.about })) } : null; });
  const ready = async () => { const k = await known(); if (!k) throw new Say(Sx('SayBusinessModelIsBeingPreparedTryAgainInAMinut151m', "{Business Model} is being prepared. Try again in a minute")); return k; };
  const nowhere = h => new Refuse(Sx('SayIsNotASpaceOfYours6fn0', "@{} is not {a space} of yours", low(h)));
  // how this member stands with a space: { s, may: they change its canvas }
  async function stand(me, handle) { const p = await spaces.now(), how = await spaces.of(me), s = spaces.find(p, handle); if (!s || !(how.opens.has(s.id) || how.runs.has(s.id))) throw nowhere(handle); return { p, how, s, may: how.runs.has(s.id) && !s.archived && !me.viaKey }; }

  /* ---------- the canvas of a space ---------- */
  // What stands on the canvas of these spaces, in its order: [{ id: of the link, space, block, intent, num }]
  const links = async (of, k, run = q) => (of.length ? await mench.links(run, { entity_type: LISTED, entity_in: of, entity_out: k.blocks.map(b => b.id), intent_in: mench.SOME, intent_out: mench.NONE }, 'l.id, l.entity_in, l.entity_out, l.intent_in, l.num', 'l.num, l.id') : []).map(r => ({ id: N(r.id), space: N(r.entity_in), block: N(r.entity_out), intent: N(r.intent_in), num: N(r.num) || 0 }));
  // the intents a member may read, by their number: { tag, title, about, by }
  async function wordsOf(ids, me) {
    const rows = ids.length ? await mench.intents(q, { id: [...new Set(ids)], if: reads(me) }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator') : [], names = await pub.lookup(q, rows.map(r => r.body)), wire = l => /^\s*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9]/.test(l);
    return new Map(rows.map(r => { const [title = '', ...rest] = whole(pub.named(r.body, names)).trim().split('\n'); return [N(r.id), { tag: r.hashtag, title: title.trim() || '#' + r.hashtag, about: oneLine(rest.filter(l => !wire(l)).join(' '), 200) || undefined, by: N(r.creator) }]; }));
  }
  const keptTo = async ids => { const out = new Map(); for (const l of ids.length && LIMITS.length ? await mench.links(q, { entity_type: LIMITS, intent_in: ids, entity_in: mench.SOME }, 'intent_in, entity_in') : []) out.set(N(l.intent_in), [...(out.get(N(l.intent_in)) || []), N(l.entity_in)]); return out; };

  /** GET /api/businessmodel. `space`: whose canvas; none, and it is the one that was changed last of those they open, or the first they run. `from`: beside it the canvas of another, for what is to be brought in from there @param {any} me @param {{ space?: string, from?: string }} [at] */
  async function page(me, { space = '', from = '' } = {}) {
    if (!me) return { signin: true }; const k = await known(); if (!k) return { ok: true, ready: false, spaces: [] };
    const p = await spaces.now(), how = await spaces.of(me), mine = spaces.order(p).map(id => p.byId.get(id)).filter(s => !s.archived && how.opens.has(s.id)), all = await links(mine.map(s => s.id), k), count = id => all.filter(l => l.space === id).length;
    const last = all.reduce((a, l) => (l.id > a.id ? l : a), { id: 0, space: 0 }).space, at = space ? await stand(me, space) : mine.length ? await stand(me, (p.byId.get(last) || mine.find(s => how.runs.has(s.id)) || mine[0]).handle) : null;
    const list = mine.map(s => ({ handle: s.handle, name: s.name, cover: s.cover, level: spaces.level(p, s.id), n: count(s.id) })); if (!at) return { ok: true, spaces: list };
    const other = from ? await stand(me, from) : null, here = await links([at.s.id], k), there = other ? await links([other.s.id], k) : [], words = await wordsOf([...here, ...there].map(l => l.intent), me);
    const places = await placesOf([...new Set(here.map(l => l.intent))], k), others = l => [...(places.get(l.intent) || [])].filter(id => id !== at.s.id && how.opens.has(id)).map(id => (p.byId.get(id) || {}).name).filter(Boolean);
    const blocks = Object.fromEntries(k.blocks.map(b => { const its = here.filter(l => l.block === b.id); return [b.handle, { its: its.filter(l => words.has(l.intent)).map(l => { const w = words.get(l.intent), on = others(l); return { tag: w.tag, title: w.title, about: w.about, mine: w.by === N(me.id) || undefined, others: on.length ? on : undefined }; }), kept: its.filter(l => !words.has(l.intent)).length || undefined }]; }));
    const out = { ok: true, space: { handle: at.s.handle, name: at.s.name, cover: at.s.cover }, may: at.may || undefined, n: here.length, most: MOST.block, spaces: list, blocks };
    if (other) { const kept = await keptTo(there.map(l => l.intent)), has = new Set(here.map(l => l.block + ':' + l.intent)); out.from = { handle: other.s.handle, name: other.s.name, blocks: Object.fromEntries(k.blocks.map(b => [b.handle, there.filter(l => l.block === b.id && words.has(l.intent)).map(l => { const w = words.get(l.intent), to = kept.get(l.intent); return { tag: w.tag, title: w.title, here: has.has(l.block + ':' + l.intent) || undefined, opens: (to && !to.includes(at.s.id) && opened(w, other, me)) || undefined, shut: (to && !to.includes(at.s.id) && !opened(w, other, me)) || undefined }; })])) }; }
    return out;
  }
  // whether this member may open an intent of that canvas to the people of another space: they wrote it, or they run the space it is kept to
  const opened = (w, from, me) => w.by === N(me.id) || from.how.runs.has(from.s.id);
  // the spaces on whose canvas each of these intents stands: Map(intent → Set(space))
  async function placesOf(ids, k, run = q) { const out = new Map(); for (const l of ids.length ? await mench.links(run, { entity_type: LISTED, intent_in: ids, entity_out: k.blocks.map(b => b.id), entity_in: mench.SOME, intent_out: mench.NONE }, 'entity_in, intent_in') : []) out.set(N(l.intent_in), (out.get(N(l.intent_in)) || new Set()).add(N(l.entity_in))); return out; }

  /** The canvas of a space in words, for whoever answers a question about it (plans, apps/7723776.context.js), of the intents they all may read (`tells(ids)` gives those): [{ field, value, ids }] @param {number} space @param {(ids: number[]) => Promise<Set<number>>} tells */
  async function told(space, tells) {
    const k = await known(); if (!k) return []; const here = await links([N(space)], k); if (!here.length) return []; const may = await tells([...new Set(here.map(l => l.intent))]), rows = await mench.intents(q, { id: [...may] }, 'id, body'), names = await pub.lookup(q, rows.map(r => r.body)), say = new Map(rows.map(r => [N(r.id), oneLine(whole(pub.named(r.body, names)).trim().split('\n')[0], 200)]));
    return k.blocks.map(b => { const its = here.filter(l => l.block === b.id && say.get(l.intent)); return { field: Sx('SayInTheBusinessModel8fkv', "{} in the business model", b.name), value: its.map(l => say.get(l.intent)).join('; '), ids: its.map(l => l.intent) }; }).filter(f => f.value);
  }

  /* ---------- what whoever runs the space changes ---------- */
  const may = async (me, handle) => { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); if (!wrote(me.id)) throw new Say(Sx('SayThatIsALotOfChangesInOneHourTryAgainALittleL74kj', "That is a lot of changes in one hour. Try again a little later")); const at = await stand(me, handle); if (!at.may) throw new Refuse(Sx('SayOnlyWhoeverRunsChangesItsBusinessModel7ilj', "Only whoever runs {} changes its business model", at.s.name)); return at; };
  const blockOf = (k, h) => { const b = k.blocks.find(x => low(x.handle) === low(h)); if (!b) throw new Say(Sx('SayThatWasNotReadable', "That was not readable")); return b; };
  const put = (run, site, me, x) => mench.write(run, N(site.id), N(me.id), LISTED, { entity_in: x.space, entity_out: x.block, intent_in: x.intent, num: x.num, replaces: x.replaces });
  const full = () => new Say(Sx('SayABlockHoldsIntentsAtMost0pub', "A block holds {} {intents} at most", MOST.block));

  /** What somebody typed for one block or for several (`blocks`: { its handle: a line for each }): each line an intent of its own, or one there is, by its hashtag @param {any} site @param {any} me @param {any} b */
  async function add(site, me, b) {
    const at = await may(me, b.space), k = await ready(), asked = Object.entries(b.blocks && typeof b.blocks === 'object' ? b.blocks : { [b.block]: b.text }).map(([h, text]) => ({ block: blockOf(k, h), lines: linesOf(text, MOST.block) })).filter(x => x.lines.length); if (!asked.length) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
    const tags = asked.flatMap(x => x.lines.map(l => l.tag).filter(Boolean)), there = new Map((tags.length ? await mench.intents(q, { named: tags.map(low), if: reads(me) }, 'p.id, p.hashtag') : []).map(r => [low(r.hashtag), N(r.id)])), lost = tags.find(t => !there.has(low(t))); if (lost) throw new Say(Sx('SayIsNoIntentYouCanRead6v4b', "#{} is no {intent} you can read", lost));
    const mark = spaces.held().marks.kept, keeps = [...(mark ? [mark] : []), ';@' + at.s.handle]; let n = 0;
    await together(pool, async run => { const here = await links([at.s.id], k, run);
      for (const { block, lines } of asked) { const its = here.filter(l => l.block === block.id); let num = Math.max(0, ...its.map(l => l.num)); if (its.length + lines.length > MOST.block) throw full();
        for (const l of lines) { const had = l.tag ? there.get(low(l.tag)) : 0; if (had && its.some(x => x.intent === had)) continue;
          await put(run, site, me, { space: at.s.id, block: block.id, num: ++num, intent: had || N((await pub.writeOne(run, { site, me: { id: me.id }, text: [l.title, '', ...keeps].join('\n') })).id) }); n++; } } });
    changed(); log('member ' + me.id + ' put ' + n + ' on the canvas of space ' + at.s.id); return { ok: true, n };
  }
  const linkOf = async (run, at, k, block, tag) => { const [p] = await mench.intents(run, { named: low(tag) }, 'id, hashtag, entity_creator AS creator'), its = p ? (await links([at.s.id], k, run)).filter(l => l.intent === N(p.id) && l.block === block.id) : []; if (!its.length) throw new Say(Sx('SayThatIsOnThisCanvasNoMore', "That is on this canvas no more")); return { p, its }; };

  /** Taken off this canvas. Where it was written here and stands on no other, it is archived with it @param {any} site @param {any} me @param {any} b */
  async function take(site, me, b) {
    const at = await may(me, b.space), k = await ready(), block = blockOf(k, b.block); let left = null;
    await together(pool, async run => { const { p, its } = await linkOf(run, at, k, block, b.tag); await mench.takeBack(run, N(site.id), N(me.id), its.map(l => l.id));
      const [first] = await mench.interactions(run, { id: N(p.id) }, 'entity_app AS app'); if (k.app && first && N(first.app) === k.app && !(await placesOf([N(p.id)], k, run)).size) left = p; });
    const gone = left ? await archive(site, me, N(left.id), left.hashtag).then(() => true, e => { if (!(e instanceof Say) && !(e instanceof Refuse)) throw e; return false; }) : false;
    changed(); return { ok: true, archived: gone || undefined };
  }
  /** Put in another block, or at another place of its own: behind `after`, or first where that is empty @param {any} site @param {any} me @param {any} b */
  async function move(site, me, b) {
    const at = await may(me, b.space), k = await ready(), block = blockOf(k, b.block), to = blockOf(k, b.to || b.block);
    await together(pool, async run => { const { p, its } = await linkOf(run, at, k, block, b.tag), [own, ...more] = its, words = new Map((await mench.intents(run, { id: (await links([at.s.id], k, run)).map(l => l.intent) }, 'id, hashtag')).map(r => [N(r.id), low(r.hashtag)]));
      const there = (await links([at.s.id], k, run)).filter(l => l.block === to.id && l.intent !== N(p.id)); if (there.length >= MOST.block) throw full(); if (more.length) await mench.takeBack(run, N(site.id), N(me.id), more.map(l => l.id));
      const behind = b.after === undefined ? there.length - 1 : there.findIndex(l => words.get(l.intent) === low(b.after)), line = [...there.slice(0, behind + 1), { ...own, block: to.id, moves: true }, ...there.slice(behind + 1)]; let num = 0;
      for (const l of line) { num++; if (l.num !== num || l.moves) await put(run, site, me, { space: at.s.id, block: to.id, intent: l.intent, num, replaces: l.id }); } });
    changed(); return { ok: true };
  }
  /** Brought in from the canvas of another space: the same intents, in the same blocks. `its`: [{ block, tag }]. Those kept to that space are opened to the people of this one too, where whoever brings them may @param {any} site @param {any} me @param {any} b */
  async function bring(site, me, b) {
    const at = await may(me, b.space), k = await ready(), from = await stand(me, b.from), theirs = await links([from.s.id], k), here = await links([at.s.id], k), words = await wordsOf(theirs.map(l => l.intent), me); if (from.s.id === at.s.id) throw new Say(Sx('SayChooseAnotherSpace', "Choose another {space}"));
    const want = new Set((Array.isArray(b.its) ? b.its : []).slice(0, 500).map(x => low(x.block) + ':' + low(x.tag))), chosen = theirs.filter(l => words.has(l.intent) && want.has(low(k.blocks.find(x => x.id === l.block).handle) + ':' + low(words.get(l.intent).tag)) && !here.some(x => x.block === l.block && x.intent === l.intent)); if (!chosen.length) throw new Say(Sx('SayChooseWhatIsToBeBroughtIn', "Choose what is to be brought in"));
    await together(pool, async run => { for (const block of k.blocks) { const its = chosen.filter(l => l.block === block.id), had = here.filter(l => l.block === block.id); let num = Math.max(0, ...had.map(l => l.num)); if (had.length + its.length > MOST.block) throw full(); for (const l of its) await put(run, site, me, { space: at.s.id, block: block.id, intent: l.intent, num: ++num }); } });
    const kept = await keptTo([...new Set(chosen.map(l => l.intent))]); let opens = 0;
    for (const id of new Set(chosen.map(l => l.intent))) { const w = words.get(id), to = kept.get(id); if (!to || to.includes(at.s.id) || !opened(w, from, me)) continue; const own = await source(site, w.tag, me); if (!own) continue;
      await pub.publish(pool, q, { site, me, edit: id, trusted: true, text: String(own.text).replace(/\s+$/, '') + '\n;@' + at.s.handle }); opens++; }
    changed(); log('member ' + me.id + ' brought ' + chosen.length + ' to the canvas of space ' + at.s.id + ' from ' + from.s.id); return { ok: true, n: chosen.length, opens: opens || undefined };
  }

  const DOES = { add, take, move, bring };
  /** POST /api/businessmodel { do: 'add' | 'take' | 'move' | 'bring', space, … } */
  const act = async (site, me, b) => { const f = Object.hasOwn(DOES, String((b || {}).do)) ? DOES[b.do] : null; if (!f) throw new Say(Sx('SayThatWasNotReadable', "That was not readable")); return f(site, me, b); };
  return { page, act, told };
};
Object.assign(module.exports, { linesOf });
