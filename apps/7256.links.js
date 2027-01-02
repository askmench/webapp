// App 7256 on mench.com: Search (@Search). What is asked by the links: every one of a list of which these things are said. What Mench is, in full: https://mench.com/about
'use strict';
/* A search by words finds what is called so. This finds what stands somewhere and says something: the countries where Spanish is official, by how many people live there; the airlines that began before 1950; the guests who stay this week and come
   from where Spanish is spoken; the homes with an airport within 10 km. Nothing is guessed: each that is found says so by a link of its own.

   A question is a list, and what has to be said of each in it, a line for each:

     Official Languages = Spanish        a fact that names an entity (apps/5736774.facts.js), or is a text that begins so
     Population > 10000000               a fact that is a number, or a day: more, or fewer (<)
     Capital ?                           it says one at all
     in = British Columbia               it lies there, or in something that does
     also = Airlines                     it stands in that list too
     near 10 = Airports                  something of that list, or that very place, is within so many kilometers of it (@Nearby, whose place says how many meters)
     Chief Executive / Born In = Canada  what is said of the one it names
     - Member Of = NATO                  a line that begins with a minus: of which that is not said

   The lists are those of what everybody knows (@Encyclopedia) and the apps of Marketplace, and the facts those anybody may read (@Facts), so the answer is for everybody. Two more are a member's own: their homes, and the guests who stay there in
   some days. Those come from their connections as their pages do (`portfolio`), and nobody is told of one they could not open there. What is asked of a guest is asked of the town and the country they are
   from, in which they are laid as they come in.

     readLine(text)   one line: { not, path: [the facts, one after the other], is: '=', '>', '<' or '?', value, km }. Pure
     ask(me, { list, where, from, to, order, show })   { list, n, rows: [{ handle, name, cover, says: [[what, { text, to }]] }], columns } */
const mench = require('../interactions'), entities = require('../entities'), facts = require('./5736774.facts');
const { idsOf } = require('../born'), { made } = require('../memory'), { INCLUDE, LOCATE_ENTITY } = require('../ids');
const Sx = require('../say');
const N = Number, CARD = `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`, PLAIN = 'l.intent_in IS NULL AND l.intent_out IS NULL', NUMBER = String.raw`substring(replace(l.value, ',', '') FROM '^\s*(-?[0-9]{1,15}(?:\.[0-9]+)?)')::numeric`;
const MOST = require('../numbers')({ rows: 'FoundByTheirLinks', lines: 'LinesOfAQuestion', stays: 'StaysAQuestionGoesThrough' });
const GUESTS = 'guests', HOMES = 'homes', OWN = ['bedrooms', 'bathrooms', 'sleeps'];      // (what a line may ask of a home that is no fact: what its page says)
const plainOf = v => String(v ?? '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), tidy = (v, most = 160) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const dayOf = v => { const [d] = /^\d{4}-\d{2}-\d{2}/.exec(String(v ?? '').trim()) || ['']; return d && !isNaN(Date.parse(d)) ? d : ''; }, shift = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);

/** One line of a question. Pure @param {string} text */
function readLine(text) {
  const m = /^\s*(-\s+|-)?([^=<>?]+?)\s*(?:([=<>])\s*(\S.*?)|\?)\s*$/.exec(String(text || '').replace(/\s+/g, ' ')); if (!m) return null;
  const far = /^(\S+) ([\d.]+)(?: ?km)?$/i.exec(m[2]), near = far && far[1].toLowerCase() === 'near', path = near ? ['near'] : m[2].split(/\s*\/\s*/).map(x => x.trim()).filter(Boolean); if (!path.length) return null;
  return { not: !!m[1], path, is: m[3] || '?', value: (m[4] || '').replace(/^@/, '').trim(), ...(near ? { km: N(far[2]) } : {}) };
}

/* q, slow          asks the database; the same by connections of its own, where a question may take some seconds (slowPool, server.js)
   portfolio        what the connections of a member brought in: reservations(me, …), listings(me)
   apps()           the number of the list of apps
   Say              what is said to whoever asks
   today()          the day it is */
module.exports = ({ q, slow: slowly = (sql, args) => q(sql, args), portfolio, apps = () => 0, Say, today = async () => new Date().toISOString().slice(0, 10) }) => {
  const say = text => { throw new Say(text); };
  const slow = (sql, args) => slowly(sql, args).catch(e => { if (e && e.code === '57014') say(Sx('SayThatTakesTooLongToFindOutAddALineThatNarrows8inr', "That takes too long to find out. Add a line that narrows it")); throw e; });
  const lists = () => facts.lists(q, apps());
  const kindsNear = () => made('the kinds of places near homes', async () => { const at = N((await idsOf(q, ['LookedForNearHomes'])).lookedfornearhomes); return at ? (await entities.under(q, at)).map(k => ({ id: N(k.id), handle: k.handle, name: k.name, cover: k.cover, ids: [N(k.id)] })) : []; });      // (apps/11256405.js)
  const nearby = async () => N((await idsOf(q, ['Nearby'])).nearby) || 0;
  // the facts, by their name from either end: a number below nothing is one that is read from the other (whose capital it is)
  const fieldOf = async name => { const k = plainOf(name), all = await facts.fields(q), f = all.find(x => plainOf(x.handle) === k) || all.find(x => plainOf(x.name) === k); if (f) return { ...f, back: false }; const o = all.find(x => x.other && plainOf(x.other) === k); return o ? { ...o, name: o.other, back: true } : null; };
  // the entities a name may be of: by their handle, their name, or what they are called beside it
  const named = async name => { const low = tidy(name).toLowerCase(), key = plainOf(name); if (!low) return []; const [a, b] = await Promise.all([mench.entities(q, { if: '(lower(u.handle) = :key OR lower(coalesce(u.name, \'\')) = :low)', given: { key, low } }, CARD, '', 200), facts.called(q, [low])]), ids = b.map(x => x.id).filter(id => !a.some(u => N(u.id) === id)), c = ids.length ? await mench.entities(q, { id: ids }, CARD) : [];
    return [...a, ...c].map(u => ({ ...u, id: N(u.id) })); };
  /* Which of them is meant: the one that has the most to do with what is asked of it, such as the language and not the people where a fact names languages. `how`: as SQL, how many links of that kind it has (e: its number) */
  async function meant(name, how, none) {
    const all = await named(name); if (!all.length) say(none); const n = new Map((await q(`SELECT e.id, (SELECT count(*) FROM (SELECT 1 FROM mench.active_links l WHERE ${how} AND ${PLAIN} LIMIT 2000) y) AS n FROM unnest($1::bigint[]) AS e(id)`, [all.map(u => u.id)])).map(r => [N(r.id), N(r.n)]));
    const best = all.sort((x, y) => n.get(y.id) - n.get(x.id) || x.id - y.id)[0]; if (!n.get(best.id)) say(none); return best;
  }

  /* What a question comes to, as SQL. Each line becomes a test of the entity `e` stands for; the places it may lie in are gathered once, before the question */
  function builder() {
    const args = [], withs = [], put = v => { args.push(v); return '$' + args.length; };
    const inside = id => { const name = 'inside' + withs.length; withs.push(`${name}(id) AS (SELECT ${put(id)}::bigint UNION SELECT l.entity_out FROM ${name} JOIN mench.active_links l ON l.entity_in = ${name}.id AND l.entity_type = ${LOCATE_ENTITY} AND l.entity_out IS NOT NULL AND ${PLAIN})`); return name; };
    return { args, put, inside, head: () => (withs.length ? 'WITH RECURSIVE ' + withs.join(', ') + ' ' : '') };
  }
  /* One line as a test of `e`, with what it says in words: { sql, name, show: the fact a row shows for it } */
  async function test(line, b, e) {
    const { path: [first, ...rest], is, value } = line, word = plainOf(first), here = x => `EXISTS (SELECT 1 FROM mench.active_links l WHERE ${x} AND ${PLAIN})`;
    if (word === 'in') { const at = await meant(value, `l.entity_in = e.id AND l.entity_type = ${LOCATE_ENTITY}`, Sx('SayNothingIsKnownToLieIn9xfe', "Nothing is known to lie in {}", value)), all = b.inside(at.id); return { sql: `${e} IN (SELECT id FROM ${all} WHERE id <> ${b.put(at.id)})`, to: at }; }
    if (word === 'also') { const of = (await lists()).find(l => [l.handle, l.name].some(x => plainOf(x) === plainOf(value))); if (!of) say(Sx('SayThereIsNoListThereAre0fc7', "There is no list {}. There are: {}", value, (await lists()).map(l => l.name).join(', '))); return { sql: here(`l.entity_in = ANY(${b.put(of.ids)}::bigint[]) AND l.entity_out = ${e} AND l.entity_type = ${INCLUDE}`), to: of }; }
    if (word === 'near') {
      const near = await nearby(), of = [...(await lists()), ...(await kindsNear())].find(l => [l.handle, l.name].some(x => plainOf(x) === plainOf(value))), at = of || await meant(value, `l.entity_in = e.id AND l.value = '@${near}'`, Sx('SayNothingIsKnownToBeNear3h5z', "Nothing is known to be near {}", value)), far = Math.round((line.km || 1) * 1000);
      return { sql: here(`l.entity_out = ${e} AND l.entity_type = ${INCLUDE} AND l.value = '@${near}' AND l.num > 0 AND l.num <= ${b.put(far)} AND ${of ? `EXISTS (SELECT 1 FROM mench.active_links m WHERE m.entity_in = ANY(${b.put(of.ids)}::bigint[]) AND m.entity_out = l.entity_in AND m.entity_type = ${INCLUDE})` : `l.entity_in = ${b.put(at.id)}`}`), near: { field: near, list: of ? of.ids : null, id: of ? 0 : at.id, far }, to: at };
    }
    const f = await fieldOf(first); if (!f) say(Sx('SayNoFactIsCalled1pzt', "No fact is called {}", first)); const tag = '@' + f.id, TIE = f.back ? `l.entity_in = ${e} AND l.value = '${tag}' AND l.entity_type = ${INCLUDE} AND l.entity_out IS NOT NULL` : `l.entity_out = ${e} AND l.value = '${tag}' AND l.entity_type = ${INCLUDE}`, other = f.back ? 'l.entity_out' : 'l.entity_in', SAID = `l.entity_out = ${e} AND l.entity_in = ${f.id} AND l.entity_type = ${INCLUDE}`;
    if (rest.length) { const then = await test({ ...line, path: rest, not: false }, b, 'x.id'); return { sql: `EXISTS (SELECT 1 FROM (SELECT ${other} AS id FROM mench.active_links l WHERE ${TIE} AND ${PLAIN}) x WHERE ${then.sql})`, show: f }; }
    if (is === '?') return { sql: f.back ? here(TIE) : `(${here(TIE)} OR ${here(SAID + " AND coalesce(l.value, '') <> ''")})`, show: f };
    if (is !== '=') { const v = N(String(value).replace(/,/g, '').replace(/^(\d{4})-\d{2}-\d{2}$/, '$1')); if (!isFinite(v)) say(Sx('SayIsNoNumber9m6z', "{} is no number", value)); return { sql: here(`${SAID} AND ${NUMBER} ${is} ${b.put(v)}`), show: f }; }
    // a text is one that begins so; an entity is the one of that name that this fact names the most
    const ties = (await mench.links(q, { value: tag, entity_out: mench.SOME, if: facts.NAMES }, '1', '', 1)).length > 0, none = Sx('SayNothingSaysAsIts65m7', "Nothing says {} as its {}", value, f.name); if (!ties) return { sql: here(`${SAID} AND lower(l.value) LIKE ${b.put(value.toLowerCase().replace(/[\\%_]/g, '\\$&') + '%')}`), show: f };
    const at = await meant(value, f.back ? `l.entity_out = e.id AND l.value = '${tag}'` : `l.entity_in = e.id AND l.value = '${tag}'`, none); return { sql: here(`${TIE} AND ${other} = ${b.put(at.id)}`), show: f, to: at };
  }

  /* What these say of some facts: Map(entity → Map(fact → [{ text } or { to }])), each at most three times */
  async function saying(ids, shows) {
    const out = new Map(ids.map(id => [id, new Map()])), ties = shows.filter(f => !f.back), back = shows.filter(f => f.back); if (!ids.length || !shows.length) return out;
    const add = (id, f, x) => { const at = out.get(id); if (!at) return; const l = at.get(f.key) || at.set(f.key, []).get(f.key); if (l.length < 3) l.push(x); };
    const key = (id, b) => shows.find(f => f.id === id && !!f.back === b);
    const [said, tied, other] = await Promise.all([ties.length ? mench.links(q, { entity_type: INCLUDE, alone: true, entity_out: ids, entity_in: ties.map(f => f.id), value: mench.SOME }, 'l.entity_out AS of, l.entity_in AS field, l.value', 'l.id') : [],
      ties.length ? mench.links(q, { entity_type: INCLUDE, alone: true, with: { u: 'entity_in' }, entity_out: ids, value: ties.map(f => '@' + f.id) }, `l.entity_out AS of, l.value, ${CARD}`, 'l.id') : [],
      back.length ? mench.links(q, { entity_type: INCLUDE, alone: true, with: { u: 'entity_out' }, entity_in: ids, value: back.map(f => '@' + f.id), if: facts.NAMES }, `l.entity_in AS of, l.value, ${CARD}`, 'l.num', ids.length * back.length * 20) : []]);
    for (const l of said) add(N(l.of), key(N(l.field), false), { text: String(l.value) + (key(N(l.field), false).holds.includes(' ') ? ' ' + key(N(l.field), false).holds.slice(key(N(l.field), false).holds.indexOf(' ') + 1) : '') }); for (const [rows, b] of [[tied, false], [other, true]]) for (const l of rows) add(N(l.of), key(N(l.value.slice(1)), b), { to: { handle: l.handle, name: l.name, cover: l.cover } });
    return out;
  }
  const keyed = shows => { const out = []; for (const f of shows) if (f && !out.some(x => x.id === f.id && !!x.back === !!f.back)) out.push({ ...f, key: (f.back ? 'b' : 'f') + f.id }); return out; };
  // the nearest of these around some homes: Map(home → [{ to, far: in meters }])
  async function around(ids, near) {
    const rows = ids.length ? await q(`SELECT l.entity_out AS of, l.num AS far, ${CARD} FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_in WHERE l.entity_out = ANY($1::bigint[]) AND l.entity_type = ${INCLUDE} AND l.value = '@${near.field}' AND l.num > 0 AND l.num <= $2 AND ${near.list ? `EXISTS (SELECT 1 FROM mench.active_links m WHERE m.entity_in = ANY('{${near.list.map(N).join(',')}}'::bigint[]) AND m.entity_out = l.entity_in AND m.entity_type = ${INCLUDE})` : `l.entity_in = ${N(near.id)}`} ORDER BY l.num`, [ids, near.far]) : [], out = new Map();
    for (const r of rows) { const l = out.get(N(r.of)) || out.set(N(r.of), []).get(N(r.of)); if (l.length < 2) l.push({ to: { handle: r.handle, name: r.name, cover: r.cover }, far: N(r.far) }); } return out;
  }

  /* ---------- a list of what everybody knows ---------- */
  async function world(list, lines, { order, show }) {
    const b = builder(), at = b.put(list.ids), tests = []; for (const l of lines) tests.push({ line: l, ...(await test(l, b, 'u.id')) });
    const by = order ? await fieldOf(String(order).replace(/^-/, '')) : null; if (order && !by) say(Sx('SayNoFactIsCalled1pzt', "No fact is called {}", order)); const shown = []; for (const s of show) { const f = await fieldOf(s); if (!f) say(Sx('SayNoFactIsCalled1pzt', "No fact is called {}", s)); shown.push(f); }
    const where = tests.map(t => ' AND ' + (t.line.not ? 'NOT ' : '') + t.sql).join(''), from = `FROM (SELECT DISTINCT l.entity_out AS id, min(l.num) AS num FROM mench.active_links l WHERE l.entity_in = ANY(${at}::bigint[]) AND l.entity_type = ${INCLUDE} AND l.entity_out IS NOT NULL AND ${PLAIN} AND NOT (coalesce(l.value, '') ~ '^@[0-9]+$') GROUP BY 1) m JOIN mench.active_entities u ON u.id = m.id WHERE true${where}`;
    const sort = by ? `(SELECT max(${NUMBER}) FROM mench.active_links l WHERE l.entity_out = u.id AND l.entity_in = ${by.id} AND l.entity_type = ${INCLUDE} AND ${PLAIN}) ${String(order).startsWith('-') ? 'ASC' : 'DESC'} NULLS LAST, m.num NULLS LAST` : 'm.num NULLS LAST';
    const rows = await slow(`${b.head()}SELECT ${CARD}, count(*) OVER () AS n ${from} ORDER BY ${sort}, u.id LIMIT ${MOST.rows}`, b.args);
    const shows = keyed([...tests.filter(t => t.show && !t.line.not).map(t => t.show), by, ...shown]), ids = rows.map(r => N(r.id)), says = await saying(ids, shows);
    return { list: { handle: list.handle, name: list.name }, n: rows.length ? N(rows[0].n) : 0, columns: shows.map(f => f.name), rows: rows.map(r => ({ handle: r.handle, name: r.name, cover: r.cover, says: shows.map(f => says.get(N(r.id)).get(f.key) || []) })) };
  }

  /* ---------- a member's homes, and the guests who stay there ---------- */
  // Which of these hold for which of these entities: one set of numbers for each line
  async function holding(lines, ids) {
    const b = builder(), all = b.put(ids), tests = []; for (const l of lines) tests.push({ line: l, ...(await test(l, b, 'x.id')) }); if (!tests.length || !ids.length) return { tests, sets: tests.map(() => new Set()) };
    const rows = await slow(`${b.head()}SELECT x.id, ${tests.map((t, i) => t.sql + ' AS t' + i).join(', ')} FROM unnest(${all}::bigint[]) AS x(id)`, b.args); return { tests, sets: tests.map((t, i) => new Set(rows.filter(r => r['t' + i]).map(r => N(r.id)))) };
  }
  const compare = (line, v) => (line.is === '?' ? v !== undefined && v !== null && v !== '' : line.is === '=' ? (typeof v === 'number' ? v === N(line.value) : plainOf(v).includes(plainOf(line.value))) : v !== undefined && v !== null && v !== '' && (line.is === '>' ? N(v) > N(line.value) : N(v) < N(line.value)));
  // what a page of the connections says, waited for where it is being read for the first time
  async function read(get) { for (let i = 0; ; i++) { const got = await get(); if (!got || !got.loading) return got || {}; if (i > 11) say(Sx('SayWhatYourConnectionsHoldIsStillBeingReadAskAg8l3n', "What your {connections} hold is still being read. Ask again in a minute")); await new Promise(r => { setTimeout(r, 1500); }); } }
  async function homes(me, lines, { show }) {
    const all = ((await read(() => portfolio.listings(me))).listings || []).filter(l => l.active !== false && !l.gone && !l.waits), ids = new Map((all.length ? await mench.entities(q, { named: all.map(l => l.h.toLowerCase()) }, 'id, handle') : []).map(u => [u.handle.toLowerCase(), N(u.id)])), rows = all.map(l => ({ l, id: ids.get(l.h.toLowerCase()) || 0, own: { bedrooms: l.beds, bathrooms: l.baths, sleeps: l.guests } }));
    const mine = lines.filter(l => OWN.includes(plainOf(l.path[0]))), rest = lines.filter(l => !mine.includes(l)), { tests, sets } = await holding(rest, rows.map(r => r.id).filter(Boolean)), shown = []; for (const s of show) { const f = await fieldOf(s); if (f) shown.push(f); }
    const fits = rows.filter(r => mine.every(l => compare(l, r.own[plainOf(l.path[0])]) !== l.not) && tests.every((t, i) => sets[i].has(r.id) !== t.line.not)), some = fits.slice(0, MOST.rows), shows = keyed([...tests.filter(t => t.show && !t.line.not).map(t => t.show), ...shown]), says = await saying(some.map(r => r.id), shows), nears = []; for (const t of tests.filter(x => x.near && !x.line.not)) nears.push({ name: t.to.name, of: await around(some.map(r => r.id), t.near) });
    return { list: { handle: HOMES, name: Sx('SayYourHomes', "Your homes") }, n: fits.length, columns: [Sx('SayWhere', "Where"), ...mine.map(l => l.path[0]), ...nears.map(x => x.name), ...shows.map(f => f.name)],
      rows: some.map(r => ({ handle: r.l.h, name: r.l.t, cover: '', home: true, says: [[{ text: r.l.where || '' }], ...mine.map(l => [{ text: String(r.own[plainOf(l.path[0])] ?? '') }]), ...nears.map(x => x.of.get(r.id) || []), ...shows.map(f => (says.get(r.id) || new Map()).get(f.key) || [])] })) };
  }
  async function guests(me, lines, { from, to }) {
    const now = await today(), a = dayOf(from) || now, z = dayOf(to) || shift(a, 7), all = []; if (z < a) say(Sx('SayTheLastDayComesBeforeTheFirst', "The last day comes before the first"));
    for (let skip = 0, more = true; more && all.length < MOST.stays;) { const got = await read(() => portfolio.reservations(me, { view: 'list', sort: 'in', status: 'booked', stay: a + '..' + z, ...(skip ? { skip } : {}) })), rows = got.rows || []; all.push(...rows); more = !!got.more && rows.length > 0; skip += rows.length; }
    // where each of them lies, and all that lies in: a guest is laid in the town or the country they gave as they come in (apps/3900164.places.js)
    const handles = [...new Set(all.map(b => String(b.gh || '').toLowerCase()).filter(Boolean))], whom = new Map((handles.length ? await mench.entities(q, { named: handles }, 'id, handle') : []).map(u => [u.handle.toLowerCase(), N(u.id)])), lies = new Map((whom.size ? await slow(`WITH RECURSIVE up(who, id, far) AS (SELECT x, x, 0 FROM unnest($1::bigint[]) AS x UNION SELECT up.who, l.entity_in, up.far + 1 FROM up JOIN mench.active_links l ON l.entity_out = up.id AND l.entity_type = ${LOCATE_ENTITY} AND l.entity_in IS NOT NULL AND ${PLAIN} WHERE up.far < 8)
      SELECT who, array_agg(id ORDER BY far) AS ids FROM up GROUP BY 1`, [[...whom.values()]]) : []).map(r => [N(r.who), r.ids.map(N)]));
    const rows = all.map(b => ({ b, ids: lies.get(whom.get(String(b.gh || '').toLowerCase())) || [], own: { nights: b.nights, channel: b.ch, home: b.listing && [b.listing.t, b.listing.parent && (b.listing.parent.t || b.listing.parent)].filter(Boolean).join(' ') } })), isOwn = l => Object.hasOwn(rows.length ? rows[0].own : { nights: 1, channel: 1, home: 1 }, plainOf(l.path[0]));
    const mine = lines.filter(isOwn), rest = lines.filter(l => !isOwn(l)).map(l => (plainOf(l.path[0]) === 'speaks' ? { ...l, path: ['OfficialLanguages'] } : plainOf(l.path[0]) === 'from' ? { ...l, path: ['in'] } : l)), { tests, sets } = await holding(rest, [...new Set(rows.flatMap(r => r.ids))]);
    const fits = rows.filter(r => mine.every(l => compare(l, r.own[plainOf(l.path[0])]) !== l.not) && tests.every((t, i) => r.ids.length > 1 && r.ids.some(id => sets[i].has(id)) !== t.line.not)), some = fits.slice(0, MOST.rows), shows = keyed(tests.filter(t => t.show && !t.line.not).map(t => t.show)), says = await saying([...new Set(some.flatMap(r => r.ids))], shows), said = (r, f) => r.ids.map(id => says.get(id).get(f.key)).find(Boolean) || [];
    return { list: { handle: GUESTS, name: Sx('SayGuestsWhoStayFromTo0rjj', "{Guests} who stay from {} to {}", a, z) }, from: a, to: z, n: fits.length, unknown: rows.filter(r => r.ids.length < 2).length || undefined, of: rows.length, columns: [Sx('SayArrives', "Arrives"), Sx('SayLeaves', "Leaves"), Sx('SayHome', "Home"), Sx('SayFrom', "From"), ...shows.map(f => f.name)],
      rows: some.map(r => ({ handle: r.b.h, name: r.b.guest || r.b.code || '', cover: '', stay: true, says: [[{ text: r.b.in }], [{ text: r.b.out }], [{ text: r.own.home || '' }], [{ text: tidy(r.b.from) }], ...shows.map(f => said(r, f))] })) };
  }

  /** @param {any} me @param {{ list?: any, where?: any, from?: any, to?: any, order?: any, show?: any }} asked */
  async function ask(me, asked) {
    const want = plainOf(asked.list), texts = (Array.isArray(asked.where) ? asked.where : String(asked.where || '').split(/\n|;/)).map(x => tidy(x)).filter(Boolean); if (texts.length > MOST.lines) say(Sx('SayLinesAtTheMost58wx', "{} lines at the most", MOST.lines)); const lines = texts.map(t => readLine(t) || say(Sx('SayThisLineWasNotUnderstood2715', "This line was not understood: {}", t)));
    const show = (Array.isArray(asked.show) ? asked.show : String(asked.show || '').split(',')).map(x => tidy(x)).filter(Boolean).slice(0, 6), how = { from: asked.from, to: asked.to, order: tidy(asked.order), show };
    if (want === GUESTS || want === HOMES) { if (!me || me.viaKey) say(Sx('SaySignInFirst', "Sign in first")); return want === GUESTS ? guests(me, lines, how) : homes(me, lines, how); }
    const list = (await lists()).find(l => plainOf(l.handle) === want || plainOf(l.name) === want); if (!list) say(Sx('SayThereIsNoListThereAre0fc7', "There is no list {}. There are: {}", tidy(asked.list), [HOMES, GUESTS, ...(await lists()).map(l => l.name)].join(', '))); return world(list, lines, how);
  }
  /** What a page offers to ask of: the lists, and the facts by both their names @param {any} me */
  const offers = async me => ({ lists: [...(me && !me.viaKey ? [{ handle: GUESTS, name: Sx('SayGuestsWhoStay', "{Guests} who stay") }, { handle: HOMES, name: Sx('SayYourHomes', "Your homes") }] : []), ...(await lists()).map(l => ({ handle: l.handle, name: l.name }))], facts: (await facts.fields(q)).flatMap(f => [{ name: f.name }, ...(f.other ? [{ name: f.other }] : [])]) });
  return { ask, offers };
};
Object.assign(module.exports, { readLine });
