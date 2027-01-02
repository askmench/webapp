// @ts-check
// https://mench.com/@11256405 Nearby
// What is near each home, and how far: the grocery store, the pharmacy, the transit stop, the airport and the sights a guest asks for. What Mench is, in full: https://mench.com/about
'use strict';
/* Each kind of place that is looked for stands under @LookedForNearHomes, and its link says how many of it, within how far, and for what Mench does not hold itself, how OpenStreetMap calls it:

     @InternationalAirports  3 within 120 km
     @GroceryStores          2 within 3 km: shop=supermarket

   The airports, the sights and the universities are on Mench with the place they stand at (@Coordinates), so the nearest are found without asking anybody. How well known each is their list says too, and one that is far better known comes before one that is
   a little nearer, and whatever falls far behind the first is left out: an airfield beside the airport (`chosen`). What is missing is asked of OpenStreetMap, whose map anybody may use (ODbL, its makers are named
   wherever it is shown), at one of three that answer questions of it for everybody, the next where one does not. Where none does, as on a day when many ask, Photon is asked, a search of the same map that says what is nearest to a point (`corners`). Where that does not either, what Mench holds itself is written
   meanwhile, and the rest is asked for at the next turn. None of them is ever told where a home is: the three are asked for everything of these kinds in a box some kilometers wide, and Photon for what is around a corner of a grid of half a kilometer, both the same for everybody. What is nearest is worked out here.

   A place that is near some home becomes an entity of its own, in the list of its kind, with its address at OpenStreetMap (@PlaceOnOpenStreetMap), so the same store is one entity for every home around it. What is near a home is a fact that names it: a link from the place to the
   home that says @Nearby, whose place among the links is how far it is, in meters. So the page of a home says it, a question by the links finds it (apps/7256.links.js), and Genie AI, its phone and the page of a guest's stay tell it (`told`).

     turn()         some of the homes that were not looked around yet, or not for @DaysBetweenLooksAround, a few boxes of the grid at a time. Only homes that are in use. What a home was looked around at, and when, stands on @LookedAround, said of it, with what was looked for then, by a short mark, so a kind that is added or changed has every home looked around again. A star stands there while the map is still to be asked
     told(ids, booked)   what is near one home, a line for each kind: [[its name, the places and how far, the number of the kind]]. Somebody who has not booked is told it roughly, so nobody finds the address by it */
const mench = require('../interactions'), together = require('../together'), outbound = require('../outbound'), entities = require('../entities'), { createHash } = require('crypto');
const { idsOf } = require('../born'), { made } = require('../memory'), { INCLUDE, ENTITY, LOCATE_ENTITY } = require('../ids');
const Sx = require('../say');
const N = Number, MAPS = ['https://overpass-api.de/api/interpreter', 'https://overpass.openstreetmap.fr/api/interpreter', 'https://overpass.private.coffee/api/interpreter'], PHOTON = 'https://photon.komoot.io/reverse', AGENT = { 'user-agent': 'Mench/1.0 (https://mench.com/about)' }, DAY = 86400000, CELL = 0.02, EDGE = 0.03, STEP = 0.005, TYPES = ['node', 'way', 'relation'], BARE = 'l.intent_in IS NULL AND l.intent_out IS NULL';
const MOST = require('../numbers')({ days: 'DaysBetweenLooksAround', boxes: 'BoxesLookedAroundAtOnce' });
const BORN = ['Nearby', 'LookedForNearHomes', 'LookedAround', 'PlaceOnOpenStreetMap', 'Coordinates', 'PMSLatitude', 'PMSLongitude', 'PMSActive'];

/* ---------- what needs neither Mench nor a map ---------- */
/** What a link says of a kind: how many at the most, within how many meters, and how OpenStreetMap calls it. Pure @param {any} value */
function kindOf(value) { const m = /^(\d{1,2}) within ([\d.]+) km(?:: (.+))?$/.exec(String(value || '').replace(/\s+/g, ' ').trim()); return m ? { most: N(m[1]), far: Math.round(N(m[2]) * 1000), tags: (m[3] || '').split(',').map(t => t.trim().split('=')).filter(t => t.length === 2 && t.every(x => /^[\w:]+$/.test(x))) } : null; }
/** A point as Mench writes it. Pure @param {any} v @returns {[number, number] | null} */
const pointOf = v => { const [lat, lng] = String(v || '').split(',').map(x => N(x.trim() || NaN)); return isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng) ? [lat, lng] : null; };
/** How many meters it is from one point to another, as the crow flies. Pure @param {number[]} a @param {number[]} b */
function meters(a, b) { const R = Math.PI / 180, h = Math.sin((b[0] - a[0]) * R / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2; return Math.round(12742000 * Math.asin(Math.sqrt(h))); }
/** The box of the grid a point lies in, and what is asked for around it: south, west, north, east. Pure @param {number[]} at */
const cellOf = at => at.map(x => (Math.floor(x / CELL) * CELL).toFixed(2)).join(','), boxOf = (/** @type {string} */ cell) => { const [lat, lng] = cell.split(',').map(N); return [lat - EDGE, lng - EDGE, lat + CELL + EDGE, lng + CELL + EDGE].map(x => x.toFixed(2)).join(','); };
/** What OpenStreetMap is asked for one box. Pure @param {{ tags: string[][] }[]} kinds @param {string} cell */
const questionOf = (kinds, cell) => `[out:json][timeout:50];(${[...new Set(kinds.flatMap(k => k.tags.map(t => `nwr["${t[0]}"="${t[1]}"]["name"](${boxOf(cell)});`)))].join('')});out center tags 2000;`;
/** The corner of a finer grid a point lies at, up to some hundred meters from it. Pure @param {number[]} at */
const cornerOf = at => at.map(x => (Math.round(x / STEP) * STEP).toFixed(3)).join(',');
/** What Photon said around one, in the words the three others have for it. Pure @param {any} data */
const elementsOf = data => ((data && data.features) || []).flatMap((/** @type {any} */ f) => { const p = f.properties || {}, c = (f.geometry && f.geometry.coordinates) || [], type = TYPES.find(t => t[0].toUpperCase() === p.osm_type); return type && p.osm_id && c.length === 2 ? [{ type, id: p.osm_id, lat: c[1], lon: c[0], tags: { [p.osm_key]: p.osm_value, name: p.name, 'addr:street': p.street } }] : []; });
/** What came back: [{ of: 'node/123', num, at, name, street, kind }]. Pure @param {any} data @param {any[]} kinds */
function placesOf(data, kinds) {
  return ((data && data.elements) || []).flatMap((/** @type {any} */ x) => { const t = x.tags || {}, at = x.lat !== undefined ? [x.lat, x.lon] : x.center ? [x.center.lat, x.center.lon] : null, kind = kinds.find(k => k.tags.some((/** @type {string[]} */ g) => t[g[0]] === g[1])), i = TYPES.indexOf(x.type);
    return !at || !kind || i < 0 || !t.name ? [] : [{ of: x.type + '/' + x.id, num: N(x.id) * 3 + i, at, name: String(t.name).replace(/\s+/g, ' ').trim().slice(0, 120), street: String(t['addr:street'] || '').trim().slice(0, 80), kind: kind.id }]; });
}
/** How well known something is, by its place in a list of what everybody knows: how many Wikipedias write of it (rank, apps/5736774.facts.js). 0 where nothing says so. Pure @param {any} place */
const knownBy = place => (N(place) > 1000 ? 1e6 / N(place) : 0);
/** Which of a kind are said of a home, the nearest first, each name once: two entrances of one station are one. Where it is said how well known they are, that counts as much as how near they are, and
    nothing is said that falls far behind the first. Pure @param {any[]} all each with `name`, `far` and `known` @param {{ most: number, far: number }} kind */
function chosen(all, kind) {
  const near = [...all].sort((a, b) => a.far - b.far).filter((x, i, list) => list.findIndex(y => y.name.toLowerCase() === x.name.toLowerCase()) === i); if (!near.some(x => x.known)) return near.slice(0, kind.most);
  const weight = (/** @type {any} */ x) => (x.known || 1) / (x.far + kind.far / 12), by = [...near].sort((a, b) => weight(b) - weight(a)), first = weight(by[0]); return by.filter(x => weight(x) >= first * 0.45).slice(0, kind.most).sort((a, b) => a.far - b.far);
}
/** The same of what stands somewhere. Pure @param {number[]} home @param {any[]} all each with `at` @param {{ most: number, far: number }} kind */
const nearest = (home, all, kind) => chosen(all.map(x => ({ ...x, far: Math.max(1, meters(home, x.at)) })).filter(x => x.far <= kind.far), kind);
/** How far that is, in words: on foot where somebody would walk, and in miles too where not. Roughly for whoever has not booked. Pure @param {number} m @param {boolean} booked */
function farSaid(m, booked) {
  if (!booked) return Sx('SayAbout4p3r', "about {}", m < 750 ? '500 m' : Math.max(1, Math.round(m / 1000)) + ' km');
  const how = m < 995 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m < 9950 ? (m / 1000).toFixed(1).replace('.0', '') : Math.round(m / 1000)) + ' km'; return m < 115 ? Sx('SayAMinuteOnFoot3mw4', "{}, a minute on foot", how) : m <= 2500 ? Sx('SayMinutesOnFoot951d', "{}, {} minutes on foot", how, Math.max(2, Math.round(m / 75))) : Sx('SayOrMiles27h6', "{}, or {} miles", how, m < 16000 ? (m / 1609).toFixed(1).replace('.0', '') : Math.round(m / 1609));
}

/* q, pool          the database
   site()           the home site, in whose name it is written
   freeHandle(run, name)   a handle nobody has
   ask              how OpenStreetMap is asked (outbound.js)
   rest(ms)         what it waits between one question and the next, as its makers ask of whoever asks much */
/** @param {{ q: any, pool: any, site: () => number, freeHandle: (run: any, name: string) => Promise<string>, ask?: (url: string, how: any) => Promise<any>, moved?: () => void, now?: () => number, rest?: (ms?: number) => Promise<any>, log?: (line: string) => void }} given */
module.exports = ({ q, pool, site, freeHandle, ask = /** @type {any} */ (outbound.call), moved = () => {}, now = Date.now, rest = (ms = 3000) => new Promise(r => { setTimeout(r, ms); }), log = () => {} }) => {
  const known = /** @returns {Promise<any>} */ () => made('what is looked for near homes', async () => {
    const at = await idsOf(q, BORN), E = Object.fromEntries(BORN.map(h => [h, N(at[h.toLowerCase()]) || 0])), list = E.LookedForNearHomes ? await entities.under(q, E.LookedForNearHomes) : [];
    return { ...E, key: createHash('sha1').update(list.map((/** @type {any} */ k) => k.id + ' ' + k.value).join('\n')).digest('hex').slice(0, 6), kinds: list.flatMap((/** @type {any} */ k) => { const is = kindOf(k.value); return is ? [{ id: N(k.id), name: k.name, handle: k.handle, cover: k.cover, ...is }] : []; }) };
  });
  const today = () => new Date(now()).toISOString().slice(0, 10);

  /** What is known near a home, and near the building it is in where it says nothing itself @param {number[]} ids @param {boolean} booked @returns {Promise<[string, string, number][]>} */
  async function told(ids, booked) {
    const k = await known(); if (!k.Nearby || !k.kinds.length || !ids.length) return [];
    const rows = await q(`SELECT l.entity_out AS home, l.num AS far, m.entity_in AS kind, m.num AS place, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_in JOIN mench.active_links m ON m.entity_out = l.entity_in AND m.entity_in = ANY($2::bigint[]) AND m.entity_type = ${INCLUDE} AND m.intent_in IS NULL AND m.intent_out IS NULL
      WHERE l.entity_out = ANY($1::bigint[]) AND l.entity_type = ${INCLUDE} AND l.value = $3 AND l.num > 0 AND ${BARE} ORDER BY l.num`, [ids, k.kinds.map((/** @type {any} */ x) => x.id), '@' + k.Nearby]), of = ids.find(id => rows.some((/** @type {any} */ r) => N(r.home) === id));
    return k.kinds.flatMap((/** @type {any} */ kind) => { const its = chosen(rows.filter((/** @type {any} */ r) => N(r.home) === of && N(r.kind) === kind.id).map((/** @type {any} */ r) => ({ name: r.name, far: N(r.far), known: knownBy(r.place) })), kind); return its.length ? [/** @type {[string, string, number]} */ ([kind.name, its.map((/** @type {any} */ r) => r.name + ' (' + farSaid(N(r.far), booked) + ')').join('; '), kind.id])] : []; });
  }
  /** What is looked for, and which of it comes from OpenStreetMap: wherever one of those is shown, its makers are named @returns {Promise<{ all: Set<number>, map: Set<number> }>} */
  const kinds = async () => { const all = (await known()).kinds; return { all: new Set(all.map((/** @type {any} */ k) => k.id)), map: new Set(all.filter((/** @type {any} */ k) => k.tags.length).map((/** @type {any} */ k) => k.id)) }; };

  /** One turn: what it did, in words, or nothing where there was nothing to do */
  async function turn() {
    const k = await known(); if (!k.Nearby || !k.LookedAround || !k.Coordinates || !k.kinds.length || !k.PMSLatitude || !k.PMSLongitude) return '';
    const said = await q(`SELECT a.entity_out AS id, a.value AS lat, o.value AS lng, (SELECT m.id FROM mench.active_links m WHERE m.entity_in = $3 AND m.entity_out = a.entity_out AND ${BARE.replace(/l\./g, 'm.')} ORDER BY m.id DESC LIMIT 1) AS mark, (SELECT m.value FROM mench.active_links m WHERE m.entity_in = $3 AND m.entity_out = a.entity_out AND ${BARE.replace(/l\./g, 'm.')} ORDER BY m.id DESC LIMIT 1) AS looked,
        (SELECT z.entity_in FROM mench.active_links z WHERE z.entity_out = a.entity_out AND z.entity_type = ${LOCATE_ENTITY} AND ${BARE.replace(/l\./g, 'z.')} ORDER BY z.id LIMIT 1) AS town
      FROM mench.active_links a JOIN mench.active_links o ON o.entity_out = a.entity_out AND o.entity_in = $2 AND o.entity_creator = a.entity_creator WHERE a.entity_in = $1 AND a.entity_type = ${INCLUDE} AND o.entity_type = ${INCLUDE} AND a.value IS NOT NULL AND NOT EXISTS (SELECT 1 FROM mench.active_links n WHERE n.entity_in = $4 AND n.entity_out = a.entity_out AND n.entity_creator = a.entity_creator AND n.value = 'No')
      ORDER BY a.entity_out, a.id DESC`, [k.PMSLatitude, k.PMSLongitude, k.LookedAround, k.PMSActive]);
    const homes = new Map(); for (const r of said) { const at = pointOf(r.lat + ',' + r.lng); if (at && !homes.has(N(r.id))) homes.set(N(r.id), { id: N(r.id), at, cell: cellOf(at), spot: at.map(x => x.toFixed(3)).join(','), mark: N(r.mark) || 0, looked: String(r.looked || ''), town: N(r.town) || 0 }); }
    const due = [...homes.values()].filter(h => { const [day, spot, key] = h.looked.split(' '); return !day || spot !== h.spot || key !== k.key || now() - Date.parse(day) > MOST.days * DAY; }); if (!due.length) return '';
    // what Mench holds itself: where each airport, each sight stands
    const own = k.kinds.filter((/** @type {any} */ x) => !x.tags.length), mapped$ = k.kinds.filter((/** @type {any} */ x) => x.tags.length), held = new Map(own.map((/** @type {any} */ x) => [x.id, /** @type {any[]} */ ([])]));
    for (const r of own.length ? await q(`SELECT l.entity_in AS kind, l.entity_out AS id, l.num AS place, coalesce(nullif(u.name, ''), u.handle) AS name, c.value FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out JOIN mench.active_links c ON c.entity_out = l.entity_out AND c.entity_in = $2 AND c.entity_type = ${INCLUDE} WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_type = ${INCLUDE} AND ${BARE}`, [own.map((/** @type {any} */ x) => x.id), k.Coordinates]) : []) { const at = pointOf(r.value); if (at) /** @type {any[]} */ (held.get(N(r.kind))).push({ id: N(r.id), name: r.name, at, known: knownBy(r.place) }); }
    const cells = [...new Set(due.map(h => h.cell))].slice(0, MOST.boxes), near = (/** @type {any} */ h, /** @type {any[]} */ kinds, /** @type {any[]} */ found) => kinds.flatMap(kind => nearest(h.at, kind.tags.length ? found.filter(x => x.kind === kind.id) : held.get(kind.id) || [], kind)); let looked = 0, wrote = 0, fresh = 0, silent = '', shut = '';      // (shut: why none of the three that read a box answered, at this turn)
    for (const [i, cell] of cells.entries()) {
      if (i && mapped$.length && !shut) await rest();
      const its = due.filter(h => h.cell === cell); let said = shut ? { data: null, why: shut } : mapped$.length ? await around(questionOf(mapped$, cell)) : { data: null, why: '' };
      if (said.why) { shut = said.why; said = await corners(mapped$, its); if (said.why) { silent = shut + ', ' + said.why; break; } }
      const found = placesOf(said.data, mapped$), done = await together(pool, run => lay(run, k, its.map(h => ({ h, near: near(h, k.kinds, found) })))); looked += its.length; wrote += done.links; fresh += done.made;
    }
    // no map answers: what Mench holds itself is written of every home that was never looked around where it stands
    const first = silent ? due.filter(h => h.looked.split(' ')[1] !== h.spot) : []; if (first.length) { const done = await together(pool, run => lay(run, k, first.map(h => ({ h, near: near(h, own, []) })), true)); wrote += done.links; }
    if (silent && !looked && !first.length) throw new Error('OpenStreetMap did not answer (' + silent + ')');
    moved(); log('looked around ' + looked + ' homes: ' + wrote + ' links, ' + fresh + ' places that were new' + (shut && !silent ? ', asked of Photon (' + shut + ')' : '') + (silent ? '. OpenStreetMap did not answer (' + silent + '), and ' + first.length + ' homes have what Mench holds itself meanwhile' : '')); return Sx('SayLookedAroundHomesAndFoundPlacesThatWereNew1p3s', "Looked around {} homes, and found {} places that were new", looked + first.length, fresh);
  }
  // what a map says of a box: { data } of the first that answers, or { why } none did
  async function around(/** @type {string} */ question) {
    const not = []; for (const map of MAPS) { const r = await ask(map + '?' + new URLSearchParams({ data: question }), { headers: AGENT, ms: 60000, most: 8 * 1024 * 1024 }); if (r.status === 200 && r.data && Array.isArray(r.data.elements) && !r.data.remark) return { data: r.data, why: '' }; not.push(missed(map, r)); }      // (remark: it broke off before it had read all of the box)
    return { data: null, why: not.join(', ') };
  }
  const missed = (/** @type {string} */ map, /** @type {any} */ r) => new URL(map).hostname + ' ' + (r.status || r.why || (r.late ? 'too late' : 'no answer'));
  // and what Photon says of each kind, around every corner some of these homes lie at: { data } in the same words, or { why } it did not answer
  async function corners(/** @type {any[]} */ kinds, /** @type {any[]} */ homes) {
    const all = new Map(); for (const corner of new Set(homes.map(h => cornerOf(h.at)))) for (const kind of kinds) for (const [key, value] of kind.tags) {
      const [lat, lon] = corner.split(','), r = await ask(PHOTON + '?' + new URLSearchParams({ lat, lon, osm_tag: key + ':' + value, radius: String(Math.ceil(kind.far / 1000) + 1), limit: '40' }), { headers: AGENT, ms: 20000, most: 2 * 1024 * 1024 });
      if (r.status !== 200 || !r.data || !Array.isArray(r.data.features)) return { data: null, why: missed(PHOTON, r) }; for (const e of elementsOf(r.data)) all.set(e.type + e.id, e); await rest(1000);
    }
    return { data: { elements: [...all.values()] }, why: '' };
  }

  // The links of these homes, each written where it is not there as it is, with the places that are new and the day it was looked
  async function lay(/** @type {any} */ run, /** @type {any} */ k, /** @type {any[]} */ homes, part = false) {      // (part: what the map says is still missing, so nothing is taken back)
    const S = site(), all = new Map(homes.flatMap(x => x.near).filter(p => !p.id).map(p => [p.num, p])), nums = [...all.keys()], at = new Map(nums.length ? (await mench.links(run, { entity_in: k.PlaceOnOpenStreetMap, entity_type: INCLUDE, alone: true, entity_out: mench.SOME, num: nums }, 'l.num, l.entity_out')).map(l => [N(l.num), N(l.entity_out)]) : []); let made$ = 0;
    for (const p of all.values()) if (!at.has(p.num) && k.PlaceOnOpenStreetMap) {
      const kind = k.kinds.find((/** @type {any} */ x) => x.id === p.kind), home = homes.find(x => x.near.includes(p)).h, handle = await freeHandle(run, p.street ? p.name + ' ' + p.street : p.name), id = await mench.write(run, S, S, ENTITY, { value: mench.entityOf({ handle, name: p.name, cover: kind.cover, bio: p.street ? Sx('SayOn84f0', "{}, on {}", kind.name, p.street) : kind.name }) }), put = (/** @type {number} */ of, /** @type {any} */ value, /** @type {any} */ num = undefined) => ({ type: INCLUDE, entity_in: of, entity_out: id, value, num });
      await mench.writeAll(run, S, S, [put(p.kind, undefined), put(k.PlaceOnOpenStreetMap, 'https://www.openstreetmap.org/' + p.of, p.num), put(k.Coordinates, p.at.map((/** @type {number} */ x) => x.toFixed(4)).join(', ')), ...(home.town ? [{ type: LOCATE_ENTITY, entity_in: home.town, entity_out: id }] : [])]); at.set(p.num, id); made$++;
    }
    const ids = homes.map(x => x.h.id), had = await mench.links(run, { entity_type: INCLUDE, alone: true, entity_out: ids, entity_in: mench.SOME, value: '@' + k.Nearby }, 'l.id, l.entity_in, l.entity_out, l.num, l.entity_creator AS by', 'l.id'), links = /** @type {any[]} */ ([]), theirs = /** @type {any[]} */ ([]), gone = [];
    // what somebody wrote by hand is given its distance where its place is known, and stays
    const there = new Map((had.length ? await mench.links(run, { entity_in: k.Coordinates, entity_type: INCLUDE, alone: true, entity_out: [...new Set(had.map(l => N(l.entity_in)))] }, 'l.entity_out, l.value') : []).map(l => [N(l.entity_out), pointOf(l.value)]));
    for (const { h, near } of homes) {
      const own = had.filter(l => N(l.entity_out) === h.id), want = new Map(near.map((/** @type {any} */ p) => [p.id || at.get(p.num), p.far]).filter((/** @type {any[]} */ x) => x[0] && x[0] !== h.id));
      for (const l of own) { const id = N(l.entity_in), p = there.get(id), far = want.get(id) || (p ? Math.max(1, meters(h.at, p)) : 0); if (!want.has(id) && N(l.by) === S) { if (!part) gone.push(N(l.id)); continue; } want.delete(id); if (far && Math.abs(far - N(l.num)) > 20) (N(l.by) === S ? links : theirs).push({ type: INCLUDE, entity_in: id, entity_out: h.id, value: '@' + k.Nearby, num: far, replaces: N(l.id), by: N(l.by) }); }
      for (const [id, far] of want) links.push({ type: INCLUDE, entity_in: id, entity_out: h.id, value: '@' + k.Nearby, num: far });
      links.push({ type: INCLUDE, entity_in: k.LookedAround, entity_out: h.id, value: today() + ' ' + h.spot + ' ' + (part ? '*' : k.key), replaces: h.mark || undefined });
    }
    const bare = (/** @type {any} */ { by, ...l }) => l; await mench.writeAll(run, S, S, links.map(bare)); for (const by of new Set(theirs.map(l => l.by))) await mench.writeAll(run, S, by, theirs.filter(l => l.by === by).map(bare)); await mench.takeBack(run, S, S, gone); return { links: links.length + theirs.length - homes.length, made: made$ };      // (what somebody wrote stays theirs)
  }
  return { turn, told, kinds };
};
Object.assign(module.exports, { kindOf, pointOf, meters, cellOf, boxOf, cornerOf, questionOf, elementsOf, placesOf, chosen, nearest, farSaid });
