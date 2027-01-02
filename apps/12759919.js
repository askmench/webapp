// App 12759919 on mench.com: As It Was (@AsItWas). What a page said on a day, and what is different today. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written over on Mench: a change is an interaction that names the one whose place it takes, and what is only taken away is named by a removal. So what something said on a day is read from the interactions themselves: each
   that was written by then, and that nothing written by then had taken the place of. Nothing is kept for it, and nothing had to be thought of beforehand.

     the moment    a day, up to its end by the clock of the site, or a minute, such as the one in which a guest booked. One before it came to Mench shows the first day it was here, and says so
     an entity     its name, handle, picture and words, and every link that placed it: a field with what it said, a fact that names somebody, a list it was in
     an intent     its words
     today         the same as it stands now, beside it: what was changed, what is over, and what came since
     who           what everybody knows (the lists of @Encyclopedia, the apps) any member. What a connection brought in, such as a listing, who reads that connection, with what it said. Anything else whoever may change it, as the
                   earlier versions of an intent are its writer's, and whoever may read the history of all of Mench (@MayReadHistory). What a private field says is told to nobody here who is not told it on the page itself */
const mench = require('../interactions'), born = require('../born'), spaces = require('../spaces'), zones = require('../zones'), facts = require('./5736774.facts'), { UNDER } = require('../listorder'), { may } = require('../rights');
const Sx = require('../say');
const { ENTITY, INTENT, REMOVAL, INCLUDE, LOCATE_ENTITY } = require('../ids');
const MOST = require('../numbers')({ rows: 'LinksShownAsTheyWere', days: 'DaysOfChangeShown', told: 'CharactersToldOfAChange', whole: 'CharactersInAValue' });
const N = Number, PLACED = [INCLUDE, LOCATE_ENTITY], DAY = 86400000, LOOKED = 4000;      // (LOOKED: how many of the newest changes its days are counted from)

/** What somebody asks for, as a moment: a day, which is over by then, or a minute. null where it is neither. Pure @param {string} text @param {string} zone @param {number} now @returns {{ at: number, day: string, time: string } | null} */
function moment(text, zone, now) {
  const t = String(text || '').trim(), day = /^\d{4}-\d{2}-\d{2}$/.test(t) && !isNaN(Date.parse(t)), ms = day ? zones.startOf(new Date(Date.parse(t) + DAY).toISOString().slice(0, 10), zone) - 1 : /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(t) ? Date.parse(t) : NaN; if (!Number.isFinite(ms)) return null;
  const at = Math.min(ms, now), w = zones.wall(zone, at); return { at, day: w.day, time: day ? '' : w.time };
}
/** Days with how many changes each had, the newest first. Pure @param {(string | Date)[]} times @param {string} zone @param {number} most */
function daysOf(times, zone, most) { const by = new Map(); for (const t of times) { const d = zones.dayIn(zone, +new Date(t)); by.set(d, (by.get(d) || 0) + 1); } return [...by].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, most).map(([day, n]) => ({ day, n })); }
/** What was said beside what is said, field by field: { changed: [{ field, was, now }], same: [{ field, was }], stood: where it was in, each with whether it is over, since: fields and places that came after }. Each of `was` and `now` is a line
    { field: { handle, name, … } or null for a place, key: what tells one field from another, sign: what tells two lines apart }. Pure @param {any[]} was @param {any[]} now */
function beside(was, now) {
  const byKey = rows => { const m = new Map(); for (const r of rows) if (r.field) (m.get(r.key) || m.set(r.key, []).get(r.key)).push(r); return m; }, a = byKey(was), b = byKey(now), signs = rows => new Set(rows.map(r => r.sign)), changed = [], same = [], since = [];
  for (const [key, rows] of a) { const other = b.get(key) || [], x = signs(rows), y = signs(other); if (x.size === y.size && [...x].every(s => y.has(s))) same.push({ field: rows[0].field, was: rows }); else changed.push({ field: rows[0].field, was: rows, now: other }); }
  for (const [key, rows] of b) if (!a.has(key)) since.push({ field: rows[0].field, now: rows });
  const places = rows => [...new Map(rows.filter(r => !r.field).map(r => [r.sign, r])).values()], there = signs(places(now)), before = signs(places(was));
  return { changed, same, stood: places(was).map(r => ({ ...r, over: !there.has(r.sign) })), since: [...since, ...places(now).filter(r => !before.has(r.sign)).map(r => ({ place: r }))] };
}
// an entity as an interaction says it, and the words of an intent
const faceOf = value => { const [handle = '', cover = '', name = '', ...bio] = String(value || '').split('\n'); return { handle: handle.replace(/^@/, ''), cover, name: name || handle.replace(/^@/, ''), bio: bio.join('\n').trim() }; };
const wordsOf = value => String(value || '').split('\n').slice(1).join('\n').replace(/^\n+|\s+$/g, '');

/* q; BROUGHT_IN(a)      as SQL: whether a connection brought the entity `a` in
   owns, writes, reads   who may change an entity, or an intent; and the connections a member reads
   hidden, opener, shut  whether a link's value is private, whether this member may be told it, and the fields that say nothing of where something stands (apps/5736774.js). `looked()` is waited for first
   called, became        the names of what a connection brought in, for who reads it; and what an entity was merged into
   formerly, named       the address something has today by one it had; and the words of an intent with the names of today */
module.exports = ({ q, BROUGHT_IN, owns, writes, reads, looked = async () => {}, hidden, opener, shut, called = async () => {}, became = async () => new Map(), formerly = async () => '', named, now = Date.now }) => {
  const clock = async () => (await zones.now(q)).site;
  // what an entity or an intent was by then: its newest version, and whether it was gone; and the first there ever was
  const versions = (kind, id, at) => mench.interactions(q, { entity_type: kind, [kind === ENTITY ? 'entity_in' : 'intent_in']: id, [kind === ENTITY ? 'intent_in' : 'entity_in']: mench.NONE, entity_out: mench.NONE, intent_out: mench.NONE, time: { upto: new Date(at) }, given: { at: new Date(at) } },
    `c.id, c.time, ${kind === ENTITY ? 'mench.by_name(c.value)' : 'c.value'} AS value, EXISTS (SELECT 1 FROM mench.interactions r WHERE r.replaces = c.id AND r.entity_type = ${REMOVAL} AND r.time <= :at) AS gone`, 'c.id DESC', 1);
  const began = async (kind, id) => { const [c] = await mench.interactions(q, { entity_type: kind, [kind === ENTITY ? 'entity_in' : 'intent_in']: id, [kind === ENTITY ? 'intent_in' : 'entity_in']: mench.NONE, entity_out: mench.NONE, intent_out: mench.NONE }, 'min(c.time) AS time'); return c && c.time ? +new Date(c.time) : 0; };

  /* The links that placed an entity: those that stood by a moment, or stand today (`at` null), as rows of one shape */
  const COLUMNS = a => `${a}.id, ${a}.entity_type AS type, ${a}.entity_in, ${a}.entity_out, ${a}.entity_creator AS creator, ${a}.value, ${a}.num`;
  const standing = (id, at) => (at === null ? mench.links(q, { entity_out: id, entity_in: mench.SOME, entity_type: PLACED, alone: true }, COLUMNS('l'), UNDER('l'), MOST.rows)
    : mench.interactions(q, { entity_out: id, entity_in: mench.SOME, entity_type: PLACED, alone: true, time: { upto: new Date(at) }, if: 'NOT EXISTS (SELECT 1 FROM mench.interactions r WHERE r.replaces = c.id AND r.time <= :at)', given: { at: new Date(at) } }, COLUMNS('c'), UNDER('c'), MOST.rows));
  async function lines(me, u, rows, { known, tells, opens, closed, mine }) {
    const lost = rows.map(r => N(r.entity_in)).filter(id => !known.has(id)), fresh = [...new Set(lost)];
    if (fresh.length) { const into = await became(fresh).catch(() => new Map()), ids = [...new Set(fresh.map(id => N(into.get(id)) || id))], found = await mench.entities(q, { id: ids }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.entity_creator AS creator, ${BROUGHT_IN('u')} AS brought`), by = new Map(found.map(x => [N(x.id), x]));
      const brought = found.filter(x => x.brought); if (brought.length) await called(brought, me).catch(() => {}); for (const id of fresh) known.set(id, by.get(N(into.get(id)) || id) || null); }
    const out = [], at$ = await born.idsOf(q, ['Nearby', 'PMSPicture', 'PMSPictures']).catch(() => ({})), near = N(at$.nearby), pics = new Set([at$.pmspicture, at$.pmspictures].map(N).filter(Boolean));
    for (const r of rows) {
      const o = known.get(N(r.entity_in)); if (!o || shut().has(N(r.entity_in)) || closed.has(N(r.entity_in)) || (mine && o.brought && !mine.has(N(o.creator)) && !mine.has(N(r.creator)))) continue;
      const is = { handle: o.handle, name: o.title || o.name, cover: o.cover }, f = N(r.type) === INCLUDE ? tells.by.get(String(r.value || '')) : null, row = { ...r, made: u.creator }, secret = !!r.value && hidden(row) && !opens(row), text = secret ? '' : String(r.value || '').trim();
      if (f) out.push({ field: { handle: f.handle, name: f.name }, key: 'f' + f.id, sign: 'f' + o.id, to: is, far: f.id === near ? N(r.num) || undefined : undefined });
      else if (text && !/^@\d+$/.test(text)) out.push({ field: is, key: 'v' + o.id, sign: 'v' + text, text, pic: pics.has(N(o.id)) || undefined });
      else out.push({ field: null, key: '', sign: 'p' + N(r.type) + ':' + o.id, place: is, lies: N(r.type) === LOCATE_ENTITY || undefined, secret: secret || undefined });
    }
    const order = new Map([...tells.by.values()].map((f, i) => [f.handle, i])), at = x => (x.field && order.has(x.field.handle) ? order.get(x.field.handle) : order.size); return out.map((x, i) => [x, i]).sort(([a, i], [b, j]) => at(a) - at(b) || i - j).map(([x]) => x);      // (what anybody may read stands in the order of @Facts, and the rest as it was put)
  }
  // when it was changed: its own words, what placed it, and what was taken away
  async function changes(kind, id) {
    const own = mench.interactions(q, { entity_type: kind, [kind === ENTITY ? 'entity_in' : 'intent_in']: id, [kind === ENTITY ? 'intent_in' : 'entity_in']: mench.NONE, entity_out: mench.NONE, intent_out: mench.NONE }, 'c.time', 'c.id DESC', LOOKED); if (kind === INTENT) return (await own).map(r => r.time);
    const placed = { 'v.entity_out': id, 'v.entity_in': mench.SOME, 'v.entity_type': PLACED, 'v.intent_in': mench.NONE, 'v.intent_out': mench.NONE };
    return (await Promise.all([own, mench.interactions(q, { entity_out: id, entity_in: mench.SOME, entity_type: PLACED, alone: true }, 'c.time', 'c.id DESC', LOOKED),
      q(`SELECT c.time FROM mench.interactions v JOIN mench.interactions c ON c.replaces = v.id AND c.entity_type = ${REMOVAL} WHERE v.entity_out = $1 AND v.entity_in IS NOT NULL AND v.entity_type = ANY('{${PLACED}}'::bigint[]) AND v.intent_in IS NULL AND v.intent_out IS NULL ORDER BY c.id DESC LIMIT ${LOOKED}`, [id])])).flat().map(r => r.time);
  }
  // whether it is one of what everybody knows: in a list of @Encyclopedia, or an app
  const everybody = async id => { const at = await born.idsOf(q, ['Encyclopedia', 'ConnectorGroups', 'apps']), over = [at.encyclopedia, at.connectorgroups].map(N).filter(Boolean); return (await mench.links(q, { entity_out: id, entity_type: INCLUDE, alone: true, if: `(l.entity_in = :apps OR EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_out = l.entity_in AND k.entity_in = ANY(:over::bigint[]) AND k.entity_type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL))`, given: { apps: N(at.apps) || 0, over } }, '1', '', 1)).length > 0; };
  // whether this member sees an entity as it was: `x` with its creator and whether a connection brought it in, `mine` the connections they read (null: every one)
  async function opens(me, x, mine) { if (!me) return false; if (x.brought) return (mine === undefined ? new Set([me.id, ...(await reads(me).catch(() => []))].map(N)) : mine || { has: () => true }).has(N(x.creator)) || may(me, 'MayReadPrivateValues'); return may(me, 'MayReadHistory') || !!(await owns(me, x)) || everybody(N(x.id)); }

  /* What it was: { ok, kind, of, at, day, time, early: the day it came where that is later, zone, days, was, now, … }. `on`: a day or a minute; without one, the day before it was last changed */
  async function see(me, of, on = '') {
    if (!me) return { ok: false, signin: true }; await looked(); const entity = String(of || '').startsWith('@'), name = String(of || '').replace(/^[@#]/, '').trim().slice(0, 120), zone = await clock(), t = now();
    const [x] = !name ? [] : entity ? await mench.entities(q, /^\d{1,18}$/.test(name) ? { id: name } : { named: name }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, coalesce(u.bio, '') AS bio, u.entity_creator AS creator, ${BROUGHT_IN('u')} AS brought`) : await mench.intents(q, /^\d{1,18}$/.test(name) ? { id: name } : { named: name, body: mench.SOME }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator');
    if (!x) { const moved = name && await formerly(entity ? '@' : '#', name).catch(() => ''); return moved ? { ok: true, moved: (entity ? '@' : '') + moved } : { ok: true, missing: of }; }
    const id = N(x.id), kind = entity ? ENTITY : INTENT, mine = may(me, 'MayReadPrivateValues') ? null : new Set([me.id, ...(await reads(me).catch(() => []))].map(N)), personal = !mine;
    if (!(entity ? await opens(me, x, mine) : may(me, 'MayReadHistory') || await writes(me, x))) return { ok: true, closed: true, of: entity ? '@' + x.handle : '#' + x.hashtag };
    const since = await began(kind, id), days = daysOf(await changes(kind, id), zone, MOST.days), asked = moment(on, zone, t) || moment(new Date(zones.startOf((days[0] || { day: zones.dayIn(zone, t) }).day, zone) - 1).toISOString(), zone, t), first = zones.dayIn(zone, since), early = asked.at < since;
    const at = early ? moment(first, zone, t) : asked, [v] = await versions(kind, id, at.at), gone = !v || v.gone, face = { ok: true, kind: entity ? 'entity' : 'intent', at: new Date(at.at).toISOString(), day: at.day, time: at.time || undefined, early: early ? first : undefined, since: first, today: zones.dayIn(zone, t), zone, days, gone: gone || undefined };
    if (!entity) { const [was, is] = await named([gone ? '' : wordsOf(v.value), String(x.body || '').trim()]); return { ...face, of: '#' + x.hashtag, was: { text: was }, now: { text: is, same: was === is } }; }
    if (x.brought) await called([x], me).catch(() => {});
    const before = gone ? null : faceOf(v.value), today = { handle: x.handle, name: x.title || x.name, cover: x.cover, bio: x.bio }; if (before && x.title) before.name = x.title;      // (a listing is called what it says it is called, which is one of its fields)
    await spaces.now(); const then = gone ? [] : await standing(id, at.at), stands = await standing(id, null), places = [...new Set([...then, ...stands].map(r => N(r.entity_in)))], same = { known: new Map(), tells: await facts.ties(q), opens: await opener(me), closed: personal ? new Set() : await spaces.untold(id, places, me.id), mine };
    const a = await lines(me, x, then, same), b = await lines(me, x, stands, same), d = beside(a, b), says = rows => rows.map(r => ({ text: r.text, pic: r.pic, to: r.to, far: r.far }));
    return { ...face, of: '@' + x.handle, was: before, now: today, changed: d.changed.map(r => ({ field: r.field, was: says(r.was), now: says(r.now) })), same: d.same.map(r => ({ field: r.field, was: says(r.was) })), stood: d.stood.map(r => ({ ...r.place, over: r.over || undefined, lies: r.lies })),
      since$: d.since.map(r => (r.place ? { place: r.place.place, lies: r.place.lies } : { field: r.field, now: says(r.now) })), more: then.length >= MOST.rows || stands.length >= MOST.rows || undefined };
  }

  /* The same for an AI model that answers this member: field by field, in few words. `only`: these fields alone, and all of what they said */
  async function told(me, { of, on, only }) {
    const r = await see(me, of, on); if (!r.ok || r.missing || r.closed || r.moved) return r.moved ? told(me, { of: r.moved, on, only }) : { none: r.closed ? Sx('SayOnlyWhoeverMayChangeSeesItAsItWas98yj', "Only whoever may change {} sees it as it was", r.of) : Sx('SayThereIsNo0o05', "There is no {}", String(of || '').slice(0, 80)) };
    const low = s => String(s).toLowerCase(), want = String(only || '').split(',').map(s => low(s).replace(/^[@\s]+|\s+$/g, '')).filter(Boolean), takes = f => !want.length || want.some(w => low(f.name).includes(w) || low(f.handle) === w), cut = s => { const t = String(s || '').replace(/\s+/g, ' ').trim(), most = want.length ? MOST.whole : MOST.told; return t.length > most ? t.slice(0, most) + '…' : t; };
    const say = rows => rows.map(x => (x.to ? x.to.name + ' (@' + x.to.handle + ')' : cut(x.text))).join(' | '), when = { of: r.of, on: r.day + (r.time ? ' ' + r.time : ''), time_zone: r.zone, on_mench_since: r.since, ...(r.early ? { note: Sx('SayItCameToMenchLaterThanThatThisIsWhatItSaidOn7jlo', "It came to {Mench} later than that. This is what it said on its first day here") } : {}), ...(r.gone ? { gone: true } : {}) };
    if (r.kind === 'intent') return { ...when, said: cut(r.was.text), ...(r.now.same ? { the_same_today: true } : { says_today: cut(r.now.text) }) };
    return { ...when, name: r.was ? r.was.name : '', ...(r.was && r.was.bio && !want.length ? { description: cut(r.was.bio) } : {}), different_today: r.changed.filter(x => takes(x.field)).map(x => ({ field: x.field.name, then: say(x.was), today: say(x.now) || Sx('SayNothing4bon', "nothing") })), the_same_today: Object.fromEntries(r.same.filter(x => takes(x.field)).map(x => [x.field.name, say(x.was)])),
      ...(want.length ? {} : { was_in: r.stood.filter(x => !x.over).map(x => x.name), was_in_and_is_no_more: r.stood.filter(x => x.over).map(x => x.name) }), came_since: r.since$.filter(x => (x.place ? !want.length : takes(x.field))).map(x => (x.place ? x.place.name : x.field.name + ': ' + say(x.now))) };
  }
  return { see, told, opens };
};
Object.assign(module.exports, { moment, daysOf, beside });
