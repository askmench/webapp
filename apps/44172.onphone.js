// App 44172 on mench.com: Slide (@slide), as a phone app shows it (apps/3901682.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* Intents that fill the screen, one after another: a photo or a film behind, and what each says at the foot. First what the site opens on for everybody, then the feed of whoever looks. One that leads on can be gone through (`walk`): its whole tree comes at once,
   so every step after the first is there without a signal, and a phone keeps the trees somebody saved (`kept`). The phone goes through it by the same rules as the site (44328.page.js): a choice leads to what was picked, what the other intents lead to waits
   its turn, an answer that says nothing of its own is passed, and each intent is met once. Every step is written as what it is, a link of the member to the intent in this tree, with the answer as its value (`step`, 3901682.phone.js).

   What only the site can do yet, a signature and what waits for a payment, leads there (`web`): the steps that were taken are on Mench, so it goes on where it was left. */
const Sx = require('../say');
const mench = require('../interactions'), ID = require('../ids'), N = Number, MOST = require('../numbers')({ kept: 'SavedTreesOnAPhone' }), ANSWERED = ['text', 'number', 'date', 'url', 'file'];

module.exports = async c => (c.a.walk ? walk(c) : slides(c));
async function slides(c) {
  const { a } = c, title = (await c.called('slide')).name, [own, r] = await Promise.all([a.before ? { intents: [] } : c.read('feed').catch(() => ({ intents: [] })), c.me ? c.read('timeline', { tab: a.tab, seed: a.seed, before: a.before }) : { ok: true, intents: [] }]), no = c.not(r, title); if (no) return no;
  const met = new Set(), all = [...(own.intents || []), ...(r.covers || []), ...(r.intents || [])].filter(p => !p.closed && !met.has(p.id) && met.add(p.id)), lines = await c.cards(all), at = { tab: r.tab, seed: r.seed, before: r.more };
  return { title, slides: lines.map((x, i) => ({ ...x, walk: all[i].starts || all[i].opens ? c.here({ walk: all[i].hashtag }) : undefined })), next: r.more ? c.here(at) : undefined };
}
/** one tree, whole */
async function walk(c) {
  const tag = String(c.a.walk).replace(/^#/, ''), r = await c.read('discover/' + tag), no = c.not(r); if (no) return no; const all = r.intents || {}, root = Object.keys(all).find(t => t.toLowerCase() === String(r.root || tag).toLowerCase()); if (!root) return { no: Sx('SayNotFound', "Not found") };
  if (r.app || r.sends) return { title: all[root].title || '#' + root, rows: [{ words: c.plain(all[root].text) || all[root].title }, { does: { name: Sx('SayOpenOnTheWebsite', "Open on the website"), at: 'web/' + root, main: true } }] };
  const of = new Map(Object.values(all).map(s => [String(s.id), s.hashtag])), steps = Object.fromEntries(Object.entries(all).map(([t, s]) => { const kinds = s.inputs && s.inputs.length ? s.inputs : s.input ? [s.input] : [], pick = (s.options || []).length ? s.pick || (['single', 'multi'].includes(s.input) ? s.input : 'single') : '', text = c.words(s.text, s.known), pics = (s.files || []).filter(f => f.url && !['audio', 'document'].includes(f.kind)), asks = kinds.filter(k => ANSWERED.includes(k)), web = kinds.includes('sign') || !!s.wait || !!s.unsold || s.left === 0 || !!s.invoice;
    return [t, { id: N(s.id), title: s.title || '#' + t, text: text || undefined, shows: pics.length ? pics.map(f => [f.url, f.kind === 'video' ? 1 : 0]) : undefined, next: s.next.length ? s.next : undefined, pick: pick || undefined, options: pick ? s.options.map(o => [o.hashtag, o.title, o.money ? String(o.money.price || o.money.amount || '') : '']) : undefined, asks: asks.length ? asks : undefined, need: s.required || undefined, web: web || undefined, quiet: (!kinds.length && !text && !pics.length && !web) || undefined }]; }));
  const done = Object.fromEntries(Object.entries(r.done || {}).filter(([id]) => of.has(id)).map(([id, d]) => [of.get(id), { picks: d.picks ? d.picks.map(x => of.get(String(x))).filter(Boolean) : undefined, value: d.values ? undefined : d.value, values: d.values, file: d.file }]));
  return { title: steps[root].title, walk: { root, id: steps[root].id, steps, done, signed: !!c.me || undefined } };
}
module.exports.anybody = module.exports;
/** What these pages ask of Mench itself (`more` of 3901682.pages.js) @param {any} at */
module.exports.asks = ({ q, readable }) => ({
  // what a member liked and saved of these
  async pressed(me, ids) { const rows = await mench.links(q, { entity_in: me.id, entity_type: [ID.LIKE, ID.SAVE], if: '(l.intent_out = ANY(:ids::bigint[]) OR l.intent_in = ANY(:ids::bigint[]))', given: { ids } }, 'l.entity_type AS type, l.intent_in, l.intent_out'), of = type => new Set(rows.filter(r => N(r.type) === type).map(r => N(type === ID.SAVE ? r.intent_in : r.intent_out))); return { liked: of(ID.LIKE), saved: of(ID.SAVE) }; },
  // the trees they saved last, each with a mark of how it stands: read again once a day, and as it is written anew
  async kept(me) { const day = new Date().toISOString().slice(0, 10), rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: me.id, entity_type: ID.SAVE, if: `${readable(me)} AND EXISTS (SELECT 1 FROM mench.active_links n WHERE n.intent_in = p.id AND n.entity_type = ${ID.NEXT} AND n.intent_out IS NOT NULL AND n.entity_in IS NULL AND n.entity_out IS NULL)` }, 'p.hashtag, p.version', 'l.id DESC', MOST.kept); return rows.map(r => [r.hashtag, r.version + ' ' + day]); }
});
