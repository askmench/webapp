// @ts-check
// App 3898679 on mench.com: Interface (@Interface). A search of any app with its filters, kept under a name: a view. What Mench is, in full: https://mench.com/about
'use strict';
/* Whatever a page is narrowed to stands in its address (page/narrow.js). Somebody can keep that under a name, and it is there again with a press, in the search box of that app (page/keptviews.js). It is kept as an intent that references @SavedViews, as a
   view of Messages is one that references @MessagesViews (3541686.views.js):

     Late tasks about soap

     - “soap”                                       what it shows, in words, for whoever reads the intent, and an AI model too. What somebody wrote in it besides stays
     @SavedViews
     @tasks on/(@SuperhostCanada) show/(@CheckoutsShowCancelled) q~/soap     the app, and what the address of its page says: a word for each filter, as the address calls it, and what is chosen there (nothing, where all is). `on` is what the page is opened on,
                                                    and ~ stands at what was typed, which no address sends to a server. What is an entity or an intent stands between ( and ), where it is a reference (engine/mench.js)
     ;@SuperhostCanada                              who it is for

   An entity that is chosen stands there by itself, so a rename changes nothing. So does a choice of a menu, whose menu the page names (`of`, page/narrow.js): it is read back as the word the address has for it (`wordsOf`). Kept to its writer a view is theirs alone, and kept to a space by somebody who runs that space it is there for everybody in it, each with what they themselves may see.

   An AI model that is told of a view reads what it shows at that moment (`acts`): it is looked up where that app is looked up (apps/5699954.lookin.js, apps/5699954.pages.js), as whoever asks, with what the address of the view says (`at`). Nothing of what
   a view shows is kept anywhere. */
const mench = require('../interactions'), born = require('../born'), menus = require('./7748583'), spaces = /** @type {any} */ (require('../spaces')), { kept, MAY: NAME } = /** @type {any} */ (require('./3541686.views')), skills = require('../skills');
const Sx = require('../say');
const MAY = require('../numbers')({ views: 'SavedViewsAtMost' }), LIST = 'SavedViews', N = Number, low = (/** @type {any} */ h) => String(h ?? '').toLowerCase();
const KEY = /^[A-Za-z]\w{0,30}$/, KEYS = 24, LONG = 300;      // a filter as an address calls it, how many there may be, and how long what is chosen in one is at the most (page/narrow.js takes no more from an address)
const LINE = /^[A-Za-z]\w*~?\//, CALLED = /^(?=.*[A-Z0-9])[A-Za-z]\w{1,79}$/;      // (CALLED: what may be the handle of an entity. A word of small letters is how an address calls a choice: late, on, open)

/** @typedef {{ on: string[], more: Record<string, string>, typed: Record<string, string> }} Narrowed what a page is opened on ('@Handle' or a hashtag), the filters, and what is typed: each by the word its address has for it */
/** What a page is narrowed to, as a line of the intent says it. `is`: whether there is an entity ('Handle') or an intent ('#Hashtag') of just this name. Pure @param {Narrowed} at @param {(name: string) => boolean} [is] */
function written({ on = [], more = {}, typed = {} }, is = () => false) {
  const says = (/** @type {string} */ v) => (is(v) ? '(@' + v + ')' : encodeURIComponent(v)), all = (/** @type {Record<string, string>} */ o, /** @type {string} */ sign, /** @type {(v: string) => string} */ say) => Object.entries(o).filter(([k]) => KEY.test(k)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => k + sign + '/' + say(String(v).slice(0, LONG)));
  return [...on.map(x => 'on/' + (x[0] === '@' ? '(' + x + ')' : is('#' + x) ? '(#' + x + ')' : encodeURIComponent(x))), ...all(more, '', says), ...all(typed, '~', encodeURIComponent)].join(' ');
}
/** The same read back, once what it names is called by its name. Pure @param {string} line @returns {Narrowed} */
function read(line) {
  const out = /** @type {Narrowed} */ ({ on: [], more: {}, typed: {} });
  for (const w of String(line || '').split(' ')) {
    const m = /^([A-Za-z]\w{0,30})(~?)\/(.*)$/.exec(w); if (!m) continue; let v = m[3]; const ref = /^\(([@#])(\w+)\)$/.exec(v); if (ref) v = (m[1] === 'on' && ref[1] === '@' ? '@' : '') + ref[2]; else try { v = decodeURIComponent(v); } catch (e) { continue; }
    if (m[1] === 'on') out.on.push(v); else out[m[2] ? 'typed' : 'more'][m[1]] = v;
  }
  return out;
}
/** The word an address has for a choice of a menu, by the handle that choice was born with: Map(handle, in small letters → word), of those that go by one word in every menu they stand in. Pure @param {Record<string, Record<string, any>>} all */
function wordsOf(all) {
  const by = /** @type {Map<string, Set<string>>} */ (new Map()); for (const menu of Object.values(all)) for (const [k, h] of Object.entries(menu)) if (k && k !== '_') for (const b of [h].flat().slice(0, 1)) { const at = low(b); by.set(at, (by.get(at) || new Set()).add(k)); }
  return new Map([...by].filter(([, ks]) => ks.size === 1).map(([b, ks]) => [b, [...ks][0]]));
}
/** What the intent says in words: each filter on a line, after whatever somebody wrote in it besides. Pure @param {string[]} says @param {string} [was] */
const inWords = (says, was = '') => [...String(was).split('\n').filter(l => !/^- /.test(l)), ...says.map(s => '- ' + String(s).replace(/\s+/g, ' ').replace(/[@#](?=\w)/g, '').trim().slice(0, 160)).filter(l => l.length > 2)].join('\n').trim();

/** @param {any} at as for the views of Messages */
module.exports = ({ q, pool, pub, Say, reads, remove }) => {
  const its = kept({ q, pool, pub, idsOf: born.idsOf, Say, reads, remove, list: LIST, most: () => MAY.views });
  /** The views of a member, in every app, the oldest first: [{ no, tag, name, app: the handle the app was born with, appId, of: what it is called, on, more, typed, says, mine, share }] @param {any} me @returns {Promise<any[]>} */
  async function of(me) {
    const all = (await its.of(me)).flatMap((/** @type {any} */ v) => { const line = v.lines.find((/** @type {[number, string]} */ [, s]) => LINE.test(s)); return line ? [{ v, app: N(line[0]), line: line[1] }] : []; }); if (!all.length) return [];
    const names = await pub.lookup(q, all.map((/** @type {any} */ x) => x.line), []), apps = new Map((await mench.entities(q, { id: [...new Set(all.map((/** @type {any} */ x) => x.app))] }, `u.id, coalesce(nullif(u.name, ''), u.handle) AS name, ${born.BORN('u')} AS born`)).map((/** @type {any} */ u) => [N(u.id), u]));
    // a choice of a menu that is kept as its entity is the word its address has for it again, whatever the entity is called today
    const shown = all.map((/** @type {any} */ x) => read(pub.named(x.line, names))), some = [...new Set(shown.flatMap((/** @type {Narrowed} */ r) => Object.values(r.more)).filter(v => CALLED.test(v)))], WORD = wordsOf(menus.MENUS);
    const word = new Map((some.length ? await mench.entities(q, { named: some.map(low) }, `u.handle, ${born.BORN('u')} AS born`) : []).filter((/** @type {any} */ u) => WORD.has(low(u.born))).map((/** @type {any} */ u) => [low(u.handle), WORD.get(low(u.born))]));
    for (const r of shown) for (const k of Object.keys(r.more)) if (word.has(low(r.more[k]))) r.more[k] = word.get(low(r.more[k]));
    return all.map((/** @type {any} */ x, /** @type {number} */ i) => ({ ...x, shown: shown[i] })).filter((/** @type {any} */ x) => apps.has(x.app)).map((/** @type {any} */ { v, app, shown }) => ({ no: v.id, tag: v.tag, name: v.name, app: apps.get(app).born, appId: app, of: apps.get(app).name, ...shown, says: v.words.split('\n').filter((/** @type {string} */ l) => /^- /.test(l)).map((/** @type {string} */ l) => l.slice(2)), words: v.words, mine: v.mine, share: v.space || undefined }));
  }
  /** GET /api/savedviews: all there are for this member, and the spaces they may keep one for @param {any} me */
  async function page(me) {
    const [views, runs, map] = await Promise.all([of(me), its.runs(me), spaces.now()]);
    return { ok: true, most: NAME.name, views: views.map(({ appId, words, ...v }) => v), shares: runs.map((/** @type {number} */ id) => map.byId.get(id)).filter((/** @type {any} */ t) => t && !t.archived && !t.shut).map((/** @type {any} */ t) => ({ handle: t.handle, name: t.name })) };
  }
  const chosen = (/** @type {any} */ o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => KEY.test(k) && ['string', 'number'].includes(typeof v)).slice(0, KEYS).map(([k, v]) => [k, String(v).slice(0, LONG)]));
  /** POST /api/savedviews { view: its number, or 0 for a new one, name, share, app, on, more, typed, says, menus: of which menu a filter's choice is }, each left as it was where it is not given; or { view, remove: true }. Gives { ok, view, tag, views } @param {any} site @param {any} me @param {any} body */
  async function act(site, me, body = {}) {
    const no = N(body.view) || 0; if (body.remove) { await its.take(site, me, no); return { ok: true, views: (await page(me)).views }; }
    const was = no ? (await of(me)).find(v => v.no === no && v.mine) : null, name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, NAME.name); if (!name) throw new Say(Sx('SayGiveTheViewAName', "Give the view a name"));
    const anew = !was || !!body.app, now = anew ? { on: [body.on || []].flat().map(String).filter(x => /^@?[\w.-]{1,80}$/.test(x)).slice(0, 3), more: chosen(body.more), typed: chosen(body.typed) } : was, app = anew ? N(await born.idOf(q, String(body.app || '').replace(/^@/, ''))) : was.appId;
    if (!app || (anew && ![...now.on, ...Object.keys(now.more), ...Object.keys(now.typed)].length)) throw new Say(Sx('SaySearchThisPageOrChooseAFilterFirstThatIsWhat8sr7', "Search this page or choose a filter first: that is what a view keeps"));
    // what is chosen of a menu, as the page says which menu that is, is the entity of that choice
    if (anew) for (const [k, menu] of Object.entries(chosen(body.menus))) { const to = now.more[k] && Object.hasOwn(menus.MENUS, menu) ? menus.births(menu)[now.more[k]] : '', id = to ? N(await born.idOf(q, to)) : 0, [u] = id ? await mench.entities(q, { id }, 'handle') : []; if (u && wordsOf(menus.MENUS).get(low(to)) === now.more[k]) now.more[k] = u.handle; }
    // what is chosen and is an entity of just this handle is written as that entity, so that it is followed through every rename
    const some = [...new Set(Object.values(now.more).filter(v => CALLED.test(v)))], tags = now.on.filter((/** @type {string} */ x) => x[0] !== '@'), [ents, ints] = await Promise.all([some.length ? mench.entities(q, { named: some.map(low) }, 'handle') : [], tags.length ? mench.intents(q, { named: tags }, 'p.hashtag') : []]), is = new Set([...ents.map((/** @type {any} */ u) => u.handle), ...ints.map((/** @type {any} */ p) => '#' + p.hashtag)]);
    const done = await its.keep(site, me, no, { name, share: body.share === undefined && was ? (was.share || {}).handle : String(body.share || '').replace(/^@/, ''), words: inWords(anew ? [body.says || []].flat().slice(0, KEYS).map(String) : was.says, was ? was.words : ''), lines: ['@' + app + ' ' + written(now, v => is.has(v))] });
    return { ok: true, view: done.view, tag: done.tag, views: (await page(me)).views };
  }
  return { of, page, act };
};
/** What an AI model reads of a view. looks(): what it may look up, each as it is (apps/5699954.js); inbox(me): their views of Messages, [{ tag, name }] @param {any} at */
const acts = ({ Say, views, looks, inbox = async () => [] }) => require('../skills').actions([{ key: 'view', is: 'SeeWhatAViewShows', takes: ['view'], run: async (/** @type {any} */ client, /** @type {any} */ g, /** @type {any} */ more) => {
  const { me } = client, want = low(String(g.view || '').trim().replace(/^#/, '')), is = (/** @type {any} */ v) => low(v.tag) === want || low(v.name) === want, [all, theirs] = await Promise.all([views.of(me), inbox(me)]), v = all.find(is), m = v ? null : theirs.find(is), ask = (/** @type {any} */ a, /** @type {any} */ given) => a.run(client, given, more);
  if (!v && !m) throw new Say(Sx('SayNoViewIsCalledThereAre8wp3', "No view is called {}. There are: {}", String(g.view || '').slice(0, 80) || '?', [...all, ...theirs].map(x => x.name).join(', ').slice(0, 600) || '-'));
  if (m) { const a = looks().find((/** @type {any} */ x) => x.key === 'conversations'); return { view: m.name, ...(a ? { shows: await ask(a, { view: m.tag }) } : {}) }; }
  // what it says by the words of its address, what was typed in the search box as `words`. Of what is looked up about that app, the one that is given all it needs, and takes most of it
  const at = { ...v.more, ...(v.on.length ? { on: v.on } : {}) }, { q: words = '', ...typed } = v.typed, has = /** @type {Record<string, any>} */ ({ ...v.more, ...typed, ...(words ? { words } : {}) }), takes = (/** @type {any} */ a) => a.takes.map((/** @type {string} */ t) => t.replace(/\?$/, '')), fits = (/** @type {any} */ a) => takes(a).filter((/** @type {string} */ t) => has[t]).length + (takes(a).includes('words') ? 0.5 : 0);
  const [a] = looks().filter((/** @type {any} */ x) => x.key !== 'view' && typeof x.plan !== 'function' && x.takes.every((/** @type {string} */ t) => t.endsWith('?') || has[t]) && skills.say.names(x.is).some((/** @type {any} */ r) => N(r.id) === v.appId)).sort((/** @type {any} */ x, /** @type {any} */ y) => fits(y) - fits(x));
  const shows = a ? await ask(a, { ...Object.fromEntries(takes(a).filter((/** @type {string} */ t) => has[t]).map((/** @type {string} */ t) => [t, has[t]])), at }) : null, left = a ? Object.entries({ ...at, ...typed }).filter(([k, x]) => String(x) && !Object.hasOwn(a.by || {}, k) && !takes(a).includes(k)) : [];
  return { view: v.name, app: v.of, narrowed_to: v.says, ...(shows ? { shows } : {}), ...(left.length ? { not_narrowed_by: Object.fromEntries(left.map(([k, x]) => [k, [x].flat().join(' ')])) } : {}) };
} }]);
Object.assign(module.exports, { written, read, inWords, wordsOf, acts });
