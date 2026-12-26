// @ts-check
// The colors of the site, as the ledger says them. What Mench is, in full: https://mench.com/about
'use strict';
/* Every color the site is drawn in is an entity under @Colors. How it looks is the value of the link that places it there: "#1f6bff, #5b93ff", on a light
   page and on a dark one; one alone holds on both. The stylesheet (web/styles.css) and the page name a color and never write one: @ColorBlue is
   var(--blue), and so on for any entity born Color and a name. White and black stand as they are where they lie over a picture, and in a shadow.

   A site wears its own: a link from a color to the site, with a value of its own, holds on that site alone (fonts.js, which reads what a site and a
   member wear). A color that is taken off the list, or whose value is no color, goes on as the last the ledger had for it.

     look(q)     read them, or take them as they are kept: asked again only once a chain changed one of them
     css()       the rules that give the sheet its colors, light and dark; `mark` is another one when one of them changed, so a browser takes the sheet anew
     of('blue')  one color as text, for an email, which knows no sheet @param dark on a dark page */
const born = require('./born'), { made } = require('./memory'), { INCLUDE } = require('./ids');
const LIST = 'Colors', HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, N = Number;
/** @typedef {[string, string?]} Pair a color on a light page, and on a dark one where it is another */
/** @typedef {{ id: number, name: string, pair: Pair }} Color */
/** what the value of a link says, or null where it is no color @param {any} value @returns {Pair | null} */
const pairOf = value => { const p = String(value ?? '').split(',').map(x => x.trim().toLowerCase()); return p.length > 0 && p.length < 3 && p.every(x => HEX.test(x)) ? /** @type {Pair} */ (p) : null; };
const nameOf = (/** @type {string} */ handle) => (/^color([a-z0-9]+)$/.exec(String(handle).toLowerCase()) || [])[1] || '';
// what a test has, which has no ledger; and what the tray lays, for the seconds before the ledger holds it
const held = () => Object.entries(/** @type {Record<string, string>} */ (require('./colors.test.json'))).map(([h, v], i) => ({ id: -1 - i, name: nameOf(h), pair: /** @type {Pair} */ (pairOf(v)) }));
const laid = () => require('./tray').entities.flatMap(u => (u.under || []).filter(x => x[0] === LIST && pairOf(x[2])).map(x => ({ id: 0, name: nameOf(u.handle), pair: /** @type {Pair} */ (pairOf(x[2])) })));
/** @type {Color[]} */ let now = /\.test\.js$/.test(process.argv[1] || '') ? held() : [];

/** every color that ever stood in the list, with the last value of its link that is one: a color taken off the list, or given a value that is none, goes on as it was
    @param {Mench.Query} q @returns {Promise<Color[]>} */
async function ask(q) {
  const list = (await born.idsOf(q, [LIST]))[LIST.toLowerCase()] || 0, had = new Map();
  for (const r of list ? await q(`SELECT c.entity_out AS id, ${born.BORN('u')} AS born, c.value FROM mench.chains c JOIN mench.entities u ON u.id = c.entity_out
    WHERE c.entity_in = $1 AND c.type = ${INCLUDE} AND c.intent_in IS NULL AND c.intent_out IS NULL ORDER BY c.id`, [list]) : []) { const name = nameOf(r.born), pair = pairOf(r.value); if (name && pair) had.set(name, { id: N(r.id), name, pair }); }
  for (const x of [...now, ...laid(), ...(process.env.MENCH_DEV ? held() : [])]) if (!had.has(x.name)) had.set(x.name, x);
  return [...had.values()];
}
/** @param {Mench.Query} q */
async function look(q) { now = await made('the colors of the site', () => ask(q)); return now.length; }

/** The rules that give these colors, on a light page and on a dark one @param {{ name: string, pair: Pair }[]} of @param {boolean} [over] what a site wears over the others: one alone holds on both */
function rules(of, over = false) {
  const say = (/** @type {number} */ i) => of.filter(x => x.pair[i] || (over && i)).map(x => '--' + x.name + ':' + (x.pair[i] || x.pair[0]) + ';').join(''), light = say(0), dark = say(1);
  return (light ? ':root{' + light + '}' : '') + (dark ? ':root[data-theme="dark"]{' + dark + '}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){' + dark + '}}' : '');
}
// (a page drawn before the ledger was read has what its reader's own browser draws with: no page waits for a color, and none fails for one)
const css = () => rules(now), of = (/** @type {string} */ name, dark = false) => { const c = now.find(x => x.name === name); return c ? (dark && c.pair[1]) || c.pair[0] : name === 'bg' ? 'Canvas' : 'CanvasText'; };
const mark = () => require('crypto').createHash('sha256').update(css()).digest('hex').slice(0, 6);
/** what a site wears of its own, as rules: '' where it wears none @param {Mench.Query} q @param {number} site */
async function own(q, site) {
  const ids = now.map(x => x.id).filter(id => id > 0), rows = N(site) && ids.length ? await q(`SELECT l.entity_in AS id, l.value FROM mench.links l WHERE l.entity_out = $1 AND l.entity_in = ANY($2::bigint[]) AND l.type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL ORDER BY l.id`, [N(site), ids]) : [];
  return rules(now.map(x => ({ name: x.name, pair: pairOf((rows.filter(r => N(r.id) === x.id).pop() || {}).value) })).filter(/** @returns {x is { name: string, pair: Pair }} */ x => !!x.pair), true);
}
/** the sheet with its colors, at the place it keeps for them @param {string} sheet */
const dress = sheet => sheet.replace('/*{{colors}}*/', () => css());
module.exports = { LIST, look, ask, css, of, mark, own, dress, rules, pairOf, nameOf, all: () => now };
