// @ts-check
// The picture something new is given where nobody chose one. What Mench is, in full: https://mench.com/about
'use strict';
/* No file types such a picture. Each kind of thing the site makes by itself, or lets somebody make with no picture, is an entity under @PicturesForNewThings, and its own picture is the one a new thing of that kind gets: whoever
   changes it there changes what the next ones look like. What was made before keeps its own.

     const { picture } = require('./3898679.pictures');
     picture('PictureOfAPerson')      the picture, as Mench has it now, by the handle its kind was born with: asked where it is needed, never once as a file is loaded. '' where Mench holds none: then a thing is drawn as its first letter
     plain(cover, kinds)              whether nobody chose this one: it is none, or one that one of these kinds has, or ever had
     look(q)                          read them, or take them as they are kept: asked again only once an interaction changed one of them

   A new kind is laid in tray.js, and in 3898679.pictures.test.json, which a test reads, and a copy to develop on that is older than it. */
const mench = require('../interactions'), born = require('../born'), { made } = require('../memory'), { INCLUDE, ENTITY } = require('../ids');
const LIST = 'PicturesForNewThings', low = (/** @type {string} */ h) => String(h).toLowerCase(), COVER = `split_part(c.value, E'\\n', 2)`;
/** @typedef {{ now: string, ever: Set<string> }} Kind */
const held = () => new Map(Object.entries(/** @type {Record<string, string>} */ (require('./3898679.pictures.test.json'))).map(([h, c]) => [low(h), { now: c, ever: new Set([c]) }]));
const laid = () => new Map(require('../tray').entities.filter((/** @type {any} */ u) => (u.under || []).some((/** @type {any[]} */ x) => x[0] === LIST)).map((/** @type {any} */ u) => [low(u.handle), { now: u.cover, ever: new Set([u.cover]) }]));
/** @type {Map<string, Kind>} */ let read = /\.test\.js$/.test(process.argv[1] || '') ? held() : new Map();

/** What Mench says, each by the handle it was born with. One that is taken off the list goes on as it was, and so does one the tray lays, for the seconds before Mench holds it @param {Mench.Query} q @returns {Promise<Map<string, Kind>>} */
async function ask(q) {
  const list = Number(await born.idOf(q, LIST).catch(() => 0)) || 0, out = new Map([...(process.env.MENCH_DEV ? held() : []), ...laid(), ...read]);
  const rows = list ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: list, entity_type: INCLUDE, alone: true }, `u.id, ${born.BORN('u')} AS born, coalesce(u.cover, '') AS cover`) : [], ids = rows.map(r => Number(r.id));
  const were = ids.length ? await mench.interactions(q, { entity_in: ids, entity_type: ENTITY, value: mench.SOME }, `DISTINCT c.entity_in AS id, ${COVER} AS cover`) : [];
  for (const r of rows) out.set(low(r.born), { now: r.cover, ever: new Set([r.cover, ...were.filter(w => Number(w.id) === Number(r.id)).map(w => String(w.cover).trim())]) });
  return out;
}
/** @param {Mench.Query} q */
async function look(q) { read = await made('the pictures of new things', () => ask(q)); return read.size; }
const picture = (/** @type {string} */ kind) => (read.get(low(kind)) || { now: '' }).now;
/** @param {any} cover @param {string[]} kinds */
const plain = (cover, kinds) => { const c = String(cover || '').trim(); return !c || kinds.some(k => { const x = read.get(low(k)); return !!x && x.ever.has(c); }); };
module.exports = { LIST, look, ask, picture, plain };
