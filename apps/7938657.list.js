// App Page (@AppPage) on mench.com: the app whose page is a list of what stands on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* The intent that says the page of an app (7938657.js) can name a list in place of the intents it lists. Then the app is that list, and has no code of its own:

     @AppPage @FarmAnimals
     @AppEntities @Animals                                    what stands under that entity, a line each. Several lists are one
     @AppColumns @Weight How heavy, @LivesOn, @Diet, @Pets     what is said of each, a column each, called what the entity is called, or by the words after it
     @AppEntities @GenieActivated                             the homes of whoever looks, which connections brought in: a table of its own (7938657.homes.js)

   How a column is read follows from what its entity is on Mench, and nothing says it a second time:

     names    a fact that names another entity (apps/5736774.facts.js): Capital. Whom it names
     says     a field, with what the link from it says: words, a number, a day, an address, by the type of its data
     on       another list that some of them stand in too: whether it does
     picks    what others stand under, such as the kinds of a thing (Diet: Plants, Meat): the one of them it stands under as well
     by, at   @InteractionCreator and @InteractionTime: who wrote it, and when

   Everybody who may open the page is told of each line what its own page tells them, and no more: nobody of somebody with an account where that is not for them (spaces.js), nothing of what a connection brought in, and no value that is private.
   What is typed is looked for in what each is called and in what stands in its line. A list that is longer than a page is looked through here, and a shorter one where it is read.

   A cell is changed where it stands (set): by whoever may place the entity there, and that is written at once, as in the Entity Editor; anybody else who is signed in proposes it, and it waits for a yes (apps/12518957.js). So does a new line (add),
   for whoever may.

     columns(want, lists)    [{ key, id, name, how, is: the type of its data, holds: what its numbers count, options }]
     page(me, d, ask)        { columns, rows, more, total, found }. ask: { q, only: { key: words }, sort: a key, with - before it from the last to the first, at: how many were read }
     count(me, d)            how many it lists
     set(site, me, d, { of, key, to }), add(site, me, d, who)
     fields(me, list)        what the entities of a list say, the most said first: what a new app can have as its columns */
const mench = require('../interactions'), entities = require('../entities'), facts = require('./5736774.facts'), spaces = require('../spaces'), { made } = require('../memory'), { UNDER } = require('../listorder'), { may } = require('../rights'), { KIND } = require('./4592');
const Sx = require('../say');
const ID = require('../ids'), { INCLUDE } = ID, N = Number, low = v => String(v || '').replace(/^@/, '').trim().toLowerCase();
const SHOWS = require('../numbers')({ rows: 'LinesOfAnAppShown', choices: 'ChoicesOfAListInAForm', fields: 'FieldsOfANewApp', value: 'CharactersInAValue', words: 'WordsLookedForInAList' });
const PLAIN = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`, NUMBER = v => String.raw`substring(replace(${v}, ',', '') FROM '^\s*(-?[0-9]{1,15}(?:\.[0-9]+)?)')::numeric`, NUMERIC = ['decimal', 'percent'], LIKE = w => '%' + w.replace(/[\\%_]/g, '\\$&') + '%';
// a question whose values are named (:lists), as the database takes it
const said = (sql, given) => { const args = [], at = {}; return /** @type {[string, any[]]} */ ([sql.replace(/(?<![:\w]):([a-z]\w*)/gi, (m, k) => (Object.hasOwn(given, k) ? at[k] = at[k] || '$' + args.push(given[k]) : m)), args]); };
const CARD = `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover`;

/* seen(u, me), brought(u)   as SQL: whether the entity `u` is a file this reader may see; whether a connection brought it in
   secret()                  whether what a link says is private, of a link
   links                     a link between two entities by hand: add, set, out (apps/31912.js)
   propose(site, me, …)      what waits for a yes (apps/12518957.js)
   homes                     the same five of a table of homes (7938657.homes.js) */
module.exports = ({ q, Say, Refuse, seen = () => 'true', brought = () => 'false', secret = async () => () => false, links = null, propose = null, homes = null }) => {
  // which of these say a fact that names another entity, what type of data each holds, and what they say of the things in this list: something by their value (true), or only that it stands there (false)
  const told = (ids, lists) => made('what these fields say: ' + [...ids].sort((a, b) => a - b).join() + ' of ' + lists.join(), async () => {
    const [names, its, kinds, several] = ids.length ? await Promise.all([
      q(`SELECT x.v FROM unnest($1::text[]) AS x(v) WHERE EXISTS (SELECT 1 FROM mench.active_links l WHERE l.value = x.v AND ${facts.NAMES} AND l.entity_type = ${INCLUDE} AND l.entity_out IS NOT NULL)`, [ids.map(id => '@' + id)]),
      q(`SELECT v.entity_in AS id, bool_or(coalesce(v.value, '') <> '' AND v.value !~ '^@[0-9]+$') AS says FROM mench.active_links l JOIN mench.active_links v ON v.entity_out = l.entity_out AND v.entity_in = ANY($1::bigint[]) AND v.entity_type = ${INCLUDE} AND ${PLAIN('v')} WHERE l.entity_in = ANY($2::bigint[]) AND l.entity_type = ${INCLUDE} AND l.entity_out IS NOT NULL AND ${PLAIN('l')} GROUP BY 1`, [ids, lists]),
      mench.links(q, { entity_in: Object.keys(KIND).map(N), entity_out: ids, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out', 'l.id'),
      mench.links(q, { entity_in: [ID.DATA_SINGLE, ID.DATA_MULTI], entity_out: ids, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out')]) : [[], [], [], []];
    return { names: new Set(names.map(r => N(r.v.slice(1)))), its: new Map(its.map(r => [N(r.id), r.says === true])), kind: new Map(kinds.map(l => [N(l.entity_out), KIND[N(l.entity_in)]])), picks: new Map(several.map(l => [N(l.entity_out), N(l.entity_in) === ID.DATA_MULTI])) };
  });
  async function columns(want, lists = []) {
    const asked = want.filter(c => c.sign === '@'), ids = [...new Set(asked.map(c => c.id))], own = [ID.INTERACTION_CREATOR, ID.INTERACTION_TIME], rest = ids.filter(id => !own.includes(id)), [is, fields, named] = await Promise.all([told(rest, lists), facts.fields(q), ids.length ? mench.entities(q, { id: ids }, CARD) : []]), at = new Map(named.map(u => [N(u.id), u])), fact = new Map(fields.map(f => [f.id, f]));
    const plain = id => !is.names.has(id) && !is.kind.has(id) && !is.its.has(id), kids = await entities.lists(q, rest.filter(id => is.picks.has(id) || plain(id))), how = id => (id === own[0] ? 'by' : id === own[1] ? 'at' : is.names.has(id) ? 'names' : is.picks.has(id) ? 'picks' : is.kind.has(id) || is.its.get(id) ? 'says' : is.its.has(id) ? 'on' : (kids.get(id) || []).length ? 'picks' : fact.has(id) ? 'says' : 'on');
    return asked.filter((c, i) => at.has(c.id) && asked.findIndex(x => x.id === c.id) === i).map(c => { const h = how(c.id), f = fact.get(c.id), unit = f && f.holds.includes(' ') ? f.holds.slice(f.holds.indexOf(' ') + 1) : '';
      return { key: '@' + c.id, id: c.id, handle: at.get(c.id).handle, name: c.words || at.get(c.id).name, how: h, is: h === 'says' ? is.kind.get(c.id) || 'text' : undefined, holds: unit || undefined, several: is.picks.get(c.id) || undefined, fact: fact.has(c.id) || undefined, options: h === 'picks' ? (kids.get(c.id) || []).map(o => ({ id: o.id, handle: o.handle, name: o.name })) : undefined }; });
  }
  // what the list holds for this reader, as SQL: the entity `u` by its link `l`
  async function holds(me) {
    return `l.entity_type = ${INCLUDE} AND l.entity_out IS NOT NULL AND ${PLAIN('l')} AND l.entity_in = ANY(:lists::bigint[]) AND NOT l.entity_out = ANY(:lists::bigint[]) AND NOT ${(await facts.ties(q)).is('l')} AND ${seen('u', me ? me.id : 0)} AND NOT ${brought('u')}${may(me, 'MayReadPrivateValues') ? '' : ' AND NOT ' + spaces.UNTOLD('l', me ? me.id : 0)}`;
  }
  const OF = id => ({ entity_in: id, type: INCLUDE, value: 'x' });      // (a link of a field, as what is private is asked)
  const listsOf = d => d.rows.filter(x => x.sign === '@').map(x => x.id);
  // that the entity `u` says something like a word in one of these columns
  const SAID = (cols, w) => { const ids = how => cols.filter(c => c.how === how), says = ids('says').map(c => c.id), tags = ids('names').map(c => '@' + c.id), options = ids('picks').flatMap(c => c.options.map(o => o.id));
    return `(u.handle ILIKE ${w} OR u.name ILIKE ${w} OR EXISTS (SELECT 1 FROM mench.active_links v JOIN mench.active_entities n ON n.id = v.entity_in WHERE v.entity_out = u.id AND v.entity_type = ${INCLUDE} AND ${PLAIN('v')} AND ((v.entity_in = ANY('{${says.join(',')}}'::bigint[]) AND v.value ILIKE ${w}) OR (v.value = ANY('{${tags.join(',')}}'::text[]) AND n.name ILIKE ${w}) OR (v.entity_in = ANY('{${options.join(',')}}'::bigint[]) AND n.name ILIKE ${w}))))`; };
  const one = (c, more = '') => `v.entity_out = u.id AND v.entity_type = ${INCLUDE} AND ${PLAIN('v')} AND ${c.how === 'names' ? `v.value = '@${c.id}' AND v.value ~ '^@[0-9]+$'` : `v.entity_in = ANY('{${(c.how === 'picks' ? c.options.map(o => o.id) : [c.id]).join(',')}}'::bigint[])`}${more}`;      // (the links `v` that say a column of the entity `u`)
  /* A page of it */
  async function page(me, d, { q: typed = '', only = {}, sort: by$ = '', at = 0 } = {}) {
    if (homes && await homes.is(d)) return homes.page(me, d);
    const sort = String(by$ || ''), lists = listsOf(d), cols = await columns(d.columns, lists), given = { lists }, words = String(typed || '').toLowerCase().split(/\s+/).filter(Boolean).slice(0, SHOWS.words), put = (k, v) => { given[k] = v; return ':' + k; }, hides = await secret(), open = cols.filter(c => !hides(OF(c.id)));
    const fits = [...words.map((w, i) => SAID(open, put('w' + i, LIKE(w)))), ...open.map((c, i) => { const v = String(only[c.key] || ''); if (!v) return ''; const w = put('o' + i, v.toLowerCase());
      return c.how === 'picks' || c.how === 'names' ? `EXISTS (SELECT 1 FROM mench.active_links v JOIN mench.active_entities n ON n.id = v.entity_in WHERE ${one(c, ` AND lower(coalesce(nullif(n.name, ''), n.handle)) = ${w}`)})` : c.how === 'by' ? `EXISTS (SELECT 1 FROM mench.active_entities n WHERE n.id = u.entity_creator AND lower(coalesce(nullif(n.name, ''), n.handle)) = ${w})` : c.how === 'on' ? `EXISTS (SELECT 1 FROM mench.active_links v WHERE ${one(c)})` : ''; })].filter(Boolean);
    const down = /^-/.test(sort), by = sort.replace(/^-/, ''), c = open.find(x => x.key === by), way = down ? 'DESC' : 'ASC', number = c && c.how === 'says' && NUMERIC.includes(c.is);
    const first = by === 'title' ? `lower(coalesce(nullif(u.name, ''), u.handle)) ${way}, ` : !c ? '' : c.how === 'at' ? `u.id ${way}, ` : c.how === 'by' ? `(SELECT lower(coalesce(nullif(n.name, ''), n.handle)) FROM mench.active_entities n WHERE n.id = u.entity_creator) ${way}, `
      : `(SELECT ${c.how === 'says' ? (number ? NUMBER('v.value') : 'lower(v.value)') : c.how === 'on' ? '1' : `lower(coalesce(nullif(n.name, ''), n.handle))`} FROM mench.active_links v${c.how === 'names' || c.how === 'picks' ? ' JOIN mench.active_entities n ON n.id = v.entity_in' : ''} WHERE ${one(c)} ORDER BY v.num, v.id LIMIT 1) ${way} NULLS LAST, `;
    const base = `(SELECT DISTINCT ON (l.entity_out) l.entity_out AS entity, l.id, l.num FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out WHERE ${await holds(me)} ORDER BY l.entity_out, ${UNDER('l')})`, ask = said(`SELECT ${CARD}, u.entity_creator AS creator, count(*) OVER () AS n FROM ${base} h JOIN mench.active_entities u ON u.id = h.entity${fits.length ? ' WHERE ' + fits.join(' AND ') : ''} ORDER BY ${first}${UNDER('h')} LIMIT ${SHOWS.rows + 1} OFFSET ${Math.max(0, Math.min(1e6, N(at) || 0))}`, given);
    const [found, total] = await Promise.all([q(...ask), count(me, d)]), list = found.slice(0, SHOWS.rows), ids = list.map(u => N(u.id)), all = total > SHOWS.rows, edits = !!links && may(me, 'MayPlaceEntities');
    const near = open.flatMap(c => (c.how === 'picks' ? c.options.map(o => o.id) : ['says', 'on'].includes(c.how) ? [c.id] : [])), tags = open.filter(c => c.how === 'names').map(c => '@' + c.id), its = new Map(ids.map(id => [id, []])), [says, made$, whose] = ids.length ? await Promise.all([
      near.length || tags.length ? mench.links(q, { with: { u: 'entity_in' }, entity_out: ids, entity_type: INCLUDE, alone: true, if: '(l.entity_in = ANY(:near::bigint[]) OR l.value = ANY(:tags::text[]))', given: { near, tags } }, `l.id, l.entity_in, l.entity_out, l.entity_type AS type, l.value, l.num, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.num, l.id') : [],
      open.some(c => c.how === 'at') ? mench.interactions(q, { id: ids }, 'c.id, c.time') : [], open.some(c => c.how === 'by') ? mench.entities(q, { id: [...new Set(list.map(u => N(u.creator)))] }, CARD) : []]) : [[], [], []];
    for (const l of says) its.get(N(l.entity_out)).push(l); const time = new Map(made$.map(c => [N(c.id), c.time])), people = new Map(whose.map(u => [N(u.id), u]));
    const cell = (c, u) => {
      const L = its.get(N(u.id)); if (c.how === 'at') return { w: time.get(N(u.id)) }; if (c.how === 'by') { const p = people.get(N(u.creator)); return p ? { t: p.name, h: p.handle } : null; }
      const links$ = c.how === 'names' ? L.filter(l => l.value === c.key) : c.how === 'picks' ? L.filter(l => c.options.some(o => o.id === N(l.entity_in))) : L.filter(l => N(l.entity_in) === c.id); if (!links$.length) return null;
      if (c.how === 'on') return { on: true }; if (c.how !== 'says') return { t: links$.map(l => l.name).join(', '), h: links$.length === 1 ? links$[0].handle : undefined };
      const v = links$.map(l => String(l.value || '')).filter(x => x && !/^@\d+$/.test(x)); if (!v.length) return { on: true }; const num = number$(c, v[0]);
      return { t: v.map(x => shown(c, x)).join(', '), v: num === null ? undefined : num, to: v.length === 1 && /^https?:\/\/\S+$/.test(v[0]) ? v[0] : undefined, was: v.length === 1 ? v[0] : undefined, more: v.length > 1 || undefined };
    };
    const picks = all ? new Map(await Promise.all(open.filter(c => c.how === 'picks' || c.how === 'names').slice(0, 6).map(async c => [c.key, await choices(me, d, c)]))) : new Map();
    return { columns: [{ key: 'title', name: Sx('SayName', "Name"), how: 'title' }, ...open.map(c => ({ key: c.key, name: c.name, how: c.how === 'says' ? (NUMERIC.includes(c.is) ? 'number' : 'said') : c.how === 'names' || c.how === 'picks' ? 'entity' : c.how === 'at' ? 'time' : c.how === 'by' ? 'by' : 'on', choices: picks.get(c.key), edit: me && ((edits && c.how !== 'by' && c.how !== 'at') || (propose && (c.fact || c.how === 'picks'))) ? { how: c.how, is: c.is, several: c.several, options: c.options && c.options.length <= SHOWS.choices ? c.options.map(o => o.name) : undefined, waits: !edits || undefined } : undefined }))],
      rows: list.map(u => ({ id: N(u.id), href: '/@' + u.handle, hashtag: '', h: u.handle, title: u.name, cells: [{ t: u.name, u: { handle: u.handle, name: u.name, cover: u.cover } }, ...open.map(c => cell(c, u))] })), more: found.length > SHOWS.rows ? (N(at) || 0) + SHOWS.rows : undefined, total, found: fits.length ? N((found[0] || {}).n) || 0 : undefined, asks: all || undefined, adds: edits || undefined };
  }
  const number$ = (c, v) => { const m = NUMERIC.includes(c.is) && /^\s*(-?\d{1,15}(?:\.\d+)?)/.exec(v.replace(/,/g, '')); return m ? N(m[1]) : null; }, shown = (c, v) => { const x = number$(c, v); return (x === null ? v.slice(0, 300) : x.toLocaleString('en-US', { maximumFractionDigits: 6 })) + (c.holds && x !== null ? ' ' + c.holds : ''); };
  // what a column of a long list can be narrowed to: what its lines say there, in the order of the list it is of, or the most said first
  async function choices(me, d, c) {
    const [sql, args] = said(`SELECT coalesce(nullif(n.name, ''), n.handle) AS name, count(DISTINCT u.id) AS n FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out JOIN mench.active_links v ON ${one(c)} JOIN mench.active_entities n ON n.id = v.entity_in WHERE ${await holds(me)} GROUP BY 1 ORDER BY 2 DESC LIMIT 60`, { lists: listsOf(d) });
    const rows = (await made('what ' + c.key + ' can be narrowed to: ' + sql + listsOf(d).join(), () => q(sql, args), { lasts: 300000 })).map(r => r.name), at = new Map((c.options || []).map((o, i) => [o.name, i])); return c.options ? rows.sort((a, b) => (at.get(a) ?? 1e6) - (at.get(b) ?? 1e6)) : rows.sort((a, b) => a.localeCompare(b));
  }
  async function count(me, d) { if (homes && await homes.is(d)) return homes.count(me); const lists = listsOf(d); if (!lists.length) return 0; const [sql, args] = said(`SELECT count(DISTINCT l.entity_out) AS n FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out WHERE ${await holds(me)}`, { lists }); return N((await made('how many a list holds: ' + sql + lists.join(), () => q(sql, args), { lasts: 60000 }))[0].n); }

  /* ---------- changed where it stands ---------- */
  const entity = async h => { const s = low(h), [u] = s ? await mench.entities(q, /^\d{1,18}$/.test(s) ? { id: s } : { named: s }, CARD + ', u.entity_creator AS creator') : []; return u || null; };
  /* What a cell says from now on: `to` is words, a number, a day or an address, whom it names (@Ottawa, or several), which of its choices, '1' for a list it stands in; and '' takes out what it says */
  async function set(site, me, d, { of, key, to }) {
    if (homes && await homes.is(d)) return homes.set(site, me, d, { of, key, to });
    if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); const u = await entity(of), [c] = (await columns(d.columns, listsOf(d))).filter(x => x.key === key); if (!u || !c || c.how === 'by' || c.how === 'at') throw new Say(Sx('SayThatIsNoLongerThere', "That is no longer there"));
    if (!(await mench.links(q, { entity_in: listsOf(d), entity_out: N(u.id), entity_type: INCLUDE, alone: true }, '1', '', 1)).length) throw new Say(Sx('SayThatIsNoLongerThere', "That is no longer there"));
    const words = String(to ?? '').replace(/\r/g, '').trim().slice(0, SHOWS.value), its = (await mench.links(q, { entity_out: N(u.id), entity_type: INCLUDE, alone: true, if: c.how === 'names' ? 'l.value = :tag' : 'l.entity_in = ANY(:near::bigint[])', given: c.how === 'names' ? { tag: c.key } : { near: c.how === 'picks' ? c.options.map(o => o.id) : [c.id] } }, 'l.id, l.entity_in, l.value, l.num, l.entity_type AS type', 'l.num, l.id')).filter(l => c.how !== 'says' || !/^@\d+$/.test(String(l.value || '')));
    const hides = await secret(); if (hides(OF(c.id))) throw new Refuse(Sx('SayThatIsPrivate', "That is private"));
    const picked = c.how !== 'picks' || !words ? [] : (c.several ? words.split(',') : [words]).map(s => { const o = c.options.find(x => [x.handle, x.name].some(n => low(n) === low(s))); if (!o) throw new Say(Sx('SayIsNoChoiceOf8ke5', "{} is no choice of {}", s.trim(), c.name)); return o; });
    if (!may(me, 'MayPlaceEntities')) {                       // somebody who may not says what it should say, and it waits for a yes
      if (!propose || !words || (!c.fact && c.how !== 'picks')) throw new Refuse(Sx('SayOnlyWhoeverMayChangeEntitiesDoesThat', "Only whoever may change {entities} does that"));
      const body = c.how === 'picks' ? { field: '@' + picked[0].handle, value: '' } : { field: '@' + c.handle, value: words }; const r = await propose(site, me, { do: 'propose', entity: u.handle, ...body }); return { ok: true, waits: r.waits, interactions: r.interactions };
    }
    let interactions = 0; const add = async (at, value) => { const r = await links.add(site, me, { of: String(at), side: 'under', who: '@' + u.handle, value }); interactions += r.interactions || 1; }, out = async l => { await links.out(site, me, String(l.id)); interactions++; };
    if (c.how === 'on') { if (words && !its.length) await add(c.id, ''); else if (!words) for (const l of its) await out(l); return { ok: true, interactions }; }
    if (c.how === 'picks') { for (const o of picked) if (!its.some(l => N(l.entity_in) === o.id)) await add(o.id, ''); for (const l of its) if (!picked.some(o => o.id === N(l.entity_in))) await out(l); return { ok: true, interactions }; }
    if (c.how === 'names') {
      const names = words.split(/[\s,]+/).filter(Boolean).map(s => (s[0] === '@' ? s : '@' + s)), to$ = []; for (const s of names) { const e = await entity(s); if (!e) throw new Say(Sx('SayThereIsNo0o05', "There is no {}", s)); to$.push(e); }
      for (const e of to$) if (!its.some(l => N(l.entity_in) === N(e.id))) await add(c.id, '@' + e.handle); for (const l of its) if (!to$.some(e => N(e.id) === N(l.entity_in))) await out(l); return { ok: true, interactions };
    }
    if (words && c.is && !fitsKind(c.is, words)) throw new Say(c.is === 'date' ? Sx('SayADayIsWrittenAs202701311v6x', "A day is written as 2027-01-31") : c.is === 'url' ? Sx('SayAnAddressBeginsWithHttps3mvi', "An address begins with https://") : Sx('SayThatIsNoNumber', "That is no number"));
    if (its.length > 1) throw new Say(Sx('SaySaysSeveralThingsAlreadyChangeItByHand14h2', "{} says several things already. Change it by hand", c.name));
    if (!words) { if (its[0]) await out(its[0]); } else if (its[0]) interactions += N(await links.set(site, me, { id: String(its[0].id), type: N(its[0].type), num: its[0].num === null ? '' : String(its[0].num), value: words }, N(u.id))) || 0; else await add(c.id, words);
    return { ok: true, interactions };
  }
  const fitsKind = (is, v) => (is === 'date' ? /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) : is === 'url' ? /^https?:\/\/\S+$/.test(v) : NUMERIC.includes(is) ? /^-?[\d,]+(\.\d+)?$/.test(v) : true);
  /** One more line: an entity by its handle, or a name for a new one, placed under the first list of it */
  async function add(site, me, d, who) { if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); const [list] = listsOf(d); return links.add(site, me, { of: String(list), side: 'under', who: String(who || '') }); }
  /** What the entities of a list say, the most said first: the fields, the facts that name another, and the lists of choices, each with how many say it */
  async function fields(me, list) {
    const u = await entity(list); if (!u) throw new Say(Sx('SayThereIsNo0o05', "There is no {}", String(list || '').slice(0, 80))); const d = { rows: [{ sign: '@', id: N(u.id) }], columns: [] }; if (homes && await homes.is(d)) return { list: { handle: u.handle, name: u.name, cover: u.cover }, ...await homes.fields(me) };
    const hides = await secret(), [sql, args] = said(`SELECT l.entity_out AS id FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out WHERE ${await holds(me)} ORDER BY ${UNDER('l')} LIMIT 400`, { lists: [N(u.id)] }), ids = (await q(sql, args)).map(r => N(r.id));      // (of the first of them: the rest say the same kinds of things)
    const its = ids.length ? await mench.links(q, { entity_out: ids, entity_in: { not: [N(u.id)] }, entity_type: INCLUDE, alone: true, by: '1, 2' }, `l.entity_in AS id, CASE WHEN l.value ~ '^@[0-9]+$' THEN substr(l.value, 2)::bigint END AS tie, count(DISTINCT l.entity_out) AS n, bool_or(coalesce(l.value, '') <> '') AS says`) : [], n = new Map(), plus = (id, k) => n.set(id, Math.min(ids.length, (n.get(id) || 0) + N(k)));
    for (const r of its) plus(N(r.tie) || N(r.id), r.n);
    const lists = its.filter(r => !N(r.tie) && !r.says).map(r => N(r.id)), over = lists.length ? await mench.links(q, { entity_out: lists, entity_in: mench.SOME, entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out') : []; for (const l of over) plus(N(l.entity_in), (its.find(r => N(r.id) === N(l.entity_out) && !N(r.tie)) || { n: 0 }).n);      // (what several of them stand under stands itself under what they are the choices of)
    const some = [...n].filter(([id, k]) => id !== N(u.id) && k >= Math.max(1, ids.length / 20) && !hides(OF(id))).sort((a, b) => b[1] - a[1]).slice(0, 60), cols = await columns(some.map(([id]) => ({ sign: '@', id, words: '' })), [N(u.id)]), choices$ = new Set(cols.flatMap(c => (c.options || []).map(o => o.id)));
    return { ok: true, list: { handle: u.handle, name: u.name, cover: u.cover }, total: await count(me, d), fields: cols.filter(c => c.how !== 'on' || (n.get(c.id) < ids.length && !choices$.has(c.id))).sort((a, b) => Number(a.how === 'on') - Number(b.how === 'on')).map(c => ({ handle: c.handle, name: c.name, how: c.how, n: n.get(c.id) })).slice(0, SHOWS.fields * 2) };      // (a list all of them stand in says nothing of any, and one that is a choice of a column stands there)
  }
  /** The entity that stands for the homes of whoever asks, by its handle, where they have any: what a new app can be a table of */
  const homesOf = async me => (homes && await homes.count(me).catch(() => 0) ? ((await mench.entities(q, { id: await homes.on() }, 'handle'))[0] || {}).handle : undefined);
  return { columns, page, count, set, add, fields, homesOf };
};
