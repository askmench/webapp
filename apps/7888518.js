// @ts-check
// The colors of the site, as Mench says them. What Mench is, in full: https://mench.com/about
'use strict';
/* Every color the site is drawn in is an entity under @Colors. How it looks is the value of the link that places it there: "#1f6bff, #5b93ff", on a light
   page and on a dark one; one alone holds on both. The stylesheet (web/styles.css) and the page name a color and never write one: @ColorBlue is
   var(--blue), and so on for any entity born Color and a name. White and black stand as they are where they lie over a picture, and in a shadow.

   A site wears its own: a link from a color to the site, with a value of its own, holds on that site alone (apps/42582.fonts.js, which reads what a site and a
   member wear). A color that is taken off the list, or whose value is no color, goes on as the last Mench had for it.

     look(q)     read them, or take them as they are kept: asked again only once an interaction changed one of them
     css()       the rules that give the sheet its colors, light and dark; `mark` is another one when one of them changed, so a browser takes the sheet anew
     of('blue')  one color as text, for an email, which knows no sheet @param dark on a dark page */
const mench = require('../interactions');
const born = require('../born'), { made } = require('../memory'), { INCLUDE } = require('../ids');
const LIST = 'Colors', HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, N = Number;
/** @typedef {[string, string?]} Pair a color on a light page, and on a dark one where it is another */
/** @typedef {{ id: number, name: string, pair: Pair }} Color */
/** what the value of a link says, or null where it is no color @param {any} value @returns {Pair | null} */
const pairOf = value => { const p = String(value ?? '').split(',').map(x => x.trim().toLowerCase()); return p.length > 0 && p.length < 3 && p.every(x => HEX.test(x)) ? /** @type {Pair} */ (p) : null; };
const nameOf = (/** @type {string} */ handle) => (/^color([a-z0-9]+)$/.exec(String(handle).toLowerCase()) || [])[1] || '';
// what a test has, which has no database; and what the tray lays, for the seconds before Mench holds it
const held = () => Object.entries(/** @type {Record<string, string>} */ (require('./7888518.test.json'))).map(([h, v], i) => ({ id: -1 - i, name: nameOf(h), pair: /** @type {Pair} */ (pairOf(v)) }));
const laid = () => require('../tray').entities.flatMap(u => (u.under || []).filter(x => x[0] === LIST && pairOf(x[2])).map(x => ({ id: 0, name: nameOf(u.handle), pair: /** @type {Pair} */ (pairOf(x[2])) })));
/** @type {Color[]} */ let now = /\.test\.js$/.test(process.argv[1] || '') ? held() : [];

/** every color that ever stood in the list, with the last value of its link that is one: a color taken off the list, or given a value that is none, goes on as it was
    @param {Mench.Query} q @returns {Promise<Color[]>} */
async function ask(q) {
  const list = (await born.idsOf(q, [LIST]))[LIST.toLowerCase()] || 0, had = new Map();
  for (const r of list ? await mench.interactions(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, `c.entity_out AS id, ${born.BORN('u')} AS born, c.value`, 'c.id') : []) { const name = nameOf(r.born), pair = pairOf(r.value); if (name && pair) had.set(name, { id: N(r.id), name, pair }); }
  for (const x of [...now, ...laid(), ...(process.env.MENCH_DEV ? held() : [])]) if (!had.has(x.name)) had.set(x.name, x);
  return [...had.values()];
}
/** @param {Mench.Query} q */
async function look(q) { now = await made('the colors of the site', () => ask(q)); return now.length; }

/** The rules that give these colors, on a light page and on a dark one, and in a part of any page that is dark by itself (.ondark: what lies over a photo) @param {{ name: string, pair: Pair }[]} of @param {boolean} [over] what a site wears over the others: one alone holds on both */
function rules(of, over = false) {
  const say = (/** @type {number} */ i) => of.filter(x => x.pair[i] || (over && i)).map(x => '--' + x.name + ':' + (x.pair[i] || x.pair[0]) + ';').join(''), light = say(0), dark = say(1);
  return (light ? ':root{' + light + '}' : '') + (dark ? ':root[data-theme="dark"],.ondark{' + dark + '}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){' + dark + '}}' : '');
}
// (a page drawn before Mench was read has what its reader's own browser draws with: no page waits for a color, and none fails for one)
const css = () => rules(now), of = (/** @type {string} */ name, dark = false) => { const c = now.find(x => x.name === name); return c ? (dark && c.pair[1]) || c.pair[0] : name === 'bg' ? 'Canvas' : 'CanvasText'; };
const mark = () => require('crypto').createHash('sha256').update(css()).digest('hex').slice(0, 6);
/** what a site wears of its own @param {Mench.Query} q @param {number} site */
async function worn(q, site) {
  const ids = now.map(x => x.id).filter(id => id > 0), rows = N(site) && ids.length ? await mench.links(q, { entity_out: N(site), entity_in: ids, entity_type: INCLUDE, alone: true }, 'l.entity_in AS id, l.value', 'l.id') : [];
  return now.map(x => ({ name: x.name, pair: pairOf((rows.filter(r => N(r.id) === x.id).pop() || {}).value) })).filter(/** @returns {x is { name: string, pair: Pair }} */ x => !!x.pair);
}
/** ...as rules: '' where it wears none @param {Mench.Query} q @param {number} site */
const own = async (q, site) => rules(await worn(q, site), true);
/** every color as a site is drawn in it, for a phone app, which knows no sheet (apps/3901682.phone.js): { blue: ['#1f6bff', '#5b93ff'] } @param {Mench.Query} q @param {number} site @returns {Promise<Record<string, Pair>>} */
const on = async (q, site) => Object.fromEntries([...now, ...await worn(q, site)].map(x => [x.name, x.pair]));
/** what somebody's project wears of its own, in the same way @param {Mench.Query} q @param {number} id @returns {Promise<Record<string, Pair>>} */
const wears = async (q, id) => Object.fromEntries((await worn(q, id)).map(x => [x.name, x.pair]));
/** the sheet with its colors, at the place it keeps for them @param {string} sheet */
const dress = sheet => sheet.replace('/*{{colors}}*/', () => css());
module.exports = { LIST, look, ask, css, of, mark, own, on, wears, dress, rules, pairOf, nameOf, all: () => now };
