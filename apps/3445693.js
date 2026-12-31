// App 3445693 on mench.com: History (@history).
// Mench itself, one interaction after another, narrowed and ordered as its reader asks, and what it weighs (db/measure.js).
'use strict';
const mench = require('../interactions');
const { LISTED_INTENT: LISTED, ENTITY } = require('../ids');
const born = require('../born'), { SAYS } = require('../db/keep');
const Sx = require('../say');
const { may } = require('../rights'), { MARK } = require('./3541686.marks');      // (MARK: a member's own mark on a conversation)

// An interaction is live where it says how something stands today: the link it is, or what an entity or an intent says now, each a row of a cache. Every other one is archived,
// as Stats counts it (33292.js): an earlier version, what was removed, the removal itself, and the emails and texts of the earlier platform
const STANDS = ['active_links l WHERE l.id = c.id', 'active_entities u WHERE u.id = c.entity_in AND u.version = c.id', 'active_intents p WHERE p.id = c.intent_in AND p.version = c.id'].map(x => `EXISTS (SELECT 1 FROM mench.${x})`);
const STATE = { live: '(' + STANDS.join(' OR ') + ')', archived: STANDS.map(x => 'NOT ' + x).join(' AND ') };

module.exports = ({ INTERACTION_FIELD, LEGEND, LIMITS, SECRET_FIELDS, api, beat, hiddenValue, legend, limitedOf, loadSites,
  lookup, pool, privateFields, q, quiet, readable, slowPool, social, typesNow, under }) => {
  // A read through those two connections. Its lists stop after one page of rows, so where a database compiles its plans
  // first that costs more than it saves: each connection is told so once. A reader who has waited eight seconds for a
  // connection is told Mench is busy, and the queue does not grow without end.
  const lq = async (sql, args = []) => {
    const client = await slowPool.connect().catch(e => { throw Object.assign(new Error('Mench is busy: ' + e.message), { status: 503, say: Sx('SayMenchIsBusyJustNowTryAgainInAMoment0s5k', "{Mench} is busy just now. Try again in a moment") }); });
    try {
      if (!client.plain) { await client.query('SET jit = off').catch(() => {}); client.plain = true; }
      return (await client.query(sql, args)).rows;
    } finally { client.release(); }
  };
  // Two readings of all of Mench, for whoever may read the history (db/measure.js): `compare` and `measure`. Made on a connection of
  // its own with no time limit; what it said is kept until it is asked for again.
  const measures = require('../db/measure'), measured = {};
  function measureOf(name, again = false) {
    const m = measured[name] || (measured[name] = { at: null, took: 0, said: null, busy: null, error: '' });
    if (!m.busy && (again || !m.said)) m.busy = (async () => {
      const t = Date.now();
      try { const said = await measures.slowly(pool, measures[name]);
        Object.assign(m, { at: new Date().toISOString(), took: Date.now() - t, said, error: '' });
        console.log('[Mench] ' + name + ' in ' + Math.round(m.took / 1000) + ' s' + (name === 'compare' ? ', ' + said.interactions + ' interactions: ' + said.rows.map(x => x.cache + ' ' + x.same + ' of ' + x.held + ' the same' + (x.lacks || x.extra || x.differ ? ', ' + x.lacks + ' lacking, ' + x.extra + ' too many, ' + x.differ + ' different' : '')).join('; ') : ''));
      } catch (e) { m.error = quiet(e); } finally { m.busy = null; } })();
    return { reading: !!m.busy, at: m.at, took: m.took, ...m.said, error: m.error || undefined };
  }
  // The History app: Mench itself, one interaction after another, for whoever may read it (@MayReadHistory). On Mench @history sits under a
  // superpower, so anyone else is told the list is closed; they keep the numbers the page shows above it.
  // The address says what is asked for, with a name for each field of an interaction (Mench lists the fields under @Interactions):
  //   type= site= by= up= down= left= right=   the interaction's type, its domain, its creator, the entity up or down, the intent left or right
  //   app=                                     the app it was written through (its handle; 0 or none: the interactions that name no app)
  //   entity= intent=                              this entity up or down, this intent left or right: everything that names one of them
  //   kind=                                    entity, intent, link, or one of the four kinds of link (follows, views, mentions, ideas)
  //   not=                                     types to leave out, by id or handle, with commas between; an entity Mench lists types
  //                                            under (@HiddenLinks) stands for all of them, read from Mench when asked
  //   from= to=  state=live|archived  q=  id=    its time, whether it says how something stands today, words in its value, one interaction alone
  //   order=new|old|late|early|long            by id or by time, either way, or the longest values first
  // A batch is as long as Mench says a page is (@ItemsPerPage). `more` is where the next one starts and `before` asks
  // for it; `after` asks only for what was written since, which is how an open page stays current; `count=1` counts the list.
  // A private value, and anything under the email and phone fields, is only ever reported as hidden, here as everywhere.
  async function interactions(site, me, arg) {
    if (!may(me, 'MayReadHistory')) return { locked: true };
    for (const what of ['compare', 'measure']) if (arg(what)) return measureOf(what, arg(what) === 'again');
    const N = Number, one = /^\d{1,18}$/, { words, perPage: PER } = await legend();
    const asked = k => String(arg(k) ?? '').replace(/\0/g, '').trim();       // what the address says for k, without the one byte the database cannot hold
    const typeTree = await typesNow();
    const args = [], put = v => '$' + args.push(v), where = [], on = {}, missing = [];
    const SLOTS = `num_nonnulls(c.entity_in, c.entity_out, c.intent_in, c.intent_out)`, privates = [...SECRET_FIELDS, ...await privateFields()];
    // values no list shows (see hiddenValue), and the words of a limited intent and of its links: never matched, never shown here
    const HIDDEN = (of = put(privates)) => `((c.entity_type = ${Number(social.TYPE.follow)} AND coalesce(c.value, '') !~ '^@[0-9]+$') OR c.entity_type = ANY(${of}::bigint[]) OR (c.entity_in = ANY(${of}::bigint[]) AND c.entity_out IS NOT NULL) OR ${MARK('c.value')} OR (c.entity_type = ${LISTED} AND c.entity_out = ANY(${put(privates)}::bigint[])) OR EXISTS (SELECT 1 FROM mench.active_links lim WHERE lim.intent_in = coalesce(c.intent_in, c.intent_out) AND lim.entity_type = ANY(${put(LIMITS)}::bigint[])))`;

    // 1. what was asked for
    const kinds = new Map(typeTree.kinds.map(k => [k.key, k])), kind = asked('kind');
    const SHAPE = { entity: `(c.entity_in IS NOT NULL AND c.entity_out IS NULL AND c.intent_in IS NULL AND c.intent_out IS NULL)`,
      intent: `(c.intent_in IS NOT NULL AND c.entity_in IS NULL AND c.entity_out IS NULL AND c.intent_out IS NULL)`, link: `${SLOTS} >= 2` };
    if (Object.hasOwn(SHAPE, kind)) { where.push(SHAPE[kind]); on.kind = kind; }
    else if (kinds.has(kind)) { where.push(`${SLOTS} >= 2 AND c.entity_type = ANY(${put(kinds.get(kind).types.map(t => t.id))})`); on.kind = kind; }
    if (one.test(asked('type'))) { where.push(`c.entity_type = ${put(asked('type'))}`); on.type = N(asked('type')); }
    // types left out. Each name is a type of interaction, or an entity Mench lists types under, which then stands for every one of them
    const outs = [...new Set(asked('not').split(',').map(s => s.trim().replace(/^@/, '').slice(0, 120)).filter(Boolean))].slice(0, 12);
    if (outs.length) {
      const gone = new Set(), plain = new Set([LEGEND.entities, LEGEND.intents, LEGEND.removal]);
      on.not = [];
      for (const ref of outs) {
        const [u] = one.test(ref) ? await mench.entities(q, { id: ref }, 'id, handle, name') : await mench.entities(q, { named: ref }, 'id, handle, name');
        if (!u && !one.test(ref)) { missing.push('@' + ref); continue; }
        const id = u ? N(u.id) : N(ref), held = u && !typeTree.byId.has(id) && !plain.has(id) ? (await under(id)).map(x => x.id) : [];
        for (const t of [id, ...held]) gone.add(String(t));
        on.not.push({ ref, id, name: u ? u.name || u.handle : ref, types: held.length || undefined });
      }
      if (gone.size) where.push(`c.entity_type <> ALL(${put([...gone])}::bigint[])`);
    }
    // an entity is named by handle and an intent by hashtag; a number names one that was removed since, or the site 0 of the oldest interactions
    const find = async (v, sign) => {
      const s = v.replace(sign === '@' ? /^@/ : /^#/, '').slice(0, 120);
      if (!s) return undefined;
      const [x] = sign === '@' ? await mench.entities(q, { named: s }, 'id, handle AS name') : await mench.intents(q, { named: s }, 'id, hashtag AS name');
      return x ? { id: String(x.id), name: x.name } : one.test(s) ? { id: s, name: s } : (missing.push(sign + s), null);
    };
    // the app an interaction was written through: by its handle, or 0 for the interactions that name none (every interaction before then)
    const appField = await born.idOf(q, 'InteractionApp').catch(() => 0);
    if (/^(0|none)$/i.test(asked('app'))) { where.push('c.entity_app = 0'); on.app = '0'; }
    for (const [key, sign, sql] of [...(!/^(0|none)$/i.test(asked('app')) ? [['app', '@', x => `c.entity_app = ${x} AND c.entity_app <> 0`]] : []), ['by', '@', x => `c.entity_creator = ${x}`], ['site', '@', x => `c.entity_domain = ${x}`], ['up', '@', x => `c.entity_in = ${x}`], ['down', '@', x => `c.entity_out = ${x}`],
      ['left', '#', x => `c.intent_in = ${x}`], ['right', '#', x => `c.intent_out = ${x}`], ['entity', '@', x => `(c.entity_in = ${x} OR c.entity_out = ${x})`], ['intent', '#', x => `(c.intent_in = ${x} OR c.intent_out = ${x})`]]) {
      const x = await find(asked(key), sign);
      if (x) { where.push(sql(put(x.id))); on[key] = x.name; }
    }
    // a day alone is that day in UTC, and "to" takes in the whole day; an instant is taken as it is
    const when = (v, end) => {
      const s = asked(v), day = /^\d{4}-\d{2}-\d{2}$/.test(s);
      if (!day && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})$/.test(s)) return null;
      const t = Date.parse(day ? s + 'T00:00:00Z' : s);
      return Number.isFinite(t) ? new Date(day && end ? t + 86400000 : t) : null;
    };
    const from = when('from'), to = when('to', true);
    if (from) { where.push(`c.time >= ${put(from)}`); on.from = from.toISOString(); }
    if (to) { where.push(`c.time < ${put(to)}`); on.to = to.toISOString(); }
    const st = asked('state'); if (Object.hasOwn(STATE, st)) { where.push(STATE[st]); on.state = st; }
    const text = asked('q').slice(0, 80);
    if (text.length >= 3) {                                 // a value this list does not show is never matched
      // Everything one entity or one intent ever said is looked through. Elsewhere words are found in what stands today, by the indexes of the caches
      const like = put('%' + text.toLowerCase().replace(/[\\%_]/g, '\\$&') + '%'), one$ = ['entity', 'intent', 'up', 'down', 'left', 'right'].some(k => on[k] !== undefined), near = one$ ? '' : `to_tsquery('simple', ${put("'" + text.replace(/['\\\0]/g, ' ') + "':*")})`;
      where.push(`c.value IS NOT NULL AND ${HIDDEN()} IS NOT TRUE AND lower(c.value) LIKE ${like}` + (one$ ? '' : ` AND c.id = ANY(ARRAY(SELECT l.id FROM mench.active_links l WHERE ${SAYS('l')} AND lower(l.value) LIKE ${like}
        UNION ALL SELECT u.version FROM mench.active_entities u WHERE lower(u.handle) LIKE ${like} OR lower(coalesce(u.name, '')) LIKE ${like} OR to_tsvector('simple', coalesce(u.bio, '')) @@ ${near}
        UNION ALL SELECT p.version FROM mench.active_intents p WHERE lower(p.hashtag) LIKE ${like} OR to_tsvector('simple', coalesce(p.body, '')) @@ ${near}))`));
      on.q = text;
    }
    if (one.test(asked('id'))) { where.push(`c.id = ${put(asked('id'))}`); on.id = N(asked('id')); }
    // with dates set the list follows the time each interaction carries, so it is read along the same index that finds its days
    const want = ['new', 'old', 'late', 'early', 'long'].includes(asked('order')) ? asked('order') : 'new';
    const order = (from || to) && want === 'new' ? 'late' : (from || to) && want === 'old' ? 'early' : want;
    const ORDER = { new: 'c.id DESC', old: 'c.id', late: 'c.time DESC, c.id DESC', early: 'c.time, c.id', long: 'octet_length(c.value) DESC, c.id DESC' }[order];
    if (order === 'long') where.push('c.value IS NOT NULL');
    if (one.test(asked('at')) && (order === 'new' || order === 'old')) { where.push(`c.id ${order === 'new' ? '<=' : '>='} ${put(asked('at'))}`); on.at = N(asked('at')); }
    // The first batch also carries what the page is drawn with, all of it Mench's own. The fields of an interaction, in the
    // order @Interactions lists them and under their own names (a Mench that lists none gets every column under its plain
    // key). And for a list, what it can be narrowed to: the types that are not links (entities and intents in the order @nodes
    // lists them, then the interactions that only remove another), the four kinds of link with their types, and the sites.
    const offer = async res => {
      if (asked('before') || asked('after')) return res;
      const listed = (await under(LEGEND.interactions)).filter(x => INTERACTION_FIELD.has(x.id) || (appField && x.id === appField)).map(x => ({ key: INTERACTION_FIELD.get(x.id) || 'app', name: x.name, cover: x.cover, about: x.about }));
      res.fields = listed.length ? listed : [...INTERACTION_FIELD.values()].map(key => ({ key, name: key, cover: '', about: '' }));
      if (on.id !== undefined) return res;
      const nodes = (await under(LEGEND.nodes)).map(x => x.id), place = id => { const i = nodes.indexOf(id); return i < 0 ? nodes.length : i; };
      const word = (key, id, w) => ({ key, id, name: words[w] ? words[w].name : w, cover: words[w] ? words[w].cover : '', about: words[w] ? words[w].about : '' });
      res.nodes = [...[word('entity', LEGEND.entities, 'entities'), word('intent', LEGEND.intents, 'intents')].sort((a, b) => place(a.id) - place(b.id)), word('removal', LEGEND.removal, 'removal')];
      res.kinds = typeTree.kinds.map(k => ({ key: k.key, name: k.name, cover: k.cover, about: k.about, types: k.types.map(t => ({ id: t.id, name: t.name, mark: t.prefix === null ? '' : t.prefix + t.sign })) }));
      res.sites = (await loadSites()).map(s => ({ handle: s.handle, name: s.name || s.handle })).sort((a, b) => a.name.localeCompare(b.name));
      // and the lists of types Mench keeps, each of which can be left out as one: today the types it hides (@HiddenLinks)
      const hid = words.hiddenlinks, held = hid ? (await under(hid.id)).map(x => x.id) : [];
      res.lists = held.length ? [{ id: hid.id, name: hid.name, cover: hid.cover, about: hid.about, types: held }] : [];
      return res;
    };
    if (asked('count')) {
      if (missing.length) return { total: 0 };
      if (where.length > (on.state ? 1 : 0)) return { total: N((await lq(`SELECT count(*) AS n FROM mench.interactions c WHERE ${where.join(' AND ')}`, args))[0].n) };
      const all = await api.numbers(), live = N(all.entities) + N(all.intents) + N(all.links); return { total: !on.state ? all.interactions : on.state === 'live' ? live : N(all.interactions) - live };      // (counted already)
    }
    if (missing.length) return offer({ rows: [], more: null, on, order, missing });

    // 2. where this batch starts: after the last interaction of the batch before it, in whichever order is being read
    const cur = /^(\d{1,18})(?:\.(\d{1,18}))?$/.exec(asked('before')), less = order === 'old' || order === 'early' ? '>' : '<';
    if (cur && (order === 'new' || order === 'old')) where.push(`c.id ${less} ${put(cur[1])}`);
    else if (cur && cur[2] && order === 'long') where.push(`(octet_length(c.value), c.id) < (${put(Math.min(N(cur[1]), 2147483647))}::int, ${put(cur[2])}::bigint)`);
    else if (cur && cur[2]) where.push(`(c.time, c.id) ${less} ('epoch'::timestamptz + ${put(cur[1])}::bigint * interval '1 microsecond', ${put(cur[2])}::bigint)`);
    if (one.test(asked('after'))) where.push(`c.id > ${put(asked('after'))}`);       // only what was written since

    // 3. which interactions make the batch, then everything about those and no others
    const picked = await lq(`SELECT c.id, (extract(epoch FROM c.time) * 1000000)::bigint AS us, coalesce(octet_length(c.value), 0) AS size
      FROM mench.interactions c${where.length ? ' WHERE ' + where.join(' AND ') : ''} ORDER BY ${ORDER} LIMIT ${PER + 1}`, args);
    const last = picked[PER - 1], more = picked.length > PER ? (order === 'new' || order === 'old' ? String(last.id) : (order === 'long' ? last.size : last.us) + '.' + last.id) : null;
    const whole = on.id !== undefined, CUT = whole ? 20000 : 1200;
    const rows = picked.length ? await lq(`SELECT c.id, (extract(epoch FROM c.time) * 1000000)::bigint AS us, c.entity_domain AS domain, c.entity_creator AS creator, c.entity_type AS type, c.entity_in, c.entity_out, c.intent_in, c.intent_out, c.num, c.replaces, c.entity_app AS app,
        left(c.value, ${CUT + 1}) AS value, CASE WHEN c.entity_type = ${ENTITY} THEN mench.by_name(left(c.value, ${CUT})) END AS read, (c.value IS NULL) AS empty, coalesce(octet_length(c.value), 0) AS size,
        b.id AS before, (SELECT min(v.id) FROM mench.interactions v WHERE v.replaces = c.id) AS replaced_by${whole ? `,
        (SELECT min(n.id) FROM mench.interactions n WHERE n.id > c.id) AS next` : ''}
      FROM unnest($1::bigint[]) WITH ORDINALITY x(id, place) JOIN mench.interactions c ON c.id = x.id
      LEFT JOIN LATERAL (SELECT p.id FROM mench.interactions p WHERE p.id < c.id ORDER BY p.id DESC LIMIT 1) b ON true
      ORDER BY x.place`, [picked.slice(0, PER).map(r => r.id)]) : [];
    // names for every id the batch shows, and for the references inside the intents among them
    const shape = r => r.entity_in === null && r.entity_out === null && r.intent_in === null && r.intent_out === null ? 'removal'
      : r.entity_out === null && r.intent_out === null && (r.entity_in === null) !== (r.intent_in === null) ? (r.entity_in !== null ? 'entity' : 'intent') : 'link';
    const uids = new Set(), pids = new Set();
    for (const r of rows) {
      for (const k of ['domain', 'creator', 'type', 'entity_in', 'entity_out']) if (r[k] !== null) uids.add(String(r[k]));
      if (N(r.app)) uids.add(String(r.app));
      for (const k of ['intent_in', 'intent_out']) if (r[k] !== null) pids.add(String(r[k]));
    }
    const limited = await limitedOf(rows.map(r => r.intent_in ?? r.intent_out)), shut = r => hiddenValue(r) || limited.has(String(r.intent_in ?? r.intent_out));
    const tied = r => shape(r) === 'link' && /^@\d+$/.test(r.value || '');      // a link whose value is one entity, by its number: it is said by the handle that entity has today
    const bodies = rows.filter(r => (shape(r) === 'intent' || tied(r)) && r.value && !shut(r)).map(r => r.value);
    const names = await lookup([...bodies, ...[...pids].map(id => '#' + id)], [...uids]), entities = {}, intents = {}, types = {}, gone = Object.fromEntries(names.was);      // gone: the last name of what was removed since, by its sign and its id
    for (const id of uids) { const u = names.un.get(N(id)); if (u) entities[id] = [u.handle, u.name || '', u.cover || '']; }
    for (const id of pids) { const tag = names.pn.get(N(id)); if (tag) intents[id] = tag; }
    for (const r of rows) {
      if (types[r.type]) continue;
      const t = typeTree.byId.get(N(r.type)), u = names.un.get(N(r.type));
      types[r.type] = t ? { name: t.name, mark: t.prefix === null ? '' : t.prefix + t.sign, icon: t.icon, kind: t.kind } : { name: u ? u.name || u.handle : '', mark: '', icon: u ? u.cover || '' : '', kind: '' };
    }
    const n = v => v === null ? null : N(v);
    const out = rows.map(r => {
      const is = shape(r), hid = shut(r), value = hid || r.value === null ? undefined : r.value.slice(0, CUT);
      const body = is === 'intent' && value !== undefined && value.includes('\n') ? readable(value.slice(value.indexOf('\n') + 1), names) : value !== undefined && tied(r) ? readable(value, names) : null;
      return { id: N(r.id), us: String(r.us), is, site: n(r.domain), by: n(r.creator), app: N(r.app) || 0, type: N(r.type), ui: n(r.entity_in), uo: n(r.entity_out), pi: n(r.intent_in), po: n(r.intent_out),
        num: r.num === null ? null : String(r.num), replaces: n(r.replaces), replacedBy: n(r.replaced_by), before: n(r.before), next: whole ? n(r.next) : undefined, size: N(r.size),
        value, cut: value !== undefined && r.value.length > CUT || undefined, hidden: hid || undefined, empty: r.empty && is !== 'removal' && is !== 'link' || undefined,
        title: body ? body.title.slice(0, 200) : undefined, text: body ? body.text.slice(0, 280) : value !== undefined && r.read && r.read !== value ? r.read : undefined };      // (text: of an entity whose description names others by number, all it says with the names of today)
    });
    return offer({ rows: out, more, on, order, entities, intents, types, gone, tip: Math.max(N(beat.last) || 0, ...out.map(r => r.id)) });
  }
  return { interactions };
};
module.exports.STATE = STATE;
