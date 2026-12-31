// @ts-check
// Emoji: each one is an entity on Mench, under one of the groups Unicode sorts them into. What Mench is, in full: https://mench.com/about
'use strict';
/* An emoji's entity wears it as its picture, goes by the name Unicode gives it, and holds in its description the words it is found by. It stands
   under its group (@EmojiGroups, apps/7748583.js) in Unicode's own order, and the link that places it says which edition of Unicode's list it came
   with: a phone older than that has no picture for it, and the page leaves out what the device in hand cannot draw (apps/7755079.page.js).

     json()              every emoji a page chooses from, read from memory: [{ g: the group's key, e: [[emoji, name, words, edition] …] } …]
     groups()            the ids of the groups
     look({ site, … })   Unicode's list of today is read, and every emoji Mench never held is written under its group: by a loop that
                         references @NewEmojis, once a day (apps/3904406.run.js), and by the server at its start on a Mench that holds none. One taken
                         out of its group since stays out */
const mench = require('../interactions');
const born = require('../born'), pub = require('../publish'), registry = require('../registry'), { UNDER } = require('../listorder'), { MENUS } = require('./7748583'), { made } = require('../memory');
const { INTENT, ENTITY } = require('../ids');
// Which emoji there are is Unicode's to say, and by which words one is found is in its CLDR, what things are called in every language. Each
// address holds the newest edition
const LIST = 'https://www.unicode.org/Public/emoji/latest/emoji-test.txt';
const WORDS = ['annotations-full/annotations', 'annotations-derived-full/annotationsDerived'].map(at => 'https://raw.githubusercontent.com/unicode-org/cldr-json/main/cldr-json/cldr-' + at + '/en/annotations.json');
const TONES = /[\u{1F3FB}-\u{1F3FF}]/u, EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u, SIGNS = { '#': 'number sign', '*': 'asterisk' }, STEP = 100;
const bare = (/** @type {string} */ c) => String(c || '').replace(/\uFE0F/g, '');      // with or without the sign that asks for colors, it is the same emoji

/** Unicode's list, in its order, without the five skin tones of a hand or a face
 * @param {string} text @returns {{ emoji: string, group: string, edition: string, name: string }[]} */
function parse(text) {
  const out = []; let group = '';
  for (const line of String(text).split('\n')) {
    const g = /^# group: (.+)$/.exec(line), m = g ? null : /^([0-9A-F][0-9A-F ]*?)\s*; fully-qualified\s*# \S+ E(\d+\.\d+) (.+)$/.exec(line);
    if (g) group = g[1].trim();
    else if (m) { const emoji = String.fromCodePoint(...m[1].split(' ').map(h => parseInt(h, 16))); if (!TONES.test(emoji)) out.push({ emoji, group, edition: m[2], name: m[3].trim() }); }
  }
  return out;
}
/** the handle its entity is born with: "flag: Côte d’Ivoire" is @EmojiFlagCoteDIvoire @param {string} name */
const handleOf = name => 'Emoji' + name.replace(/[#*]$/, s => SIGNS[/** @type {'#' | '*'} */ (s)]).normalize('NFKD').replace(/[\u0300-\u036f’']/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('').slice(0, 50);

/** Where the ones that are new stand: between the two they stand between in Unicode's list, by the numbers those have
 * @param {{ num?: number }[]} list a group in Unicode's order: `num` where it is held already @returns {number[]} a number for each of them */
function places(list) {
  let last = 0;
  return list.map((e, i) => {
    if (e.num) return (last = Math.max(last, e.num));
    const next = list.findIndex((x, k) => k > i && (x.num || 0) > last), room = next < 0 ? STEP : (Number(list[next].num) - last) / (list.slice(i, next).filter(x => !x.num).length + 1);
    return (last = Math.round(last + room));
  });
}

/** @param {{ q: Mench.Query, pool: any, fetch?: typeof globalThis.fetch }} at */
module.exports = ({ q, pool, fetch = globalThis.fetch }) => {
  const read = async (/** @type {string} */ url) => { const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(new URL(url).host + ' answered ' + r.status); return r.text(); };
  async function groups() {
    const all = Object.entries(MENUS.EmojiGroups).filter(([key]) => key !== '_'), at = await born.idsOf(q, all.map(x => x[1]));
    return all.map(([key, handle]) => ({ key, handle, id: Number(at[handle.toLowerCase()]) || 0 })).filter(g => g.id);
  }
  const held = async (/** @type {{ id: number }[]} */ of) => of.length ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: of.map(g => g.id), entity_type: pub.INCLUDE, alone: true }, 'l.entity_in AS at, l.num, l.value AS edition, u.cover, u.name, u.bio', `l.entity_in, ${UNDER('l')}`) : [];
  const json = () => made('the emoji', async () => {
    const of = await groups(), rows = (await held(of)).filter(r => EMOJI.test(r.cover || '') && !/[\s<>&"']/.test(r.cover));
    return JSON.stringify(of.map(g => ({ g: g.key, e: rows.filter(r => Number(r.at) === g.id).map(r => [r.cover, r.name || '', String(r.bio || '').toLowerCase().replace(/[,\s]+/g, ' ').trim(), r.edition || '']) })).filter(g => g.e.length));
  });
  /** @param {{ site: { id: number }, by?: string, creator?: number, log?: (line: string) => void }} o  by: the handle its writer was born with, or creator: their id
   * @returns {Promise<{ emoji: string, name: string }[]>} the ones that were written */
  async function look({ site, by = '', creator = 0, log = () => {} }) {
    const all = parse(await read(LIST)), of = await groups(), rows = await held(of), have = new Map(rows.map(r => [bare(r.cover), Number(r.num) || 0]));
    if (all.length < 1000 || of.length < 9) throw new Error('the list holds ' + all.length + ' emoji, and Mench ' + of.length + ' groups');
    const names = all.filter(e => !have.has(bare(e.emoji))).map(e => '@' + handleOf(e.name).toLowerCase()); if (!names.length) return [];
    // (a handle Mench ever held is not written again: whoever took an emoji away wanted it gone)
    const was = new Set((await mench.interactions(q, { entity_type: [INTENT, ENTITY], if: `lower(left(split_part(value, E'\\n', 1), 130)) = ANY(:names)`, given: { names } }, `DISTINCT lower(split_part(value, E'\\n', 1)) AS h`)).map(r => r.h));
    if (names.every(h => was.has(h))) return [];
    const words = new Map(), added = [];
    for (const url of WORDS) for (const [c, x] of Object.entries(/** @type {any} */ (Object.values(JSON.parse(await read(url)))[0]).annotations)) words.set(bare(c), /** @type {any} */ (x).default || []);
    for (const g of of) {
      const list = all.filter(e => e.group === g.key), at = places(list.map(e => ({ num: have.get(bare(e.emoji)) })));
      const fresh = list.map((e, i) => ({ ...e, num: at[i], handle: handleOf(e.name) })).filter(e => !have.has(bare(e.emoji)) && !was.has('@' + e.handle.toLowerCase()));
      if (!fresh.length) continue;
      await registry.write(pool, { domain: site.id, creator, by, log, entities: fresh.map(e => ({ handle: e.handle, name: e.name[0].toUpperCase() + e.name.slice(1), cover: e.emoji, bio: (words.get(bare(e.emoji)) || []).join(', '), under: [[g.handle, e.num, e.edition]] })) });
      added.push(...fresh.map(e => ({ emoji: e.emoji, name: e.name })));
    }
    return added;
  }
  /** Which entity each of these emoji is, and which emoji each of these entities is @param {string[]} faces @returns {Promise<Map<string, number>>} */
  const named = async faces => { const of = faces.length ? await groups() : []; return new Map((of.length ? await mench.links(q, { with: { u: 'entity_out' }, entity_in: of.map(g => g.id), entity_type: pub.INCLUDE, alone: true, 'u.cover': faces }, 'u.cover, u.id', 'u.id DESC') : []).map(r => [r.cover, Number(r.id)])); };
  /** @param {number[]} ids @returns {Promise<Map<number, string>>} */
  const faces = async ids => new Map((ids.length ? await mench.entities(q, { id: ids }, 'id, cover') : []).map(r => [Number(r.id), String(r.cover || '')]));
  return { json, groups, look, named, faces };
};
Object.assign(module.exports, { parse, handleOf, places, bare });
