// App 3445693 on mench.com: History (@history). What happened, as an AI model is told it: who did what and when. What Mench is, in full: https://mench.com/about
'use strict';
/* Nothing is written to keep this. Whatever anybody changed on Mench is an interaction, and none is ever written over, so what changed in a project this week, who moved a cleaning and when, or since when somebody is in a project, is read
   from the interactions themselves. An AI model that answers a member looks there (`what_happened`, apps/5699954.js), and is told each change once, the newest first, by names:

     of          what it is about: a project, with the projects under it that the member opens and every intent about them; a home, a place or any other entity, with the intents about it; a person, with what names them; or one intent
     by          who did it: somebody of the projects of that member, or anybody else by their handle. Neither `of` nor `by`: whoever they share a project with, since yesterday
     one change  what one person wrote in one moment about one thing. An intent that is changed is its new version and the links that came and went with it (publish.js), as the history of a task has it too (apps/3897375.log.js)

   As the member      an intent only where they may read it. What was changed of its words is told to its writer and to whoever may read the history of all of Mench (@MayReadHistory), as the versions of an intent are (apps/7775451.js); to anybody
                      else, that they were changed. Of entities, whoever may read that history is told all of it, and anybody else what was done to a project they open or to themselves, and what they did. Nobody hears of a project they do not know.
                      What a private field says is told to nobody, and that it was changed only to whoever may read all of the history
   Left out           what somebody looked at, saved, liked or muted: no change of anything, and nobody else's to know. And what a connection brings in by itself (bookings, prices, what guests write), which has pages and look-ups of its own and would
                      bury what people did: it is told where somebody asks of one intent, or of whoever wrote it
   One pile apart     what was done to intents and what was done to entities are looked through each by itself: whoever brings a thousand facts about cities in one hour does not bury what happened to the tasks. And where nothing is named that it is
                      about, of the links between entities only those at a project are told: a fact of the world is no news of anybody's day
   Not read one by one what was done to many at once, such as three hundred places tied to their countries: it is one line that says how many, with the first of them */
const mench = require('../interactions'), born = require('../born'), spaces = require('../spaces'), given = require('../given'), zones = require('../zones'), { ANSWERS } = require('../readers');
const Sx = require('../say');
const { ENTITY, INTENT, REMOVAL, INCLUDE, BLOCK, LOCATE_ENTITY: LIES, NEXT, LISTED_INTENT: LISTED } = require('../ids');
const { turned, saysOf } = require('./3897375.log'), { refuse, low, one } = require('./5699954.named'), { meant } = require('./7697939');
const MOST = require('../numbers')({ rows: 'RecordsLookedUpAtOnce', read: 'InteractionsLookedThrough', alike: 'ChangesAlikeToldOneByOne', text: 'CharactersToldOfAChange' });
const N = Number, SOON = 5000, HOUR = 3600000, ms = t => +new Date(t);
const BETWEEN = [INCLUDE, BLOCK, LIES];      // the links between two entities that say something changed
const day = v => { const [d] = /^\d{4}-\d{2}-\d{2}/.exec(String(v ?? '').trim()) || ['']; return d && !isNaN(Date.parse(d)) ? d : ''; }, next = d => new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10);
const bare = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false && !(Array.isArray(v) && !v.length)));
// an entity as an interaction says it: its handle, its picture, its name, and what it is
const faceOf = value => { const [handle = '', cover = '', name = '', ...bio] = String(value || '').split('\n'); return { handle: handle.replace(/^@/, ''), cover, name, bio: bio.join('\n').trim() }; };
/** The lines of two texts that the one has and the other has not: { out, in }, each in short. Pure @param {string} was @param {string} now @param {number} most */
function lines(was, now, most) {
  const a = String(was || '').split('\n').map(l => l.trim()).filter(Boolean), b = String(now || '').split('\n').map(l => l.trim()).filter(Boolean), less = (x, y) => one(x.filter(l => !y.includes(l)).join(' / '), most); return { out: less(a, b), in: less(b, a) };
}
/** What was done to many at once, in one line: changes of one person, through one app and of one kind, close upon one another. `rows`: the newest first, each { at, kind, line }. Pure @param {any[]} rows @param {number} most */
function gathered(rows, most) {
  const out = []; for (let i = 0; i < rows.length;) {
    let j = i + 1; while (j < rows.length && rows[j].kind === rows[i].kind && rows[j - 1].at - rows[j].at < HOUR) j++;
    out.push(...rows.slice(i, j - i > most + 1 ? i + most : j).map(r => r.line)); if (j - i > most + 1) out.push({ when: rows[j - 1].line.when, by: rows[i].line.by, and_as_many_like_these: j - i - most }); i = j; }
  return out;
}

/* q, pub               asks the database; the names of today, and the types an intent references by (publish.js)
   readers, bodies      which intents a member may read (readers.js, tells), and their words as that member reads them: bodies(rows, me) → Map(id → words)
   about()              the types of link by which an intent is about an entity, and those that keep it to a project (apps/7723776.context.js)
   numbers()            the numbers Tasks goes by (apps/3897375.js, known): the states of a task, its yes and no, what is put away
   hidden()             what tells whether a value is shown to nobody: a function of a link
   all(me)              whether this member may read the history of all of Mench
   imported, titles     whether a handle says that a connection brought its entity in; titles(rows, me) puts what it is called on each, for who reads that connection
   people(ids)          which of these entities are somebody with an account: a Set of their ids
   named                what a name means to this member (apps/5699954.named.js)
   clock                the day and the time of a moment by the clock of a project: (project, ms) → { day, time, zone } */
module.exports = ({ q, pub, readers, bodies, about, numbers, hidden = async () => () => false, all = () => false, imported = () => false, titles = async () => {}, people = async () => new Set(), named, clock = async (space, at) => { const z = await zones.now(q), zone = space ? z.of(space) : z.site; return { zone, day: zones.dayIn(zone, at), time: zones.timeIn(zone, at) }; } }) => {
  /* Which interactions these are, the newest first and as many as Mench says: [id]. `on`: entities; `within`: intents; `by`: who wrote them; `but`: the app whose own are left out; `at`: of the links between two entities, only those at one of these. One that
     took something back stands where that stood */
  async function found({ on = [], within = [], by = [], from = null, to = null, but = 0, at: places = null }, types, lists) {
    // (the numbers of interactions rise with their time: the lowest of the first that were written since says where to begin, so that nobody's whole history is gone through for one day of it)
    const [first] = from === null ? [] : await q('SELECT min(x.id) AS id FROM (SELECT c.id FROM mench.interactions c WHERE c.time >= $1 ORDER BY c.time, c.id LIMIT 1000) x', [new Date(from)]); if (first && !first.id) return [];
    const args = [], put = v => '$' + args.push(v), T = put(types), L = put(lists), who = by.length ? put(by) : '', since = from === null ? '' : put(new Date(from)), until = to === null ? '' : put(new Date(to));
    const near = places ? put(places) : '', tells = a => `(${a}.entity_type = ANY(${T}::bigint[])${near ? ` AND (${a}.entity_type <> ALL('{${BETWEEN}}'::bigint[]) OR ${a}.entity_in = ANY(${near}::bigint[]) OR ${a}.entity_out = ANY(${near}::bigint[]))` : ''} OR (${a}.entity_type = ${LISTED} AND ${a}.entity_out = ANY(${L}::bigint[])))`, when = (since ? ` AND c.id >= ${put(first.id)} AND c.time >= ${since}` : '') + (until ? ` AND c.time < ${until}` : '') + (but ? ` AND c.entity_app <> ${put(but)}` : ''), end = ` ORDER BY c.id DESC LIMIT ${MOST.read}`, his = who ? ` AND c.entity_creator = ANY(${who}::bigint[])` : '';
    const at = [...(on.length ? [a => `${a}.entity_in = ANY(${put(on)}::bigint[])`, a => `${a}.entity_out = ANY(${put(on)}::bigint[]) AND ${a}.entity_type <> ${LISTED}`] : []), ...(within.length ? [a => `${a}.intent_in = ANY(${put(within)}::bigint[])`, a => `${a}.intent_out = ANY(${put(within)}::bigint[])`] : [])];
    const ask = at.length ? at.flatMap(w => [`(SELECT c.id FROM mench.interactions c WHERE ${w('c')} AND ${tells('c')}${when}${his}${end})`, `(SELECT c.id FROM mench.interactions v JOIN mench.interactions c ON c.replaces = v.id AND c.entity_type = ${REMOVAL} WHERE ${w('v')} AND ${tells('v')}${when}${his}${end})`])
      : [`(SELECT c.id FROM mench.interactions c WHERE c.entity_creator = ANY(${who}::bigint[]) AND ${tells('c')}${when}${end})`, `(SELECT c.id FROM mench.interactions c JOIN mench.interactions v ON v.id = c.replaces WHERE c.entity_creator = ANY(${who}::bigint[]) AND c.entity_type = ${REMOVAL} AND ${tells('v')}${when}${end})`];
    return (await q(`SELECT x.id FROM (${ask.join(' UNION ')}) x ORDER BY x.id DESC LIMIT ${MOST.read}`, args)).map(r => N(r.id));
  }
  const read = async ids => (ids.length ? await mench.interactions(q, { with: { 'c2?': 'replaces' }, id: ids }, 'c.id, c.time, c.entity_creator AS by, c.entity_app AS app, c.entity_type AS type, c.entity_in AS e, c.entity_out AS o, c.intent_in AS i, c.intent_out AS p, c.value, c.replaces, c2.id AS "wId", c2.entity_type AS "wType", c2.entity_in AS "wE", c2.entity_out AS "wO", c2.intent_in AS "wI", c2.intent_out AS "wP", c2.value AS was', 'c.id') : []).map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k === 'time' || k === 'value' || k === 'was' || v === null ? v : N(v)])));

  /* What happened, for this member: { time_zone, since, until, found, rows, older_ones_not_read }. `whole`: { from, to }, from one moment to another, each change by itself: { told: [{ at, by, intent, line }], the newest first, left: what came
     before this moment was not read } (apps/12850005.js) */
  async function happened(me, site, g, whole = null) {
    await spaces.now(); const held = spaces.held(), mine = await spaces.of(me), opens = id => mine.opens.has(id) || mine.runs.has(id), every = all(me), k = (await numbers()) || {}, types = await pub.types(q), hides = await hidden(), of = about ? await about() : { about: [], kept: [] };
    const yes = k.yn ? [k.yn.yes, k.yn.no] : [], lists = [...(k.stateIds || []), ...yes, ...(k.archive ? [k.archive] : [])].filter(Boolean);
    // what it is about, and whose doing it was
    const asked = one(g.of, 200), subject = asked ? await what(asked) : null, person = one(g.by, 120), by = person ? [await whoever(person)] : [];
    async function whoever(typed) { const want = low(typed.replace(/^@/, '')); if (want === 'me' || want === low(me.handle)) return N(me.id); const mates = await named.peopleOf(me), just = mates.find(u => low(u.handle) === want || low(u.name) === want); if (just) return just.id;
      const [u] = /^[a-z0-9_.]{1,80}$/.test(want) ? await mench.entities(q, { named: want }, 'id') : []; return u ? N(u.id) : N((await named.personOf(mates, typed)).id); }
    async function what(typed) {
      const tag = /^(?:https?:\/\/[^/]+)?[/#]([A-Za-z0-9]{1,80})$/.exec(typed), [p] = tag ? await mench.intents(q, { named: tag[1] }, 'p.id') : []; if (p) return { intent: N(p.id) };
      const t = typed.startsWith('@') || tag ? null : await named.taskOf(me, site, typed).catch(() => null); if (t && t.id) return { intent: N(t.id) };
      const u = await named.subjectOf(me, typed), [x] = await mench.entities(q, { named: u.handle }, 'id'); return { entity: N(x.id) };
    }
    const space = subject && held.byId.has(subject.entity) ? subject.entity : 0, near = space ? [space, ...spaces.under(held, space, true).filter(opens)] : subject && subject.entity ? [subject.entity] : [];
    if (space && !every && !opens(space)) refuse(Sx('SayThatIsNotOpenToWhoeverAsksYou', "That is not open to whoever asks you"));
    const z = await clock(space, Date.now()), zone = z.zone, start = d => zones.startOf(d, zone), one$ = d => (day(d) ? day(d) : ''), since = one$(g.from) || (subject || by.length ? '' : new Date(Date.parse(z.day) - 86400000).toISOString().slice(0, 10)), until = one$(g.to);
    if (!subject && !by.length) by.push(...(await named.peopleOf(me)).map(u => N(u.id)));
    const person$ = near.length === 1 && !space && (await people(near)).has(near[0]), its = near.length && !person$ ? (await mench.links(q, { entity_in: near, entity_type: [...of.about, ...of.kept], intent_in: mench.SOME, by: 'l.intent_in' }, 'l.intent_in AS id', 'l.intent_in DESC', MOST.read)).map(r => N(r.id)) : [];
    const asks = { on: near, within: subject && subject.intent ? [subject.intent] : its, by, from: whole ? whole.from : since ? start(since) : null, to: whole ? whole.to : until ? start(next(until)) : null, but: by.length && person || (subject && subject.intent) ? 0 : await born.idOf(q, 'PMSImporter').catch(() => 0), at: subject ? null : [...held.byId.keys()] };
    const piles = await Promise.all([found(asks, [INTENT, ...types.refIds], lists), found(asks, [ENTITY, ...BETWEEN], [])]), rows = await read([...new Set(piles.flat())]);

    // one change: what one person wrote in one moment about one thing
    const acts = [], last = new Map();
    for (const r of rows) {
      const gone = r.type === REMOVAL, x = gone ? { type: r.wType, e: r.wE, o: r.wO, i: r.wI, p: r.wP } : r, intent = x.type === LISTED ? x.i || x.p : x.i, key = r.by + (intent ? '#' + intent : '@' + [x.type === ENTITY ? 'its' : x.o, x.type === ENTITY ? x.e : x.e].join());
      let a = last.get(key); if (!a || ms(r.time) - a.last > SOON || (!intent && x.type !== ENTITY)) { a = { by: r.by, app: r.app, intent: intent || 0, at: ms(r.time), rows: [] }; acts.push(a); last.set(key, a); } a.last = ms(r.time); a.rows.push({ ...r, gone, x }); if (r.app) a.app = r.app;
    }
    // the intents of them that this member may read, by their words of today
    const wanted = [...new Set(acts.flatMap(a => [a.intent, ...a.rows.flatMap(r => [r.x.i, r.x.p])]).filter(Boolean))], may = wanted.length ? await readers.tells({ who: [N(me.id)], limits: '', stop: 0, far: false }, wanted) : new Set();
    const cards = may.size ? await mench.intents(q, { id: [...may], body: mench.SOME }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator') : [], said = cards.length ? await bodies(cards, me) : new Map(), at = new Map(cards.map(p => [N(p.id), p])), bodyOf = id => { const b = said.get(String(id)) ?? said.get(id); return b === null || b === undefined ? '' : String(b); };
    const todo = k.todo && at.size ? new Set((await mench.links(q, { intent_in: [...at.keys()], entity_in: k.todo, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in AS id')).map(r => N(r.id))) : new Set();
    // everybody and everything they name
    const fact = v => N((/^@(\d+)$/.exec(String(v ?? '')) || [])[1]) || 0, entities = [...new Set(acts.flatMap(a => [a.by, a.app, ...a.rows.flatMap(r => [r.e, r.o, r.wE, r.wO, fact(r.value), fact(r.was)])]).filter(Boolean))], faces = entities.length ? await mench.entities(q, { id: entities }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : [], brought = faces.filter(u => imported(u.handle)); if (brought.length) await titles(brought, me).catch(() => {});
    const face = new Map(faces.map(u => [N(u.id), u])), call = id => { const u = face.get(N(id)); return !u ? '' : imported(u.handle) ? u.title || '' : u.name === u.handle ? '@' + u.handle : u.name + ' (@' + u.handle + ')'; }, name = id => { const u = face.get(N(id)); return u ? (imported(u.handle) ? u.title || '' : u.name || u.handle) : ''; };
    const names = await pub.lookup(q, [...rows.flatMap(r => [r.value, r.was]).filter(Boolean), ...[...at.keys()].map(bodyOf)], []), plain = v => pub.named(String(v ?? ''), names).replace(/\u2060/g, ''), short = v => one(plain(v), MOST.text);
    const titleOf = id => { const t = saysOf('\n' + bodyOf(id)).title; return one(plain(t), 160) || '#' + at.get(id).hashtag; }, link = id => (at.has(id) ? titleOf(id) + ' (/' + at.get(id).hashtag + ')' : '');
    const folk = entities.length ? await people(entities) : new Set(), word = v => (v === 'admin' ? 'administrator' : v === 'member' ? 'member' : ''), states = new Map([...(k.stateOf || new Map())].map(([id, s]) => [N(id), s]));
    const root = await born.idOf(q, 'Workspaces').catch(() => 0), fresh = new Map(acts.filter(a => a.rows[0].type === ENTITY && !a.rows[0].replaces).map(a => [a.rows[0].e, a.at]));      // the list of projects, and what was made when

    // what each of them did, in a few words by name; null where it is not this member's to know
    const toIntent = a => {
      if (!at.has(a.intent)) return null; const p = at.get(a.intent), is = todo.has(a.intent) ? 'task' : 'intent', out = { [is]: titleOf(a.intent), address: '/' + p.hashtag };
      const versions = a.rows.filter(r => r.type === INTENT), first = versions.some(r => !r.replaces), old = versions.find(r => r.was), now = versions.filter(r => r.value).pop(), own = every || N(p.creator) === N(me.id);
      if (first) out.wrote = true;
      else if (old && now) { const b = saysOf(old.was), c = saysOf(now.value); if (b.title !== c.title) Object.assign(out, own ? { called_before: short(b.title) } : { title_changed: true }); if (b.words !== c.words) { const d = lines(plain(b.words), plain(c.words), MOST.text); Object.assign(out, own ? { taken_out_of_its_words: d.out, added_to_its_words: d.in } : { words_changed: true }); } }
      const did = turned(a.rows.filter(r => r.x.type !== INTENT && r.x.type !== LISTED).map(r => ({ id: r.id, type: r.type, e: r.e, p: r.p, value: r.value, wId: r.wId, wType: r.wType, wE: r.wE, wP: r.wP, was: r.was })), ({ type, id, e, p: to, value }) => (to ? [[ANSWERS.includes(type) ? 'answers' : type === NEXT ? 'steps' : 'names', to, '', false]] : !e || e === k.todo ? [] : given.works({ type, id }) && !held.byId.has(e) && (folk.has(e) || todo.has(a.intent)) ? [['given', e]] : given.runs({ type, id }) ? [['runs', e]] : value ? [['says', e, value, true]] : held.byId.has(e) ? [['project', e]] : [[of.kept.includes(type) ? 'reads' : 'about', e]]));
      const came = (kind, how) => (did[kind] || []).filter(x => x[how] && !(x.on && x.off)).map(x => (kind === 'steps' || kind === 'answers' ? link(x.id) : call(x.id))).filter(Boolean).slice(0, 8);
      Object.assign(out, { given_to: came('given', 'on'), no_longer_given_to: came('given', 'off'), project: came('project', 'on'), no_longer_in_project: came('project', 'off'), administrator: came('runs', 'on'), no_longer_administrator: came('runs', 'off'), answers: came('answers', 'on'), leads_to: first ? [] : came('steps', 'on'), no_longer_leads_to: came('steps', 'off'), about: first ? [] : came('about', 'on'), no_longer_about: came('about', 'off'), read_by: came('reads', 'on'), no_longer_read_by: came('reads', 'off') });
      for (const f of (did.says || []).filter(f => !hides({ type: a.rows[0].type, entity_in: f.id, entity_out: null, value: f.now || f.was })).slice(0, 8)) { const [b, c] = [short(f.was), short(f.now)]; if (b !== c) out[name(f.id)] = f.on ? c + (f.off ? ' (was ' + b + ')' : '') : 'taken away (was ' + b + ')'; }
      for (const r of a.rows.filter(r => r.x.type === LISTED)) { const s = r.x.o; if (yes.includes(s)) { if (!r.gone) out.answered = s === yes[0] ? 'yes' : 'no'; } else if (s === k.archive) Object.assign(out, r.gone ? { brought_back: true } : { put_away: true }); else if (!r.gone) { const was = r.wO && states.get(r.wO); out.set_to = states.get(s); if (was && was !== out.set_to) out.was = was; } if (r.x.i && r.x.p && r.x.i !== r.x.p && at.has(r.x.p)) out.step_of = link(r.x.p); }
      return Object.keys(bare(out)).length > 2 ? out : null;
    };
    const toEntity = a => {
      const r = a.rows[0], { type, e, o } = r.x, value = r.gone ? r.was : r.value, was = r.gone ? '' : r.was;
      if (type === ENTITY) { const b = a.rows.find(x => x.was), c = a.rows.filter(x => x.value).pop(), old = b && faceOf(b.was), now = c && faceOf(c.value), id = e;
        if (r.gone && !c) return { entity: old ? old.name || '@' + old.handle : '', deleted: true }; if (!old) return { [held.byId.has(id) ? 'project' : 'entity']: call(id) || now.name, made: true };
        const out = { [held.byId.has(id) ? 'project' : 'entity']: call(id) || now.name }; if (old.name !== now.name) out.called_before = old.name; if (old.handle !== now.handle) out.handle_before = '@' + old.handle; if (old.cover !== now.cover) out.picture_changed = true; if (old.bio !== now.bio) { const d = lines(plain(old.bio), plain(now.bio), MOST.text); Object.assign(out, { taken_out_of_its_description: d.out, added_to_its_description: d.in }); } return Object.keys(bare(out)).length > 1 ? out : null; }
      const A = call(e), B = call(o), t = held.byId.get(e), role = spaces.ROLE.of(value), before = spaces.ROLE.of(was); if (!A || !B) return null;
      if (held.byId.has(o) && value === spaces.asSpace()) return r.gone ? { project: B, no_longer_under: A } : { project: B, moved_under: A, was_under: r.wE && r.wE !== e ? call(r.wE) : '' };
      if (e === root) return r.gone ? { project: B, no_longer_a_project: true } : Math.abs(a.at - (fresh.get(o) || 0)) < SOON ? null : { project: B, made_a_project: true };
      if (t && (role || !value)) return type === BLOCK || role === 'out' ? { project: A, left: B } : role === 'join' ? (r.gone ? null : { project: A, asked_to_join: B }) : r.gone ? { project: A, taken_out: B } : before && before !== role && before !== 'join' ? { project: A, role_of: B, was: word(before), now: word(role) || 'member' } : { project: A, put_in: B, as: word(role) || (folk.has(o) ? 'member' : '') };
      if (type === LIES) return r.gone ? { of: B, no_longer_lies_in: A } : { of: B, lies_in: A };
      if (type === BLOCK) return r.gone ? { of: B, no_longer_left_out_of: A } : { of: B, left_out_of: A };
      if (fact(value || was)) return { of: B, field: name(fact(value || was)), ...(r.gone ? { taken_away: A } : { says: A }) };      // (what is said of it names an entity: it lies under that, and the link says by which field)
      const shut = hides({ type, entity_in: e, entity_out: o, value: value || was }); if (shut && !every) return null; if (!value && !was) return r.gone ? { of: B, taken_from_under: A } : { of: B, placed_under: A };
      return { of: B, field: name(e), ...(shut ? { private_value_changed: true } : r.gone ? { taken_away: short(value) } : { says: short(value), said_before: was ? short(was) : '' }) };
    };
    // what was done to entities is for whoever may read all of the history; else for whoever opens the project it was done to, whom it was done to, and who did it
    const known = a => every || ((a.by === N(me.id) || a.rows.some(r => [r.x.e, r.x.o].some(id => id === N(me.id) || opens(id)))) && a.rows.every(r => [r.x.e, r.x.o].every(id => { const t = held.byId.get(id); return !t || t.shows || opens(id); })));
    const told = []; for (const a of acts.reverse()) {
      const did = a.intent ? toIntent(a) : known(a) ? toEntity(a) : null; if (!did) continue; const w = zones.dayIn(zone, a.at) + ' ' + zones.timeIn(zone, a.at).slice(0, 5), line = bare({ when: w, by: call(a.by) || Sx('SaySomebodyWhoWasErased4eot', "somebody who was erased"), ...did, through: name(a.app) });
      if (g.words && !meant.fits(g.words, Object.values(line).flat().filter(v => typeof v === 'string').join(' '))) continue; told.push({ at: a.at, by: a.by, intent: a.intent, kind: [a.by, a.app, Object.keys(line)].join(), line });
    }
    if (whole) { const when = new Map(rows.map(r => [r.id, ms(r.time)])), left = Math.max(0, ...piles.filter(ids => ids.length >= MOST.read).map(ids => when.get(ids[ids.length - 1]) || 0)); return { told: left ? told.filter(t => t.at >= left) : told, left }; }
    const out = gathered(told, MOST.alike);
    return { ...bare({ time_zone: zone, today: z.day, from: since, to: until }), found: told.length, rows: out.slice(0, MOST.rows), ...bare({ left_out: Math.max(0, out.length - MOST.rows) || undefined, older_ones_not_read: piles.some(ids => ids.length >= MOST.read) }) };
  }
  const acts = () => require('../skills').actions([
    { key: 'what_happened', is: 'SeeWhatHappened', takes: ['of?', 'by?', 'from?', 'to?', 'words?'], run: ({ me, site }, g) => happened(me, site, g) }
  ]);
  return { happened, acts };
};
Object.assign(module.exports, { lines, gathered, faceOf });
