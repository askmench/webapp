// @ts-check
// App 44335 on mench.com: Tree Map (@TreeMap). What somebody built in its builder and has not published yet. What Mench is, in full: https://mench.com/about
'use strict';
/* A draft of a tree waits on Mench, for its writer alone and on every device of theirs, as what they began to write in New does (44403.drafts.js). Each thing it says is a link of its own, and all of them have the same number, the draft's:

     which tree it is     @DraftOfATree. Of a tree that is there, its first intent stands on that list for its writer. A new tree has none yet: there the value of the link is its first intent, as it is to be written
     its other intents    @DraftOfAPart, a link for each. A new one is the value of a link to its writer. One that is there stands on the list for them, and the value is what it asks and what it leads to, as they would have it

   An intent is said as Mench keeps one: its name in the draft (*2), where an intent has its hashtag, its words, what it asks, and a line for each that it leads to, everything that is there by its number. So nothing of a draft breaks when something
   is renamed, and a change of one intent is one link in place of the one before. One that was changed on Mench after its link was written was drafted on other words: it comes back `stale`, and the builder sets it aside and says so.

   Whoever drafted it is who wrote its links: an AI model that was asked for a tree, until its member changes an intent of it, which is theirs from then on.
   Both lists stand under @PrivateValues, so no list and no search shows what they say, and no other member, no program and no loop is told of it. */
const Sx = require('../say');
const mench = require('../interactions'), together = require('../together'), born = require('../born'), pub = require('../publish');
const { INCLUDE, LISTED_INTENT: LISTED } = require('../ids');
const MAY = require('../numbers')({ drafts: 'DraftsOfAMember', drafted: 'IntentsInOneDraft' }), N = Number, TOP = '*1', KEY = /^\*\d{1,5}$/, LINE = /^([*@]\d+|#[A-Za-z0-9]{1,55})$/;
/** @typedef {{ words: string, form: string, parts: string[] }} Part its words, what it asks (a handle, or ''), and what it leads to: the names of new ones (*2) and the hashtags of others */
/** @typedef {{ form: string, parts: string[] }} Change */

/** An intent of a draft as it is kept. Where its own words end on a line that could be what it leads to, an empty line ends them @param {string} key @param {Part} x */
const said = (key, { words, form, parts }) => [...(key ? [key, words, ...(LINE.test(String(words).split('\n').pop() || '') ? [''] : [])] : []), ...(form ? ['@' + form] : []), ...parts.map(p => (KEY.test(p) ? p : '#' + p))].join('\n');
/** ...and read back: what it leads to are its last lines, and what it asks the one above them @param {any} value @param {(id: string) => boolean} isForm @returns {Part & { key: string }} */
function read(value, isForm) {
  const lines = String(value || '').split('\n'), key = KEY.test(lines[0]) ? String(lines.shift()) : '', parts = /** @type {string[]} */ ([]), last = () => lines[lines.length - 1] || '';
  while (lines.length && (KEY.test(last()) || /^#[A-Za-z0-9]{1,55}$/.test(last()))) parts.unshift(String(lines.pop()).replace(/^#/, ''));
  const form = /^@\d+$/.test(last()) && isForm(last().slice(1)) ? String(lines.pop()).slice(1) : ''; if (lines.length > 1 && !last() && LINE.test(lines[lines.length - 2])) lines.pop(); return { key, words: lines.join('\n'), form, parts };
}

/** @param {{ pool: any, q: Mench.Query, forms: () => Promise<{ ids: Map<string, string>, handles: Map<string, string> }>, page: (site: any, me: any, tag: string) => Promise<any>, begin: () => Promise<any> }} at
    forms: what an intent can ask, by number and by handle; page: a tree as the builder has it; begin: one that is not there yet (44335.js) */
module.exports = ({ pool, q, forms, page, begin }) => {
  const lists = async () => { const at = await born.idsOf(q, ['DraftOfATree', 'DraftOfAPart']); return { tree: N(at.draftofatree) || 0, part: N(at.draftofapart) || 0 }; };
  const signedIn = (/** @type {any} */ me) => { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); };
  /** Every link of this member's drafts, by the number of the draft, the one written last first
      @param {Mench.Query} run @param {{ tree: number, part: number }} t @param {any} me @returns {Promise<{ n: number, of: number, links: any[], at: number, saved: any, by: number }[]>} */
  async function kept(run, t, me) {
    if (!t.tree || !t.part) return []; const both = [t.tree, t.part], with$ = { with: { c: 'id' } };
    const rows = [...await mench.links(run, { ...with$, entity_type: INCLUDE, entity_out: me.id, entity_in: both, alone: true }, 'l.id, l.num, l.value, l.entity_creator AS by, c.time, l.entity_in AS list, NULL::bigint AS of'),
      ...await mench.links(run, { ...with$, entity_type: LISTED, entity_in: me.id, entity_out: both, intent_out: mench.SOME, intent_in: mench.NONE }, 'l.id, l.num, l.value, l.entity_creator AS by, c.time, l.entity_out AS list, l.intent_out AS of')];
    const all = new Map(); for (const r of rows) { const n = N(r.num); if (!all.has(n)) all.set(n, []); all.get(n).push({ id: N(r.id), value: r.value || '', by: N(r.by), time: r.time, of: N(r.of) || 0, root: N(r.list) === t.tree }); }
    return [...all].filter(([, links]) => links.some(l => l.root)).map(([n, links]) => { const last = links.reduce((a, l) => (l.id > a.id ? l : a)), root = links.find(l => l.root);
      return { n, of: root.of, links, at: last.id, saved: last.time, by: (links.find(l => l.by !== N(me.id)) || { by: 0 }).by }; }).sort((a, b) => b.at - a.at);
  }
  const names = async (/** @type {Mench.Query} */ run, /** @type {number[]} */ ids) => new Map((ids.length ? await mench.intents(run, { id: [...new Set(ids)] }, 'p.id, p.version, p.hashtag, p.body') : []).map(r => [N(r.id), r]));

  /** What this member built and has not published: [{ id, of: the hashtag of the first intent, where it is there, title, made, changed: how many of each, saved, by: who drafted it }] @param {any} me */
  async function mine(me) {
    signedIn(me); const all = (await kept(q, await lists(), me)).slice(0, MAY.drafts), at = await names(q, all.map(d => d.of).filter(Boolean)), who = new Map((all.some(d => d.by) ? await mench.entities(q, { id: [...new Set(all.map(d => d.by).filter(Boolean))] }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    return all.filter(d => !d.of || at.has(d.of)).map(d => { const root = d.links.find(l => l.root), tag = d.of ? at.get(d.of).hashtag : ''; return { id: d.n, of: tag, title: (d.of ? '' : read(root.value, () => false).words.split('\n')[0]) || (tag && '#' + tag),
      made: d.links.filter(l => !l.of).length, changed: d.links.filter(l => l.of && !l.root).length, saved: d.saved, by: who.get(d.by) }; });
  }
  /** One of them, as the builder has it: by its number, or by the tree it is of. null where there is none
      @param {any} me @param {{ id?: any, of?: number }} which @returns {Promise<null | { id: number, of: string, made: Record<string, Part>, changes: Record<string, Change & { hashtag: string, stale?: boolean }>, by: number }>} */
  async function open(me, { id = 0, of = 0 }) {
    signedIn(me); const d = (await kept(q, await lists(), me)).find(x => (N(id) ? x.n === N(id) : !!of && x.of === N(of))); if (!d) return null; const f = await forms(), isForm = (/** @type {string} */ i) => f.ids.has(i);
    const all = d.links.filter(l => !(l.root && l.of)).map(l => ({ ...l, ...read(l.value, isForm) })), at = await names(q, [d.of, ...all.map(l => l.of), ...all.flatMap(l => l.parts.filter((/** @type {string} */ p) => /^\d+$/.test(p)).map(N))].filter(Boolean));
    const as = (/** @type {any} */ l) => ({ form: f.ids.get(l.form) || '', parts: l.parts.flatMap((/** @type {string} */ p) => (KEY.test(p) ? [p] : /^\d+$/.test(p) ? (at.has(N(p)) ? [at.get(N(p)).hashtag] : []) : [p])) });      // (what an intent led to and is no more is left out)
    return { id: d.n, of: d.of ? (at.get(d.of) || { hashtag: '' }).hashtag : '', by: d.by, made: Object.fromEntries(all.filter(l => !l.of && l.key).map(l => [l.key, { words: l.words, ...as(l) }])),
      changes: Object.fromEntries(all.filter(l => l.of && at.has(l.of)).map(l => [at.get(l.of).hashtag.toLowerCase(), { hashtag: at.get(l.of).hashtag, ...as(l), ...(N(at.get(l.of).version) > l.id ? { stale: true } : {}) }])) };
  }

  /** What the builder opens on: the tree of an intent with what its reader drafted of it, a new one they began, or an empty one. `draft`: their draft, by its number @param {any} site @param {any} me @param {{ intent?: any, draft?: any }} what */
  async function builder(site, me, { intent, draft }) {
    let d = N(draft) ? await open(me, { id: draft }) : null; if (N(draft) && !d) throw new pub.Say(Sx('SayThatDraftIsNoMore', "That {draft} is no more")); const tag = String(intent || (d && d.of) || ''), p = tag ? await page(site, me, tag) : await begin(); if (!p) return null;
    if (tag && !d) { const [r] = await mench.intents(q, { named: p.root }, 'p.id'); d = r ? await open(me, { of: N(r.id) }) : null; }
    const [by] = d && d.by ? await mench.entities(q, { id: d.by }, `u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`) : []; return { ...p, draft: d ? { ...d, by: by || undefined } : undefined };
  }

  /** Kept: what is another than before is written anew, and what is gone is taken back. body: { id, root: the hashtag of the tree, or *1 for a new one, made, changes }. `by`: who wrote it, where an AI model did
      @param {{ id: number }} site @param {any} me @param {any} body @param {number} [by] */
  async function keep(site, me, body, by = 0) {
    signedIn(me); const t = await lists(); if (!t.tree || !t.part) throw new pub.Say(Sx('SayDraftsAreNotSetUpOnThisMenchYet9eg6', "{Drafts} are not set up on this {Mench} yet"));
    const no = () => new pub.Say(Sx('SayThatWasNotReadable', "That was not readable")), made = Object.entries((body && body.made) || {}), changes = Object.entries((body && body.changes) || {}), top = String((body && body.root) || '') === TOP, f = await forms();
    if (made.length + changes.length > MAY.drafted) throw new pub.Say(Sx('SayThatIsTooManyAtOncePublishSomeOfThemFirst5og9', "That is too many at once. Publish some of them first")); if (made.some(([k]) => !KEY.test(k)) || (top && !made.some(([k]) => k === TOP))) throw no();
    const tag = (/** @type {any} */ x) => { const h = String(x ?? '').replace(/^#/, ''); if (!/^[A-Za-z0-9]{1,55}$/.test(h)) throw no(); return h; }, parts = (/** @type {any} */ l) => (Array.isArray(l) ? l : []).slice(0, MAY.drafted).map(x => (KEY.test(String(x)) ? String(x) : tag(x)));
    const all = [...new Set([...(top ? [] : [tag(body.root)]), ...changes.map(([h]) => tag(h)), ...[...made, ...changes].flatMap(([, x]) => parts(x && x.parts))])].filter(p => !KEY.test(p));
    const ids = new Map((all.length ? await mench.intents(q, { named: all }, 'p.id, p.version, lower(p.hashtag) AS tag') : []).map(r => [r.tag, r])), idOf = (/** @type {string} */ h) => { const r = ids.get(h.toLowerCase()); if (!r) throw new pub.Say(Sx('SayIsNotAnIntent42j8', "#{} is not {an intent}", h)); return N(r.id); };
    const form = (/** @type {any} */ h) => { const known = h && f.handles.get(String(h).replace(/^@/, '').toLowerCase()), got = known && [...f.ids].find(([, x]) => x === known); return got ? got[0] : ''; }, as = (/** @type {any} */ x) => ({ words: String((x && x.words) ?? '').replace(/\r\n?/g, '\n').replace(/\s+$/, '').slice(0, pub.MOST.text), form: form(x && x.form), parts: parts(x && x.parts).map(p => { const r = KEY.test(p) ? null : ids.get(p.toLowerCase()); return r ? String(r.id) : p; }) });
    if (!made.length && !changes.length) return drop(site, me, 0, idOf(tag(body.root)));      // (as it was again: nothing is left to keep)
    const root = top ? 0 : idOf(tag(body.root)), want = [...(root ? [{ root: true, of: root, key: '', value: '' }] : []), ...made.map(([k, x]) => ({ root: top && k === TOP, of: 0, key: k, value: said(k, as(x)) })), ...changes.map(([h, x]) => ({ root: false, of: idOf(tag(h)), key: '', value: said('', as(x)) }))];
    return together(pool, async run => {
      const have = await kept(run, t, me), was = have.find(d => (root ? d.of === root : N(body.id) ? d.n === N(body.id) && !d.of : false)); if (!was && have.length >= MAY.drafts) throw new pub.Say(Sx('SayYouHaveDraftsPublishOrDeleteOneFirst57i0', "You have {} {drafts}. Publish or delete one first", MAY.drafts));
      const n = was ? was.n : Math.max(0, ...have.map(d => d.n)) + 1, left = new Set(was ? was.links : []), add = /** @type {any[]} */ ([]);
      for (const w of want) {
        const its = [...left].find(l => l.root === w.root && l.of === w.of && (w.of || l.value.split('\n')[0] === w.key)), r = w.of && !w.root ? [...ids.values()].find(x => N(x.id) === w.of) : null; if (its) left.delete(its);
        if (its && its.value === w.value && !(r && N(r.version) > its.id)) continue;      // (an intent whose own words were changed while this was open is said anew, so that it is not taken for one that somebody else changed)
        const list = w.root ? t.tree : t.part; add.push({ ...(w.of ? { type: LISTED, entity_in: N(me.id), entity_out: list, intent_out: w.of } : { type: INCLUDE, entity_in: list, entity_out: N(me.id) }), num: n, value: w.value || null, ...(its ? { replaces: its.id } : {}) });
      }
      if (left.size) await mench.takeBack(run, site.id, me.id, [...left].map(l => l.id)); if (add.length) await mench.writeAll(run, site.id, by || me.id, add); return { ok: true, id: n, interactions: left.size + add.length };
    });
  }
  /** Put away, or published: by its number, or by the tree it is of @param {{ id: number }} site @param {any} me @param {any} id @param {number} [of] */
  const drop = async (site, me, id, of = 0) => { signedIn(me); const t = await lists(); return together(pool, async run => { const d = (await kept(run, t, me)).find(x => (of ? x.of === of : x.n === N(id))); if (d) await mench.takeBack(run, site.id, me.id, d.links.map(l => l.id)); return { ok: true, interactions: d ? d.links.length : 0 }; }); };
  return { mine, open, builder, keep, drop, count: async (/** @type {any} */ me) => (me && !me.viaKey ? (await kept(q, await lists(), me)).length : 0) };
};
Object.assign(module.exports, { said, read, TOP, KEY });
