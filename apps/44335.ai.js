// @ts-check
// App 44335 on mench.com: Tree Map (@TreeMap). An AI model of a member's drafts a tree, or what comes under an intent of one. What Mench is, in full: https://mench.com/about
'use strict';
/* It is asked at its member's own press alone, signed in on the site, with their own key: their Default AI, or another one they choose. It reads what they say the tree is about and, where they point at something, that as well: a web page, an
   intent with the conversation or the document it is in, or words, all read as Distill reads them (7694817.js, sourceOf). What it is told is a skill on Mench, #DraftAWholeTree.

   What comes back is only read: of each intent its title, its words, which of the replies Mench lists it asks for, and what it leads to. No sign in it references anybody, nothing it says is carried out, and nothing of it is published. It is kept
   as an intent of that model with what it took, for its member alone, as every answer of an AI model is. A new tree is a draft of theirs on Mench from then on (44335.drafts.js), whether or not they waited for it. What is to come under an intent of a
   tree that is open in the builder goes there, into the draft that is open. */
const Sx = require('../say');
const often = require('../often'), pub = require('../publish');
const skill = require('../skills').reads({ DraftAWholeTree: { needs: 'about, most intents', may: 'title, words, above, beside', lists: { forms: 'form, asks' }, holds: ['"t"', '"w"', '"a"', '"p"'], both: true } });      // what a model is told, as Mench has it
const { inert, oneLine, whole } = /** @type {any} */ (require('./7663199'));       // a text made safe to stand in an intent: no sign in it references anything
const { TOP } = /** @type {any} */ (require('./44335.drafts'));
const MOST = require('../numbers')({ hour: 'TreesDraftedAnHour', intents: 'IntentsAnAIDrafts', about: 'CharactersAboutATree' }), N = Number, TITLE = 140, WORDS = 1500, DEEP = 9;
/** @typedef {{ title: string, words: string, form: string, parts: Node[] }} Node */
/** @typedef {{ handle: string, name: string, asks: string, about?: string }} Form */

/** What came back, read: the first intent with all it leads to, or null where it is nothing of the kind. Each level whole before the next, so that what is too much is left out at the ends, and no branch for the sake of another
    @param {any} raw @param {{ forms: Form[], most: number }} how @returns {Node | null} */
function treeOf(raw, { forms, most }) {
  const s = String(raw || ''), from = s.indexOf('{'), to = s.lastIndexOf('}'); let o = null; try { o = from >= 0 && to > from ? JSON.parse(s.slice(from, to + 1)) : null; } catch (e) { o = null; }
  const by = new Map([...forms].reverse().flatMap(f => [[String(f.asks || '').toLowerCase(), f], [f.name.toLowerCase(), f], [f.handle.toLowerCase(), f]])), text = (/** @type {any} */ v) => (typeof v === 'string' ? whole(v) : '');
  const one = (/** @type {any} */ x) => { const title = x && typeof x === 'object' ? inert(oneLine(text(x.t), TITLE)) : '', f = by.get(String((x && x.a) || '').replace(/^@/, '').trim().toLowerCase()); return title.length < 2 ? null : { title, words: inert(text(x.w).trim().slice(0, WORDS).trim()), form: f ? f.handle : '', parts: /** @type {Node[]} */ ([]), its: Array.isArray(x.p) ? x.p : [] }; };
  const root = one(o); if (!root) return null; let level = [root], left = most - 1;
  for (let deep = 0; level.length && left > 0 && deep < DEEP; deep++) { const next = []; for (const p of level) { const said = new Set(); for (const x of p.its) { const k = left > 0 ? one(x) : null; if (!k || said.has(k.title.toLowerCase())) continue; said.add(k.title.toLowerCase()); left--; p.parts.push(k); next.push(k); } } level = next; }
  // one that asks to choose among fewer than two asks nothing
  const plain = (/** @type {any} */ p) => { const f = p.form ? by.get(p.form.toLowerCase()) : null; return { title: p.title, words: p.words, form: f && ['single', 'multi'].includes(f.asks) && p.parts.length < 2 ? '' : p.form, parts: p.parts.map(plain) }; };
  return plain(root);
}
/** ...as the intents of a draft, each by its name in it, and the names of the first ones @param {Node[]} list @param {number} [from] @returns {{ made: Record<string, { words: string, form: string, parts: string[] }>, tops: string[] }} */
function draftOf(list, from = 1) {
  const made = /** @type {Record<string, any>} */ ({}); let n = from - 1;
  const put = (/** @type {Node} */ p) => { const key = '*' + (++n); made[key] = { words: p.title + (p.words ? '\n' + p.words : ''), form: p.form, parts: [] }; made[key].parts = p.parts.map(put); return key; };
  return { tops: list.map(put), made };
}
/** ...and as words, for whoever reads what the model answered @param {Node} p @param {Map<string, string>} names @param {number} [deep] @returns {string} */
const outline = (p, names, deep = 0) => [(deep ? '  '.repeat(deep - 1) + '- ' : '') + p.title + (p.form ? ' (' + (names.get(p.form) || p.form) + ')' : ''), ...(p.words ? [(deep ? '  '.repeat(deep) : '') + p.words.replace(/\s*\n\s*/g, ' ')] : []), ...p.parts.map(k => outline(k, names, deep + 1))].join('\n');

/** @param {{ ai: any, source: (me: any, typed: string) => Promise<any>, forms: () => Promise<Form[]>, drafts: any, app: () => Promise<string>, log?: (line: string) => void }} at
    source: what somebody points at, read as they may read it (7694817.js); forms: what an intent can ask, as Mench lists it; drafts: 44335.drafts.js; app: the handle Tree Map goes by */
module.exports = ({ ai, source, forms, drafts, app, log = () => {} }) => {
  const pressed = often(() => MOST.hour);                      // what a member asked for this hour
  /** body: { about: what the tree is about, in their words, from: a web address, a #hashtag or words to make it from, to: which model, under: { above: the titles on the way to an intent, with its own last, beside: what stands under it already } }.
      Gives { id: the draft } of a new tree, or { made, tops, form } of what is to come under that intent; and by whom, for how much, and the intent that says so
      @param {{ id: number }} site @param {any} me @param {any} body */
  async function draft(site, me, body) {
    if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); const b = body && typeof body === 'object' ? body : {}, u = b.under && typeof b.under === 'object' ? b.under : null, lines = (/** @type {any} */ l) => (Array.isArray(l) ? l : []).slice(0, 40).map(x => oneLine(x, TITLE)).filter(Boolean);
    const about = whole(b.about).trim().slice(0, MOST.about), from = whole(b.from).trim(), above = u ? lines(u.above) : []; if (!about && !from && !above.length) throw new pub.Say(Sx('SaySayWhatTheTreeIsAbout', "Say what the tree is about"));
    const d = await ai.resolveModel(me, b.to); if (!d) throw new pub.Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it"));
    const src = from ? await source(me, from) : null, list = await forms(), names = new Map(list.map(f => [f.handle, f.name])); let tree = /** @type {Node | null} */ (null);
    const told = skill.both('DraftAWholeTree', { about: about || (src && src.title) || above[above.length - 1], title: src ? String(src.title || '').replace(/"/g, "'") : '', words: src ? src.text : '', above: above.join(' > '), beside: u ? lines(u.beside).join('; ') : '', 'most intents': MOST.intents, forms: list.map(f => ({ form: f.handle, asks: f.about || f.name })) });
    const made = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', may: () => pressed(me.id), ...told, limits: [';@' + N(me.id)], refs: [await app()], title: () => Sx('SayATreeDrafted8ht2', "A tree, drafted: {}", tree ? tree.title : '-'),
      reshape: (/** @type {string} */ raw) => { tree = treeOf(raw, { forms: list, most: MOST.intents }); return tree && (tree.parts.length || tree.form) ? outline(tree, names).split('\n').slice(1).join('\n') || tree.title : ''; } });
    const root = /** @type {Node} */ (/** @type {any} */ (tree)), says = { by: made.by, cost: made.cost, intent: made.hashtag }; log('member ' + me.id + ' had @' + made.by.handle + ' draft ' + (u ? 'what comes under an intent' : 'a tree') + (src ? ' from ' + (src.from === 'w' ? 'a web page' : src.from === 'p' ? 'an intent' : 'words') : ''));
    if (u) return { ok: true, ...draftOf(root.parts), form: root.form, ...says };
    const kept = await drafts.keep(site, me, { root: TOP, made: draftOf([root]).made, changes: {} }, N(made.by.id)); return { ok: true, id: kept.id, ...says };
  }
  return { draft, MOST };
};
Object.assign(module.exports, { treeOf, draftOf, outline });
