// App 3900252 on mench.com: Reviews (@Reviews, born @Channels). Whose cleaning a review is of.  What Mench is, in full: https://mench.com/about
'use strict';
/* A guest finds a home as it was cleaned last. So what they say of it afterwards goes to whoever did that cleaning too, and two links say whose it is, each a list that the cleaning stands on (listed.js):

     @CleanedBy                 for a member: they did this cleaning
     @CleanedBeforeTheStay      for a reservation: this cleaning was the last before that guest came in

   link     writes both, for the cleanings one member gave: once an hour, for everyone who gives any (the loop #BringEachReviewToWhoeverCleaned). Nobody is asked anything, and no AI model either.
            a cleaning        a task that names a home and a reservation, in a space that cleans: a Cleaning Task Group of the homes of whoever wrote it. So a repair or a refund that names a reservation is none, and neither is what else
                              follows a stay (7691979.checkout.js, kindsOf), such as an inspection or a cleaning while the guest stays on
            done              its status is Finished. One that is opened again takes both links back until it is done anew
            who did it        whoever has it, and of several those who worked on it: set its status, checked a line of its checklist or have time on it. Where several have it and none of them did, nobody is said to: it is not known who it was until
                              it is given to them alone
            the next guest    of the reservations at that home that go ahead, the first to come in on the day of the cleaning or after it, once their hour of check-in is there. Until then it may still be another
   of       for whoever reads the reviews of these homes: who cleaned before each stay, how many cleanings each of them did, and how those were found by whoever looked at one afterwards
            found             what answers a cleaning (Reply) and was sent with an answer that gives stars: a line of that answer, @StarsAnAnswerGives with its number out of 5. Review The Cleaner does so for whoever
                              inspects, and no form is named here: which answers give stars is Mench's to say. Only what the reader may open counts, so nobody learns here of a review they could not read
   mine     for everybody else: the reviews of the stays they cleaned for, and nothing more of them than what is said of the home. Not whose review it is, nor what a guest told the host in private */
const mench = require('../interactions'), { INCLUDE, MENTION, NEXT, REPLY, LISTED_INTENT: LISTED } = require('../ids'), { onList } = require('../listed'), given = require('../given'), together = require('../together'), entities = require('../entities'), spaces = require('../spaces');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { TITLE_PLAIN, titled } = require('../publish');
const { made } = require('../memory'), time = require('./3898243'), C = require('./7691979.checkout'), { groupHandle } = require('./7691979'), RT = require('./3900252.ratings');
const N = Number, dayIn = v => (/^\s*(\d{4}-\d{2}-\d{2})/.exec(String(v || '')) || [])[1] || '', PAGE = require('../numbers')({ rows: 'ReviewsOnAPage' });
const NONE = mench.NONE, SOME = mench.SOME, STATES = ['Pending', 'Working', 'Finished', 'Cancelled'];

/** the stay that follows a cleaning: `stays` are those at its home, the first to come in first; `own`, the ones it was the cleaning of, which leave */
const nextStay = (stays, { day, own }) => stays.find(s => s.taken && s.in && s.in >= day && !own.includes(s.id)) || null;
/** who did a cleaning: of those who have it, whoever worked on it, or the only one who has it; nobody where that is not known @param {number[]} has @param {Set<number>} worked */
const didIt = (has, worked) => { const did = has.filter(id => worked.has(id)); return did.length ? did : has.length === 1 ? has : []; };
/** what a guest wrote for everybody to read: their words up to where the part begins that they wrote to the host alone. `starts`: the beginnings that part was ever given */
const openly = (words, starts) => { const all = String(words || '').split('\n'), at = all.findIndex(l => starts.some(s => s && l.startsWith(s))); return (at < 0 ? all : all.slice(0, at)).join('\n').trim(); };

module.exports = ({ q, pool, portfolio, members, born, engine, called = async () => new Map(), opens = () => 'FALSE', now = Date.now, log = () => {} }) => {      // (called: what those of some entities that a connection brought in are called to a member; opens(me): in SQL, whether the member may open the intent `p`)
  const ids = async () => { const k = await born.idsOf(q, ['CleanedBy', 'CleanedBeforeTheStay', 'StarsAnAnswerGives', 'Channels', 'todo', 'StartAfter', 'DueDate', 'TimeTracked', 'Listings', 'PMSConnections', ...STATES]), id = h => N(k[h.toLowerCase()]) || 0;
    return { by: id('CleanedBy'), before: id('CleanedBeforeTheStay'), stars: id('StarsAnAnswerGives'), app: id('Channels'), todo: id('todo'), start: id('StartAfter'), due: id('DueDate'), time: id('TimeTracked'), homes: id('Listings'), conns: id('PMSConnections'), done: id('Finished'), states: STATES.map(id).filter(Boolean) }; };
  const grouped = (rows, key) => { const m = new Map(); for (const r of rows) { const k = N(r[key]); m.set(k, [...(m.get(k) || []), r]); } return m; };

  /** What the two links are to say of the cleanings one member gave: [{ id, by: [members], stay }], stay 0 where nobody came in since; and what they say. null while the reservations are still being read */
  async function wanted(me, k) {
    const at = { with: { p: 'intent_in' }, entity_type: LISTED, 'p.entity_creator': me.id, 'p.body': SOME };
    const done = (await mench.links(q, { ...at, entity_out: k.done, if: 'l.intent_out = l.intent_in' }, 'DISTINCT l.intent_in AS id')).map(r => N(r.id)), held = await mench.links(q, { ...at, entity_out: [k.by, k.before] }, 'l.id, l.intent_in, l.entity_in, l.entity_out', 'l.id');
    if (!done.length) return { all: [], done: new Set(), held, known: new Set() };
    const book = await portfolio.stays(me); if (!book) return null;
    const teams = new Set((await mench.entities(q, { named: book.teams.map(groupHandle).filter(Boolean) }, 'id')).map(u => N(u.id))), byHome = new Map(), known = new Map(book.stays.map(s => [s.id, s]));
    for (const s of book.stays) { const l = byHome.get(s.home); if (l) l.push(s); else byHome.set(s.home, [s]); }
    const others = new Set((await C.kindsOf(q)).map(x => x.id)), sorted = new Map(), staysAt = home => { if (!sorted.has(home)) sorted.set(home, (byHome.get(home) || []).sort((a, b) => (a.in < b.in ? -1 : a.in > b.in ? 1 : a.id - b.id))); return sorted.get(home); };      // (the few homes that were cleaned, of all there are)
    const says = grouped(await mench.links(q, { intent_in: done, entity_in: SOME, entity_out: NONE, intent_out: NONE }, 'l.id, l.intent_in, l.entity_type AS type, l.entity_in, l.value', 'l.id'), 'intent_in');
    const all = done.flatMap(id => { const of = says.get(id) || [], names = of.filter(l => N(l.type) === MENTION && !l.value).map(l => N(l.entity_in)), has = e => of.some(l => N(l.entity_in) === e), own = names.filter(x => known.has(x)), said = f => dayIn((of.find(l => N(l.entity_in) === f) || {}).value);
      const place = names.map(x => [x, book.home(x)]).find(x => x[1]) || [0, (known.get(own[0]) || {}).home]; if (!has(k.todo) || !own.length || !place[1] || of.some(l => others.has(N(l.entity_in))) || !of.some(l => teams.has(N(l.entity_in)))) return [];
      const day = said(k.start) || said(k.due) || known.get(own[0]).out, next = nextStay(staysAt(place[1]), { day, own }), zone = book.zone(place[0]);
      return [{ id, given: of.filter(given.works).map(l => N(l.entity_in)), stay: next && C.begun(next, C.here(zone || undefined, now()).at) ? next.id : 0 }]; });
    // whoever has one, and what each of them did on it
    const tasks = all.map(x => x.id), folk = new Set(tasks.length ? (await mench.links(q, { entity_type: INCLUDE, entity_in: await members(), entity_out: [...new Set(all.flatMap(x => x.given))], alone: true }, 'DISTINCT l.entity_out')).map(r => N(r.entity_out)) : []);
    const worked = grouped(!tasks.length ? [] : [...await mench.links(q, { entity_type: LISTED, intent_out: tasks, entity_out: k.states, entity_in: SOME }, 'l.intent_out AS task, l.entity_in AS who'), ...await time.of(q, k.time, { task: tasks })], 'task');
    return { all: all.map(x => ({ id: x.id, stay: x.stay, by: didIt([...new Set(x.given)].filter(id => folk.has(id)), new Set((worked.get(x.id) || []).map(r => N(r.who)))) })), done: new Set(done), held, known: new Set(known.keys()) };
  }

  /** The two links brought in step with what was done, for the cleanings one member gave: { cleaned: how many are new, tied: how many have a guest now, back: how many are taken back } or null while there is something still to be read */
  async function link(site, me) {
    const k = await ids(); if (!k.by || !k.before || !k.done || !k.todo) return null;
    const w = await wanted(me, k); if (!w) return null;
    const add = [], back = [], had = (list, id) => w.held.filter(l => N(l.entity_out) === list && N(l.intent_in) === id), cleaned = new Set(), tied = new Set();
    for (const x of w.all) for (const [list, want, news] of [[k.by, x.by, cleaned], [k.before, x.stay ? [x.stay] : [], tied]]) {
      const its = had(list, x.id); for (const e of want) if (!its.some(l => N(l.entity_in) === e)) { add.push({ type: LISTED, entity_in: e, entity_out: list, intent_in: x.id }); news.add(x.id); }
      // (a stay that is not among those there are, because its connection is read no more, says nothing about whose it was)
      for (const l of its) if (!want.includes(N(l.entity_in)) && (list === k.by || w.known.has(N(l.entity_in)))) back.push(N(l.id));
    }
    for (const l of w.held) if (!w.done.has(N(l.intent_in))) back.push(N(l.id));      // opened again, or called off
    if (add.length || back.length) await together(pool, async run => { const by = k.app || me.id; if (add.length) await mench.writeAll(run, site.id, by, add); if (back.length) await mench.takeBack(run, site.id, by, back); });
    return { cleaned: cleaned.size, tied: tied.size, back: back.length };
  }
  /** The work of the loop: for whoever gave a cleaning that is done, or that one of the lists still says it of @param {{ id: number }} site @param {(id: number) => Promise<any>} memberAs @returns {Promise<string>} what was done, for Background View */
  async function look(site, memberAs) {
    const k = await ids(), sum = { cleaned: 0, tied: 0, back: 0 }; if (!k.by || !k.before || !k.done) return '';
    // (whoever wrote a task that is done and that names a reservation: the rest is found once their homes are read)
    const who = await q(`SELECT DISTINCT p.entity_creator AS id FROM mench.active_links s JOIN mench.active_intents p ON p.id = s.intent_in WHERE (${onList('s', '$1')} AND s.intent_out = s.intent_in AND EXISTS (SELECT 1 FROM mench.active_links r JOIN mench.active_links o ON o.entity_out = r.entity_in AND o.entity_in = $3 AND o.entity_type = ${INCLUDE} AND o.intent_in IS NULL AND o.intent_out IS NULL
      WHERE r.intent_in = p.id AND r.entity_type = ${MENTION} AND r.entity_out IS NULL AND r.intent_out IS NULL)) OR (s.entity_type = ${LISTED} AND s.entity_out = ANY($2::bigint[]))`, [k.done, [k.by, k.before], N(await born.idOf(q, 'Reservations')) || 0]);
    for (const { id } of who) { const me = await memberAs(N(id)); if (!me) continue; const r = await link(site, me); if (r) for (const x of Object.keys(sum)) sum[x] += r[x]; if (r && (r.cleaned || r.tied || r.back)) log('[reviews] the cleanings member ' + me.id + ' gave: ' + r.cleaned + ' say who did them, ' + r.tied + ' have their next guest, ' + r.back + ' links taken back'); }
    return [sum.cleaned ? (sum.cleaned === 1 ? Sx('Say1CleaningSaysWhoDidIt7iyh', "1 cleaning says who did it") : Sx('SayCleaningsSayWhoDidThem7jek', "{} cleanings say who did them", sum.cleaned)) : '', sum.tied ? (sum.tied === 1 ? Sx('Say1IsTiedToTheGuestWhoCameAfterIt7qmv', "1 is tied to the {guest} who came after it") : Sx('SayAreTiedToTheGuestWhoCameAfter96yo', "{} are tied to the {guest} who came after", sum.tied)) : '', !sum.cleaned && !sum.tied && sum.back ? Sx('SayWhatWasOpenedAgainIsTakenBack993o', "what was opened again is taken back") : ''].filter(Boolean).join(', ');
  }

  /** Who cleaned before each of these stays: Map(stay → [{ tag: the cleaning, by: [{ id, h, name, cover }] }]); and of the cleanings at these homes, whoever did any and how many: [{ id, h, name, cover, done }].
      With `me`, also how their cleanings there were found, as far as that member may open it: `found: { rating: the average of the latest stars, out of 5, of: how many that is of, total, cleanings: how many cleanings were looked at, latest: [{ tag, stars, home }] those the average is of, each with the home that was cleaned }`
      @param {{ stays: number[], listings: number[], me?: any }} x */
  async function of({ stays, listings, me = null }) {
    const k = await ids(), out = { stays: new Map(), people: [] }; if (!k.by || !k.before) return out;
    const before = stays.length ? await mench.links(q, { with: { p: 'intent_in' }, entity_type: LISTED, entity_out: k.before, entity_in: [...new Set(stays)] }, 'l.entity_in AS stay, l.intent_in AS id, p.hashtag', 'l.id') : [], at = [...new Set(before.map(r => N(r.id)))];
    const by = at.length ? await mench.links(q, { entity_type: LISTED, entity_out: k.by, intent_in: at, entity_in: SOME }, 'l.intent_in, l.entity_in', 'l.id') : [];
    const did = listings.length ? await mench.links(q, { entity_type: LISTED, entity_out: k.by, entity_in: SOME, by: 'l.entity_in', if: `EXISTS (SELECT 1 FROM mench.active_links h WHERE h.intent_in = l.intent_in AND h.entity_type = ${MENTION} AND h.entity_in = ANY(:homes::bigint[]) AND h.entity_out IS NULL AND h.intent_out IS NULL)`, given: { homes: listings } }, 'l.entity_in, count(DISTINCT l.intent_in) AS n') : [];
    const people = [...new Set([...by, ...did].map(r => N(r.entity_in)))], face = new Map((people.length ? await mench.entities(q, { id: people }, `id, handle AS h, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(({ id, ...u }) => [N(id), { id: N(id), ...u }]));
    const whose = grouped(by, 'intent_in'), n = new Map(did.map(r => [N(r.entity_in), N(r.n)]));
    for (const r of before) out.stays.set(N(r.stay), [...(out.stays.get(N(r.stay)) || []), { tag: r.hashtag, by: (whose.get(N(r.id)) || []).map(x => face.get(N(x.entity_in))).filter(Boolean) }]);
    // from the few answers that give stars, to what was sent with one of them as an answer to a cleaning of theirs at these homes: the newest first, each once for each who did that cleaning
    const bare = l => `${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`, seen = grouped(!k.stars || !me || !listings.length || !people.length ? [] : await q(`SELECT DISTINCT ON (b.entity_in, p.id) b.entity_in AS who, b.intent_in AS cleaning, p.hashtag AS tag, v.value, (SELECT h.entity_in FROM mench.active_links h WHERE h.intent_in = b.intent_in AND h.entity_type = ${MENTION} AND h.entity_in = ANY($4::bigint[]) AND ${bare('h')} ORDER BY h.id LIMIT 1) AS home
      FROM mench.active_links v JOIN mench.active_links n ON n.intent_out = v.intent_in AND n.entity_type = ${NEXT} AND n.intent_in <> n.intent_out JOIN mench.active_intents p ON p.id = n.intent_in AND p.body IS NOT NULL
        JOIN mench.active_links a ON a.intent_in = p.id AND a.entity_type = ${REPLY} AND a.entity_in IS NULL AND a.entity_out IS NULL JOIN mench.active_links b ON b.intent_in = a.intent_out AND ${onList('b', '$2')} AND b.entity_in = ANY($3::bigint[])
      WHERE v.entity_in = $1 AND v.entity_type = ${MENTION} AND ${bare('v')} AND v.value ~ '^[1-5]([.][0-9]+)?$' AND ${opens(me)}
        AND EXISTS (SELECT 1 FROM mench.active_links h WHERE h.intent_in = b.intent_in AND h.entity_type = ${MENTION} AND h.entity_in = ANY($4::bigint[]) AND ${bare('h')})
      ORDER BY b.entity_in, p.id DESC, v.id DESC`, [k.stars, k.by, people, listings]), 'who');
    const foundOf = id => { const all = (seen.get(id) || []).map(r => ({ value: Math.min(5, Number(r.value)), cleaning: N(r.cleaning), tag: r.tag, home: N(r.home) })); return all.length ? { found: { ...RT.rolling(all, RT.CLEANER), cleanings: new Set(all.map(x => x.cleaning)).size, latest: all.slice(0, RT.CLEANER).map(x => ({ tag: x.tag, stars: x.value, home: x.home })) } } : {}; };
    out.people = [...face.values()].map(u => ({ ...u, done: n.get(u.id) || 0, ...foundOf(u.id) })); return out;
  }

  // how the part of a review begins that its guest wrote to the host alone, under every name that text ever had (a review is kept as it was brought in)
  const privately = () => made('how private feedback begins', async () => { const id = N(await born.idOf(q, 'SayPrivateFeedback9ikc').catch(() => 0)); return [Sx('SayPrivateFeedback9ikc', "Private feedback: {}", ''), ...(id ? (await entities.called(q, [id])).get(id) || [] : [])].map(s => s.split('{}')[0].trim()).filter(Boolean); });
  /** the reviews of the stays a member cleaned for, the latest first, as they are told of them */
  async function reviewsOf(me) {
    const k = await ids(), E = await engine.ids(), rating = N(E.field.get('ReviewRating')) || 0, kind = N(E.kind.get('GuestReviews')) || 0, when = N(E.field.get('ReviewedAt')) || 0, clean = N(E.field.get('RatingCleanliness')) || 0, sites = N(E.choice.get('Channels')) || 0; if (!k.by || !k.before || !rating || !kind) return [];
    // (written by a connection: anybody can write an intent that names a rating and a stay. The title of a cleaning is read by whoever did it, limited or not)
    const bare = l => `${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`, rows = await q(`SELECT DISTINCT ON (r.intent_in) r.intent_in AS id, r.value, p.body, t.id AS cleaning, t.hashtag AS task, ${TITLE_PLAIN('t.body')} AS title, (SELECT c.time FROM mench.interactions c WHERE c.id = r.intent_in) AS time, (SELECT json_agg(json_build_array(n.entity_in, n.value)) FROM mench.active_links n WHERE n.intent_in = r.intent_in AND n.entity_in IS NOT NULL AND ${bare('n')}) AS names
      FROM mench.active_links b JOIN mench.active_links s ON s.intent_in = b.intent_in AND ${onList('s', '$2')} JOIN mench.active_links m ON m.entity_in = s.entity_in AND m.entity_type = ${MENTION} AND m.intent_in IS NOT NULL AND ${bare('m')}
        JOIN mench.active_links r ON r.intent_in = m.intent_in AND r.entity_in = $3 AND ${bare('r')} JOIN mench.active_intents p ON p.id = r.intent_in JOIN mench.active_intents t ON t.id = b.intent_in
      WHERE ${onList('b', '$1')} AND b.entity_in = $5 AND EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = r.intent_in AND g.entity_in = $4 AND ${bare('g')})
        AND EXISTS (SELECT 1 FROM mench.active_links w WHERE w.entity_in = $6 AND w.entity_out = r.entity_creator AND w.entity_type = ${INCLUDE} AND w.intent_in IS NULL AND w.intent_out IS NULL) ORDER BY r.intent_in, r.id DESC, b.id DESC`, [k.by, k.before, rating, kind, me.id, k.conns]);
    if (!rows.length) return [];
    const starts = await privately(), names = [...new Set(rows.flatMap(r => (r.names || []).map(x => N(x[0]))))], at = grouped(await mench.links(q, { intent_in: [...new Set(rows.map(r => N(r.cleaning)))], entity_in: SOME, entity_out: NONE, intent_out: NONE, entity_type: MENTION }, 'l.intent_in, l.entity_in, l.value', 'l.id'), 'intent_in');
    const face = new Map((await mench.links(q, { with: { u: 'entity_out' }, entity_type: INCLUDE, entity_in: [k.homes, sites].filter(Boolean), entity_out: [...new Set([...names, ...[...at.values()].flat().map(l => N(l.entity_in))])], alone: true }, `l.entity_in, u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`)).map(u => [N(u.id), { id: N(u.id), handle: u.handle, home: N(u.entity_in) === k.homes, name: u.name }])), first = (list, isHome) => list.map(id => face.get(id)).find(f => f && f.home === isHome);
    return rows.flatMap(r => { const value = Number(r.value), says = new Map((r.names || []).map(([id, v]) => [N(id), v])), of = at.get(N(r.cleaning)) || [], t = Date.parse(says.get(when) || ''), c = says.get(clean); if (r.value === null || !(value >= 0 && value <= 10)) return [];
      return [{ value, at: Number.isFinite(t) ? t : new Date(r.time).getTime(), id: N(r.id), home: first([...of.map(l => N(l.entity_in)), ...says.keys()], true), title: r.title, channel: (first([...says.keys()], false) || {}).name || '', words: openly(RT.wordsOf(r.body), starts), clean: c === undefined || c === null || c === '' || !Number.isFinite(Number(c)) ? undefined : Number(c),
        cleaning: { tag: r.task, day: dayIn((of.find(l => N(l.entity_in) === k.start) || of.find(l => N(l.entity_in) === k.due) || {}).value) } }]; }).sort((a, b) => b.at - a.at || b.id - a.id);
  }
  // somebody works for a company that keeps its homes here: on its own site, or in a space that a connection which brought homes in is shared with, or in one under it. Everybody else with no connection is shown how to make one
  async function works(site, me, k) {
    const p = await spaces.now(), at = [N(site.id), ...spaces.stand(p, me.id).in.keys()].filter(id => p.byId.has(id)), up = [...new Set(at.flatMap(id => [id, ...spaces.above(p, id)]))];
    return !!up.length && !!k.conns && (await mench.links(q, { entity_in: up, entity_type: INCLUDE, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links c WHERE c.entity_in = :conns AND c.entity_out = l.entity_out AND c.entity_type = :include AND c.intent_in IS NULL AND c.intent_out IS NULL) AND EXISTS (SELECT 1 FROM mench.active_links o WHERE o.entity_in = :homes AND o.entity_creator = l.entity_out AND o.entity_type = :include AND o.intent_in IS NULL AND o.intent_out IS NULL)`, given: { conns: k.conns, homes: k.homes, include: INCLUDE } }, '1', '', 1)).length > 0;
  }
  /** Reviews for a member who reads no connection: the ones of the stays they cleaned for, with the average of the latest. { none } for somebody with none who works for nobody @param {any} site @param {any} me @param {Record<string, any>} query */
  async function mine(site, me, query = {}) {
    const all = await reviewsOf(me), size = RT.CLEANER; if (!all.length && !(await works(site, me, await ids()))) return { ok: true, none: true };
    const s = RT.scoreOf(query), only = query.inwindow === '1', fit = all.map((x, i) => [x, i + 1]).filter(([x, rank]) => (!only || rank <= size) && RT.scoreFits(x.value, s)), skip = Math.max(0, Math.floor(N(query.skip) || 0)), page = fit.slice(skip, skip + PAGE.rows);
    // a home by the name it has for whoever looks after it, and one they look after no more by what their cleaning of it is called
    const at = page.map(([x]) => x.home).filter(Boolean), names = at.length ? await called(me, at).catch(() => new Map()) : new Map(), homeOf = x => (!x.home ? '' : names.has(x.home.id) ? names.get(x.home.id) : x.home.name); await titled(q, page.map(([x]) => x).filter(x => !homeOf(x)));
    return { ok: true, mine: true, window: size, rolling: RT.rolling(all, size), spread: RT.spread(all.slice(0, size)), total: fit.length, more: skip + page.length < fit.length ? skip + page.length : undefined,
      rows: page.map(([{ value, id, at, home, title, ...x }, rank]) => ({ listing: { t: homeOf({ home }) || title || '' }, ...x, rating: value, at: at ? new Date(at).toISOString() : '', rank, counts: rank <= size })) };
  }
  /** the number beside Reviews for such a member: the average of the latest, out of 10; null where there is none */
  const average = async me => RT.rolling(await reviewsOf(me), RT.CLEANER).rating;
  return { link, look, of, mine, average };
};
Object.assign(module.exports, { nextStay, didIt, openly });
