// @ts-check
// https://mench.com/@4341 Interactions
// The one way to read what Mench holds, and to write on it. What Mench is, in full: https://mench.com/about
'use strict';
/* Mench holds entities, intents and the links between them, each written as an interaction. Every module asks for them here and writes them here, in the
   same few words; `node tools/interactions.js` says which file still asks the tables in words of its own, and interactions.test.js holds that no more do.

     const mench = require('./interactions');

   Reading. `q` asks the database (server.js), or is the `run` of a change under way (together.js). The first three give what stands today (the tables mench.active_entities,
   mench.active_intents and mench.active_links), the last all that ever happened (mench.interactions). Each gives the rows:

     mench.entities(q, where, what, order, limit)       mench.intents(…)       mench.links(…)       mench.interactions(…)
     mench.several(q, [['links', where, what], ['intents', where, what], …], order, limit)       → the rows of several questions, one after the other, asked at once
     mench.counts(q, { mine: ['intents', where], most: ['links', where, 'max(l.num)'], … })       → a number of each, all counted at one moment: how many there are, or what the third says

     what       the columns, as SQL says them: 'id, handle'. Left out: all of them. A table's own letter stands before a column where two tables meet:
                u an entity, p an intent, l a link, c an interaction. What names an entity is called so in every table: entity_type, entity_creator, and of an interaction entity_domain and entity_app too
     where      what each column is to be, all of it at once:
                  entity_type: 5     it is that                        entity_in: [5, 6]          it is one of these
                  value: SOME        it holds something               value: NONE                it holds nothing
                  num: { not: 5 }    it is not that, nor any of these: { not: [5, 6] }
                  id: { over: 5 }    more than; `from`, `under` and `upto` are the other three
                  value: { like: 'a%' }, { match: '^[0-9]' }, { unlike }, { unmatch }      a text by its form
                What is undefined or null finds nothing, as in SQL.
                  named: 'Ann'       by its handle or its hashtag, capitals aside; or one of these: ['Ann', 'Bo']
                  alone: true        a link, or an interaction, that ties two entities and no intent
                  with: { u: 'entity_out' }     who or what a link ties, read beside it: its columns are u.handle, in `what` and in `where`. 'u?': where there is one
                  with: { l2: { on: { entity_out: 'entity_in' }, entity_type: 4230, alone: true } }      the same of any table, by a letter of it and a number: each of its rows whose column
                                     `on` says is that column of one read before it, and of which the rest holds, said as it is here
                  newest: 2000       of those the lines of the table itself say, the newest 2000 alone: what is read beside it, `if` and `by` are asked of these. Or
                                     { most: 5, each: 'entity_in', order: 'l.num DESC', if: 'sql' }: so many for each one of a list, the first in an order of its own ('': in none), of those a rule holds of
                  if: 'sql'          a rule in SQL: what the lines above cannot say, or another module does (who may read: spaces.js, readers.js)
                  given: { me: 5 }   the values that `if`, `what` or `order` name as :me
                  by: 'l.entity_in'  one row for each of these, as GROUP BY has it; `having`: only those of which this rule holds
     order      as SQL says it: 'id DESC', UNDER('l') (listorder.js)
     limit      how many; [50, 100]: fifty, after the first hundred

   Writing. Nothing is changed or taken away: a change is a new interaction that says which one it replaces (`replaces`). One at a time, or a list in its order:

     mench.write(run, site, by, type, { entity_in, entity_out, intent_in, intent_out, num, value, replaces })       → the id of the interaction
     mench.writeAll(run, site, by, [{ type, … }, …])       → their ids
     mench.takeBack(run, site, by, id | [ids])       → how many links, entities or intents stand no more
     mench.facts(run, site, by, [{ type, entity_in, entity_out, intent_in, intent_out, num, value }, …])       → how many interactions that took. Facts, each a
                link of its own, as they are from now on: one that stands already is left alone (with `anew: true` it is written again, for the time it is said at),
                another value or number takes the place of the one before, and one with `off: true` is said no more. A fact is known by its type and what it ties; `{ num: true }`
                last where its number is a second entity, so that one stands for each
     mench.blank(run, by, [ids] | where)       what these interactions say is taken off them, because whoever it is about asked for it, and what stands by one of them is taken back: by that alone is
                anything taken off what was written. The interactions stay
     mench.entityOf({ handle, cover, name, bio })       → the value of an interaction that writes an entity */
const { REMOVAL } = require('./ids');
const SOME = Symbol('something'), NONE = Symbol('nothing');
const TABLE = /** @type {Record<string, string>} */ ({ u: 'active_entities', p: 'active_intents', l: 'active_links', c: 'interactions' }), NAME = /** @type {Record<string, string>} */ ({ u: 'handle', p: 'hashtag' });
const TEXT = new Set(['handle', 'hashtag', 'name', 'cover', 'bio', 'body', 'value']);
const THAN = /** @type {Record<string, string>} */ ({ over: '>', from: '>=', under: '<', upto: '<=', like: 'LIKE', unlike: 'NOT LIKE', match: '~', unmatch: '!~' });

// The types of link and interaction are said in the statement itself: the indexes that hold a few types alone are found by them
const KINDS = new Set(['entity_type']);
const kind = /** @param {any} v */ v => Number.isSafeInteger(v) ? ' = ' + v : Array.isArray(v) && v.length && v.length < 100 && v.every(Number.isSafeInteger) ? " = ANY('{" + v.join(',') + "}'::bigint[])" : '';
// A rule with an OR of its own is held together, so that what is asked beside it is asked of all of it
const whole = /** @param {string} v */ v => { let deep = 0; for (const [w] of v.matchAll(/[()]|\bOR\b/gi)) { if (w === '(') deep++; else if (w === ')') deep--; else if (!deep) return '(' + v + ')'; } return v; };
const LATER = new Set(['with', 'newest', 'if', 'given', 'by', 'having']);      // (what is no line of the table itself)
const cut = /** @param {Limit} [limit] */ limit => { const [n, after] = Array.isArray(limit) ? limit : [limit]; return (n === undefined || n === null ? '' : ' LIMIT ' + Math.floor(n)) + (after ? ' OFFSET ' + Math.floor(after) : ''); };
/** @typedef {number | [number, number] | null} Limit */
/** A question as the database is asked it: [the statement, what it is sent with]. `args`: what the ones before it are sent with, where several are asked at once
    @param {string} a @param {Record<string, any>} where @param {string} what @param {string} [order] @param {Limit} [limit] @param {any[]} [args] @returns {[string, any[]]} */
function asked(a, where, what, order = '', limit, args = []) {
  const before = args.length, put = /** @param {any} v */ v => '$' + args.push(v), table = /** @param {string} t */ t => 'mench.' + TABLE[t[0]] + ' ' + t, list = /** @param {string} k */ k => (TEXT.has(k.slice(k.indexOf('.') + 1)) ? '::text[]' : '::bigint[]'); let beside = '';
  /** @param {string} at @param {any} v @returns {string} */
  const is = (at, v) => KINDS.has(at.slice(at.lastIndexOf('.') + 1)) && kind(v) ? at + kind(v) : v === SOME ? at + ' IS NOT NULL' : v === NONE ? at + ' IS NULL' : Array.isArray(v) ? at + ' = ANY(' + put(v) + list(at) + ')'
    : v && typeof v === 'object' && !(v instanceof Date) ? Object.entries(v).map(([how, x]) => how !== 'not' ? at + ' ' + THAN[how] + ' ' + put(x) : Array.isArray(x) ? at + ' <> ALL(' + put(x) + list(at) + ')' : at + ' <> ' + put(x)).join(' AND ')
    : at + ' = ' + put(v);
  /** what is to hold of a table, one rule after another: of the one that is asked, or of one read beside it @param {string} a @param {Record<string, any>} where @returns {string[]} */
  const rules = (a, where) => Object.entries(where).flatMap(([k, v]) => {
    const own = k.lastIndexOf('.') + 1, t = own ? k.slice(0, own - 1) : a, key = k.slice(own), at = /** @param {string} x */ x => (/[.( ]/.test(x) ? x : a + '.' + x);
    if (key === 'with') { for (const [to, way] of Object.entries(v)) { const b = to.replace('?', ''), { on, ...more } = typeof way === 'string' ? { on: { id: way } } : way; beside += (to.endsWith('?') ? ' LEFT' : '') + ' JOIN ' + table(b) + ' ON ' + [...Object.entries(on || {}).map(([col, is]) => b + '.' + col + ' = ' + at(is)), ...rules(b, more)].join(' AND '); } return []; }
    if (key === 'alone') return v ? [t + '.intent_in IS NULL AND ' + t + '.intent_out IS NULL'] : [];
    if (key === 'named') return ['lower(' + t + '.' + NAME[t[0]] + ')' + (Array.isArray(v) ? ' = ANY(' + put(v.map(x => String(x).toLowerCase())) + '::text[])' : ' = ' + put(v === undefined || v === null ? null : String(v).toLowerCase()))];
    return key === 'if' ? [whole(v)] : LATER.has(key) ? [] : [is(t + '.' + key, v)];
  }), all = /** @param {string[]} list */ list => (list.length ? ' WHERE ' + list.join(' AND ') : '');
  let from = table(a), rest = where;
  if ((where.newest ?? null) !== null) {
    const { most, each, order, if: also } = typeof where.newest === 'object' ? where.newest : { most: where.newest }, own = /** @type {Record<string, any>} */ ({}); rest = {};
    for (const [k, v] of Object.entries(where)) if (k !== each) (LATER.has(k) || k.includes('.') ? rest : own)[k] = v;
    from = (each ? 'unnest(' + put([...new Set(where[each].map(TEXT.has(each) ? String : Number))]) + list(each) + ') AS every(id) CROSS JOIN LATERAL ' : '') + '(SELECT ' + a + '.* FROM ' + table(a) + all([...(each ? [a + '.' + each + ' = every.id'] : []), ...rules(a, own), ...(also ? [whole(also)] : [])])
      + (order === '' ? '' : ' ORDER BY ' + (order || a + '.id DESC')) + cut(most) + ') ' + a;
  }
  const hold = all(rules(a, rest)), sql = 'SELECT ' + what + ' FROM ' + from + beside + hold + (where.by ? ' GROUP BY ' + where.by : '') + (where.having ? ' HAVING ' + where.having : '') + (order ? ' ORDER BY ' + order : '') + cut(limit);
  if ((sql.match(/\$\d+/g) || []).length !== args.length - before) throw new Error('a rule of this question names a value by its number, which says another one here: ' + sql.slice(0, 300));
  const given = where.given || {}, put1 = /** @type {Record<string, string>} */ ({});
  return [where.given ? sql.replace(/(?<![:\w]):([a-z]\w*)/gi, (m, k) => (Object.hasOwn(given, k) ? put1[k] = put1[k] || put(given[k]) : m)) : sql, args];
}
/** @typedef {(q: Mench.Query, where?: Record<string, any>, what?: string, order?: string, limit?: Limit) => Promise<any[]>} Read */
/** @param {string} a @returns {Read} */
const read = a => (q, where = {}, what = '*', order = '', limit = undefined) => q(...asked(a, where, what, order, limit));
/** @typedef {['entities' | 'intents' | 'links' | 'interactions', Record<string, any>?, string?]} Question which table, where and what, as above */
const LETTER = { entities: 'u', intents: 'p', links: 'l', interactions: 'c' };
/** @param {Mench.Query} q @param {Question[]} of @param {string} [order] @param {Limit} [limit] @returns {Promise<any[]>} */
const several = (q, of, order = '', limit = undefined) => { const args = /** @type {any[]} */ ([]); return q(of.map(([t, where = {}, what = '*']) => asked(LETTER[t], where, what, '', null, args)[0]).join(' UNION ALL ') + (order ? ' ORDER BY ' + order : '') + cut(limit), args); };
/** @param {Mench.Query} q @param {Record<string, Question>} of @returns {Promise<Record<string, number>>} */
async function counts(q, of) {
  const args = /** @type {any[]} */ ([]), [r] = await q('SELECT ' + Object.entries(of).map(([k, [t, where = {}, what = 'count(*)']]) => '(' + asked(LETTER[t], where, what, '', null, args)[0] + ') AS "' + k + '"').join(', '), args);
  return Object.fromEntries(Object.keys(of).map(k => [k, Number(r && r[k]) || 0]));
}

/* ---------- writing ---------- */
const FIELDS = ['entity_in', 'entity_out', 'intent_in', 'intent_out', 'num', 'value', 'replaces'];
/** @typedef {{ entity_in?: any, entity_out?: any, intent_in?: any, intent_out?: any, num?: any, value?: any, replaces?: any }} Says what an interaction says beside its type */
/** @param {Mench.Query} run @param {Mench.Id} site @param {Mench.Id} by @param {Mench.Id} type @param {Says} [c] @returns {Promise<number>} */
async function write(run, site, by, type, c = {}) {
  const says = /** @type {Record<string, any>} */ (c), has = FIELDS.filter(k => says[k] !== undefined && says[k] !== null);
  const rows = await run('SELECT mench.append($1, $2, $3' + has.map((k, i) => ', p_' + k + ' => $' + (i + 4)).join('') + ') AS id', [site, by, type, ...has.map(k => says[k])]);
  return Number(rows && rows[0] && rows[0].id);
}
/** @param {Mench.Query} run @param {Mench.Id} site @param {Mench.Id} by @param {(Says & { type: Mench.Id })[]} list @returns {Promise<number[]>} */
async function writeAll(run, site, by, list) {
  if (!list.length) return [];
  const [r] = await run(`SELECT array_agg(y.id ORDER BY y.i) AS ids FROM (SELECT x.i, mench.append($1, $2, x.type, p_entity_in => x.entity_in, p_entity_out => x.entity_out, p_intent_in => x.intent_in, p_intent_out => x.intent_out, p_num => x.num, p_value => x.value, p_replaces => x.replaces) AS id
    FROM (SELECT * FROM jsonb_to_recordset($3::jsonb) AS r(i int, type bigint, entity_in bigint, entity_out bigint, intent_in bigint, intent_out bigint, num bigint, value text, replaces bigint) ORDER BY i) x) y`, [site, by, JSON.stringify(list.map((c, i) => ({ ...c, i })))]);
  return r.ids.map(Number);
}
/** @param {Mench.Query} run @param {Mench.Id} site @param {Mench.Id} by @param {Mench.Id | Mench.Id[]} ids @returns {Promise<number>} */
async function takeBack(run, site, by, ids) {
  const all = [...new Set((Array.isArray(ids) ? ids : [ids]).map(Number))].filter(Boolean).sort((a, b) => a - b);
  if (all.length === 1) await run(`SELECT mench.append($1, $2, ${REMOVAL}, p_replaces => $3) AS id`, [site, by, all[0]]);
  else if (all.length) await run(`SELECT count(mench.append($1, $2, ${REMOVAL}, p_replaces => x.id)) AS n FROM (SELECT unnest($3::bigint[]) AS id ORDER BY 1) x`, [site, by, all]);
  return all.length;
}
/** @param {Mench.Query} run @param {Mench.Id} by @param {Mench.Id[] | Record<string, any>} which their ids, or what holds of them, said as in a question */
async function blank(run, by, which) {
  const args = /** @type {any[]} */ ([by]), [list] = asked('c', Array.isArray(which) ? { id: which } : which, 'c.id', 'c.id', null, args);
  if (!Array.isArray(which) || which.length) await run(`SELECT count(mench.takedown(x.id, $1, ${REMOVAL})) FROM (${list}) x`, args);
}
const ENDS = ['entity_in', 'entity_out', 'intent_in', 'intent_out'];
/** @param {Mench.Query} run @param {Mench.Id} site @param {Mench.Id} by @param {(Says & { type: Mench.Id, off?: boolean, anew?: boolean })[]} list @param {{ num?: boolean }} [known] @returns {Promise<number>} */
async function facts(run, site, by, list, { num = false } = {}) {
  if (!list.length) return 0;
  const n = /** @param {any} v */ v => Number(v) || 0, text = /** @param {any} v */ v => String(v ?? ''), of = /** @param {any} c */ c => [c.type, ...ENDS.map(k => c[k]), num ? c.num : 0].map(n).join(), where = /** @type {Record<string, any>} */ ({ entity_type: [...new Set(list.map(c => n(c.type)))] });
  for (const k of ENDS) { const ids = [...new Set(list.map(c => n(/** @type {any} */ (c)[k])))]; if (!ids.some(Boolean)) where[k] = NONE; else if (ids.every(Boolean)) where[k] = ids; }
  const stands = /** @type {Map<string, any[]>} */ (new Map()), gone = /** @type {number[]} */ ([]), now = /** @type {any[]} */ ([]);
  for (const l of await read('l')(run, where, 'l.id, l.entity_type AS type, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num, l.value', 'l.id')) stands.set(of(l), [...(stands.get(of(l)) || []), l]);
  for (const { off, anew, ...c } of list) {
    const had = stands.get(of(c)) || [], last = had.pop(); stands.delete(of(c)); gone.push(...had.map(l => n(l.id)));      // (of two that say the same the newest stands)
    if (off) { if (last) gone.push(n(last.id)); } else if (anew || !last || text(last.value) !== text(c.value) || n(last.num) !== n(c.num)) now.push({ ...c, ...(last ? { replaces: n(last.id) } : {}) });
  }
  await takeBack(run, site, by, gone); await writeAll(run, site, by, now); return gone.length + now.length;
}
// An entity is read line by line: its handle, its picture, its name, and all that follows is its description
const line = /** @param {any} t */ t => String(t ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim();
/** @param {{ handle: string, cover?: any, name?: any, bio?: any }} u */
const entityOf = ({ handle, cover, name, bio }) => '@' + line(handle).replace(/^@/, '') + '\n' + line(cover) + '\n' + line(name) + (String(bio ?? '').trim() ? '\n' + String(bio).replace(/\r/g, '').trim() : '');

module.exports = { entities: read('u'), intents: read('p'), links: read('l'), interactions: read('c'), several, counts, asked, SOME, NONE, write, writeAll, takeBack, facts, blank, entityOf };
