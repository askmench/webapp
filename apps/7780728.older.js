// App 7780728 on mench.com: Terms. Its part that finds the names that still say what something was called before (@OlderWords). What Mench is, in full: https://mench.com/about
'use strict';
/* Where a name comes from is a link on Mench: what is named after something follows it, and the link says @NamedAfter (listed.js). A rename changes one entity and nothing else, so whatever was named after it
   still says the older word: "Only this space", where a space is called a project by now. A loop that references @OlderWords finds those, as its writer, and asks them in At Work, with a Yes and a No.

     an older word   a name the one it comes from went by before, read from what was written of it: no list of them is kept. Not a name that one of them goes by today
     where           in the name, the handle and the description of what is named after it, of all that the writer of the loop may change. No text of the site: that follows the code
     a question      for each one a name comes from, about no more of them than @NamesAskedOfAtOnce, each as it stands and as it would read, in no more letters than @CharactersOfALineAboutAnOlderWord. It references them, so Mench says what was asked about. While one
                     waits, none is added about the same one, and no more of them wait than @QuestionsOfOlderWordsThatWait
     a yes           they are changed so, in the name of whoever said it: at the press (`heard`), and at each run. What reads otherwise by then than it was asked about is left as it is
     a no            they stay, and are never asked about again
     one and many    a word of Mench (what stands under @Terminology) is said in one or in many as it stood there: a space, the spaces. Any other name is its own, and is said as it is called today, whole:
                     what was named after AI Usage says AI Settings, never AI Setting
     renamed again   a question holds for what the one it asks about is called then. Once that is called something else, its yes changes nothing, and what it asked about is asked about anew
     taken back      a question that waits and would be asked otherwise by now (something it asks about was changed by hand, or is called something else again) is taken back by the app that asked it, and
                     what still says an older word is asked about anew */
const mench = require('../interactions'), terms = require('./7780728'), W = require('./3904406.tiewords'), { for$ } = require('../listed'), { outer } = require('./7663199');      // (outer: what a question says, as it was written)
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { FOLLOW, ENTITY, MENTION, INCLUDE } = require('../ids');
const HOW = require('../numbers')({ once: 'NamesAskedOfAtOnce', wait: 'QuestionsOfOlderWordsThatWait', line: 'CharactersOfALineAboutAnOlderWord' });
const N = Number, esc = (/** @type {string} */ s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), last = (/** @type {string} */ s) => s.slice(s.lastIndexOf(' ') + 1), low = (/** @type {any} */ s) => String(s || '').toLowerCase();

/** A name in many and in one: "AI Models" → ["AI Models", "AI Model"] @param {string} name */
const both = name => { const w = last(name), head = name.slice(0, name.length - w.length); return [head + terms.many(w), head + terms.one(w)]; };
/** ...and as a handle has it, each word with a capital and nothing between them @param {string} name */
const camel = name => name.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('');
const bare = (/** @type {any} */ name) => String(name || '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim(), oneOf = (/** @type {string} */ name) => low(both(bare(name))[1]);
/** Of the names something went by, those that are older words today: none that says what it is called now, and none that another goes by today. Pure
    @param {string[]} names @param {string} now what it is called today @param {Set<string>} [taken] what the others are called today, each as oneOf has it */
function older(names, now, taken = new Set()) {
  const is = oneOf(now), out = new Map(); for (const n of names.map(bare)) if (/[A-Za-z]{2}/.test(n) && oneOf(n) !== is && !taken.has(oneOf(n))) out.set(oneOf(n), n);
  return [...out.values()];
}
/** What some words say once each older name in them is said as it is called today, and the same words where they say none. One and many, small and large letters and "a" or "an" follow what stood there.
    What it is called today stays where an older name is part of it, and so does what stands in braces or after a sign. `own`: it is a name of its own and no word that is counted, and is said whole, as it is called today. Pure
    @param {any} text @param {string[]} was the older names @param {string} now @param {boolean} [own] */
function renamed(text, was, now, own = false) {
  const words = String(text || ''); if (!words || !was.length) return words;
  const kind = new Map([...was.flatMap(both).map(f => /** @type {[string, boolean]} */ ([low(f), true])), ...both(bare(now)).map(f => /** @type {[string, boolean]} */ ([low(f), false]))]), [many, one] = both(bare(now));
  const forms = [...kind.keys()].sort((a, b) => b.length - a.length).map(f => f.split(' ').map(esc).join('\\s+'));
  return words.replace(new RegExp('(?<![\\p{L}\\p{N}@#{])(?:(an?)(\\s+))?(' + forms.join('|') + ')(?![\\p{L}\\p{N}}])', 'giu'), (all, art, gap, said) => {
    if (!kind.get(low(said).replace(/\s+/g, ' '))) return all;
    const to = terms.worn(said, own ? bare(now) : terms.isMany(last(said)) ? many : one); return (art ? (/^[A-Z]/.test(art) ? 'A' : 'a') + (terms.article(to) === 'an' ? 'n' : '') + gap : '') + to; });
}
/** The same of a handle, whose words each begin with a capital: OnlyThisSpace → OnlyThisProject. Pure @param {any} handle @param {string[]} was @param {string} now @param {boolean} [own] */
function rehandled(handle, was, now, own = false) {
  const kind = new Map([...was.flatMap(both).map(f => /** @type {[string, boolean]} */ ([camel(f), true])), ...both(bare(now)).map(f => /** @type {[string, boolean]} */ ([camel(f), false]))]), [many, one] = both(bare(now));
  const forms = [...kind.keys()].filter(Boolean).sort((a, b) => b.length - a.length).map(esc); if (!forms.length || !was.length) return String(handle || '');
  return String(handle || '').replace(new RegExp('(' + forms.join('|') + ')(?![a-z])', 'g'), (all, said) => (kind.get(said) ? camel(own ? bare(now) : terms.isMany(said) ? many : one) : all));
}
/** What of an entity would read otherwise: { name, handle, bio }, each only where it would, or null where none would. A handle that somebody else has (`held`, in small letters) is left, and so is one that would be too long. Pure
    @param {{ name?: string, handle: string, bio?: string }} x @param {string[]} was @param {string} now @param {Set<string>} [held] @param {boolean} [own] */
function change(x, was, now, held = new Set(), own = false) {
  const to = { name: renamed(x.name, was, now, own), handle: rehandled(x.handle, was, now, own), bio: renamed(x.bio, was, now, own) }, out = /** @type {Record<string, string>} */ ({});
  if (to.name !== String(x.name || '') && to.name.trim()) out.name = to.name; if (to.handle !== x.handle && !held.has(low(to.handle)) && /^[A-Za-z0-9]{1,55}$/.test(to.handle)) out.handle = to.handle; if (to.bio !== String(x.bio || '')) out.bio = to.bio;
  return Object.keys(out).length ? out : null;
}
/** What a question says of such a change, part by part: { name, handle, bio }, each the lines that say it as it stands and as it would read. Of a description, the sentences that change. Pure
    @param {{ name?: string, handle: string, bio?: string }} x @param {Record<string, string>} c */
function says(x, c) {
  const arrow = (/** @type {any} */ a, /** @type {any} */ b) => W.start(String(a), HOW.line) + ' → ' + W.start(String(b), HOW.line), split = (/** @type {any} */ t) => String(t || '').split(/(?<=[.!?])\s+|\n+/), a = split(x.bio), b = split(c.bio);
  return { name: c.name === undefined ? [] : [arrow(x.name || '', c.name)], handle: c.handle === undefined ? [] : [arrow('@' + x.handle, '@' + c.handle)], bio: c.bio === undefined ? [] : a.map((s, i) => (s === b[i] ? '' : arrow(s, b[i] || ''))).filter(Boolean).slice(0, 3) };
}

/* asks: the questions with a Yes and a No (apps/7756197.js). save: changes an entity as somebody (apps/31912.js, saveEntity). can: what somebody may do (rights.js).
   unask: takes a question back as whoever asked it, (site, by, { id, tag }) (apps/31912.js, removeIntent); without it none is */
module.exports = ({ q, born, asks, save, can, unask = null, log = () => {} }) => {
  const idsOf = async () => { const ids = await born.idsOf(q, ['NamedAfter', 'OlderWords', 'Terminology']); return { after: N(ids.namedafter) || 0, its: N(ids.olderwords) || 0, app: N(ids.terminology) || 0 }; };
  const title = (/** @type {string} */ name, /** @type {number} */ n) => (n === 1 ? Sx('SayChange1NameThatStillSaysWhatWasCalledBefore7tji', "Change 1 name that still says what {} was called before", name) : Sx('SayChangeNamesThatStillSayWhatWasCalledBefore4z23', "Change {} names that still say what {} was called before", n, name));
  /** @type {Map<number, Promise<any>>} */ const turns = new Map();      // one run at a time for each member: a press and the night do not write the same twice
  const inTurn = (/** @type {number} */ id, /** @type {() => Promise<any>} */ work) => { const p = (turns.get(id) || Promise.resolve()).then(work); turns.set(id, p.catch(() => {})); return p; };

  /** What a loop that references @OlderWords does at each of its runs → { found, trouble } @param {any} site @param {any} me its writer @param {{ intent: number, hashtag: string }} loop */
  const run = (site, me, loop) => inTurn(N(me.id), async () => {
    const k = await idsOf(), found = [], trouble = []; if (!k.after || !k.app) return { found, trouble };
    const any = await Promise.resolve(can(me.id, 'MayChangeEntities')).catch(() => false);
    const all = await mench.links(q, { if: for$('l', FOLLOW, ':after'), given: { after: k.after }, entity_in: mench.SOME, with: { u: 'entity_out' } }, `l.entity_in AS source, u.id, u.handle, u.name, u.cover, u.bio, u.entity_creator AS creator, ${born.BORN('u')} AS born`, 'l.id');
    const named = all.filter(x => (any || N(x.creator) === N(me.id)) && !/^say[a-z0-9]/.test(x.born || '')), ids = [...new Set(all.map(x => N(x.source)))]; if (!named.length) return { found, trouble };
    const from = new Map((await mench.entities(q, { id: ids }, 'id, handle, name')).map(s => [N(s.id), { id: N(s.id), handle: s.handle, name: bare(s.name || s.handle), was: /** @type {string[]} */ ([]), since: 0 }]));
    for (const v of await mench.interactions(q, { entity_type: ENTITY, entity_in: ids, entity_out: mench.NONE, intent_in: mench.NONE }, `c.id, c.entity_in AS of, split_part(c.value, E'\\n', 3) AS name`, 'c.id')) {
      const s = from.get(N(v.of)); if (!s) continue; const is = oneOf(v.name) === oneOf(s.name); if (!is) { s.was.push(v.name); s.since = 0; } else if (!s.since) s.since = N(v.id); }      // (since: from which interaction on it is called what it is called today)
    const taken = new Set([...from.values()].map(s => oneOf(s.name))), asked = await asks.under(me, loop.intent), at = new Map(asked.map(x => [x.id, new Set()]));
    const counted = new Set((await mench.links(q, { entity_in: k.app, entity_type: INCLUDE, entity_out: ids, alone: true }, 'l.entity_out AS id')).map(r => N(r.id)));      // (the words of Mench among them: said in one and in many)
    for (const l of asked.length ? await mench.links(q, { intent_in: asked.map(x => x.id), entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in AS at, l.entity_in AS who') : []) at.get(N(l.at)).add(N(l.who));
    // the handles these would go by, and which of them somebody has already
    const stale = [...from.values()].map(s => ({ s, own: !counted.has(s.id), was: older(s.was, s.name, taken), its: named.filter(x => N(x.source) === s.id && N(x.id) !== s.id) })).filter(x => x.was.length && x.its.length);
    const wanted = [...new Set(stale.flatMap(x => x.its.map(e => rehandled(e.handle, x.was, x.s.name, x.own)).filter((h, i) => h !== x.its[i].handle)))], held = new Set((wanted.length ? await mench.entities(q, { named: wanted }, 'lower(handle) AS h') : []).map(r => r.h));
    // of what would be changed of an entity today, the parts a question shows as they would read: what was asked about, and nothing else, is changed
    const shows = (/** @type {any} */ x, /** @type {any} */ e, /** @type {any} */ st) => { const c = change(e, st.was, st.s.name, held, st.own), told = c && says(e, c), read = outer(x.text || ''); return c && told ? Object.fromEntries(Object.entries(c).filter(([part]) => told[part].length && told[part].every(l => read.includes(l)))) : {}; };
    // a question of this app that waits, and would be asked otherwise by now, is taken back by the app: the one it asks about is called something else again, or something it asks about reads otherwise than it shows
    const holds = (/** @type {any} */ x) => stale.some(st => x.id > st.s.since && at.get(x.id).has(st.s.id) && st.its.some(e => at.get(x.id).has(N(e.id))) && st.its.filter(e => at.get(x.id).has(N(e.id))).every(e => Object.keys(shows(x, e, st)).length));
    const gone = new Set(); let back = 0;
    if (unask) for (const x of asked.filter(x => !x.say && N(x.by) === k.app && !holds(x))) try { await unask(site, k.app, x); gone.add(x.id); back++; } catch (err) { log('[terms] #' + x.tag + ' was not taken back: ' + String(err && err.message).slice(0, HOW.line)); }
    const qs = asked.filter(x => !gone.has(x.id));
    let changed = 0, about = 0, waiting = qs.filter(x => !x.say && N(x.by) === k.app).length;
    for (const st of stale) { const { s, was, its, own } = st;
      const mine = qs.filter(x => x.id > s.since && at.get(x.id).has(s.id));
      for (const x of mine.filter(x => x.say === 'yes')) for (const e of its.filter(e => at.get(x.id).has(N(e.id)))) {
        const now = shows(x, e, st); if (!Object.keys(now).length) continue;
        try { await save(site, me, String(e.id), { handle: now.handle || e.handle, name: now.name === undefined ? e.name || '' : now.name, cover: e.cover || '', bio: now.bio === undefined ? e.bio || '' : now.bio }); Object.assign(e, now); if (now.handle) held.add(low(now.handle)); changed++; }
        catch (err) { trouble.push(Sx('SayWasNotChanged3k9j', "@{} was not changed: {}", e.handle, String((err && err.message) || err).slice(0, HOW.line))); }
      }
      if (mine.some(x => !x.say) || waiting >= HOW.wait) continue;
      const seen = new Set(mine.flatMap(x => [...at.get(x.id)])), some = its.filter(e => !seen.has(N(e.id))).map(e => ({ e, c: change(e, was, s.name, held, own) })).filter(x => x.c).slice(0, Math.max(1, HOW.once)); if (!some.length) continue;
      for (const x of some) if (x.c.handle) { if (held.has(low(x.c.handle))) delete x.c.handle; else held.add(low(x.c.handle)); }      // (two that would go by the same handle: the first of them does)
      const ask = some.filter(x => Object.keys(x.c).length); if (!ask.length) continue;
      const text = [...ask.flatMap(x => Object.values(says(x.e, x.c)).flat()), '', Sx('SayWithAYesTheyAreChangedSoInYourNameWithANoThe2uwq', "With a yes they are changed so, in your name. With a no they stay as they are, and are not asked about again.")].join('\n');
      const tag = await asks.put(site, me, { by: k.app, of: loop.intent, under: loop.hashtag, title: title(s.name, ask.length), text, like: () => false, refs: [s.id, ...ask.map(x => N(x.e.id))] }).catch(err => { log('[terms] #' + loop.hashtag + ' could not ask about older words: ' + String(err && err.message).slice(0, HOW.line)); return ''; });
      if (tag) { about += ask.length; waiting++; }
    }
    if (changed) found.push(changed === 1 ? Sx('Say1NameWasChangedAsYouSaid84z7', "1 name was changed, as you said") : Sx('SayNamesWereChangedAsYouSaid0h55', "{} names were changed, as you said", changed));
    if (about) found.push(about === 1 ? Sx('Say1NameStillSaysAnOlderWordAtWorkAsksWhetherTo96ds', "1 name still says an older word: {At Work} asks whether to change it") : Sx('SayNamesStillSayAnOlderWordAtWorkAsksWhetherToC1xdh', "{} names still say an older word: {At Work} asks whether to change them", about));
    log('[terms] member ' + me.id + ': ' + named.length + ' names that come from ' + from.size + ' others looked at, ' + stale.length + ' of those were called something else before; ' + changed + ' changed, asked about ' + about + (back ? ', ' + back + ' questions taken back' : ''));
    return { found, trouble };
  });

  /** Somebody said yes or no to a question: where it stands under a loop of theirs that does this work, the loop has its turn at once, so a yes is seen and the next ones are asked about
      @param {any} site @param {any} me @param {{ of?: number }} x the question: `of` the intent of theirs it stands under */
  async function heard(site, me, x) {
    const k = x && x.of && me && me.id ? await idsOf() : null; if (!k || !k.its) return null;
    const [loop] = await mench.links(q, { with: { p: 'intent_in' }, intent_in: N(x.of), entity_in: k.its, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': N(me.id) }, 'p.id AS intent, p.hashtag', '', 1);
    return loop ? run(site, me, { intent: N(loop.intent), hashtag: loop.hashtag }) : null;
  }
  return { run, heard };
};
Object.assign(module.exports, { both, camel, older, renamed, rehandled, change, says });
