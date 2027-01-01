// App 12518957 on mench.com: Fact Check (@FactCheck). The facts of the world, held against their source week after week. What Mench is, in full: https://mench.com/about
'use strict';
/* What Mench says of the places, the companies and the things everybody knows came from Wikidata, whose number for each stands under @Wikidata. There it goes on changing. So the work @JobCheckFacts goes round all of them, some at each turn
   (@FactsCheckedAtOnce), and asks Wikidata which were changed there since the round before. Of those it holds the facts that change with the years against what Wikidata says now: which those are, and what each is called there, is said by the skill
   #KnowWhatWikidataMeans. No AI model is asked anything.

     a number     goes by its day and not by its rank there, since a census of 2013 is often ranked above the number of 2025, and only one that says where it comes from is looked at. Where Mench says one of the older numbers that stand there, the newest takes its
                  place, in the name of the site: one that moved by more than @ShareANumberMayMove may be a slip, and waits for a yes. A number that came to Mench from somewhere else, or was typed by somebody, is left as it is, unless one of the last
                  two years is far from it: that waits for a yes
     the rest     who leads a company now, where it is on the web, in which league a team plays: each waits for a yes (12518957.js), with the page of Wikidata as where it says so. Somebody Mench does not know yet is proposed by name, unless the one
                  that stands there has that very name: Wikidata has two numbers for some
     what is over   is proposed to be taken off, where Wikidata says that it ended. What is only gone there is left: a page somebody emptied says nothing

   What Mench does not say is no matter of this: 12518957.fill.js.

   How far a round has come stands on @FactsChecked, said of @Wikidata: its number is the last link gone through, and what it says the day the round began. Each turn puts a new one in the place of the one before, so it can be said of every entity when
   it was last looked at (on). A round begins a week after the one before it did. */
const mench = require('../interactions'), together = require('../together'), outbound = require('../outbound'), facts = require('./5736774.facts');
const { idsOf } = require('../born'), { INCLUDE } = require('../ids');
const Sx = require('../say');
const N = Number, DAY = 86400000, FIELD = 'Wikidata', MARK = 'FactsChecked', ASK = 'https://query.wikidata.org/sparql', PAGE = 'https://www.wikidata.org/wiki/';
const MOST = require('../numbers')({ turn: 'FactsCheckedAtOnce', moves: 'ShareANumberMayMove', days: 'DaysBetweenTwoChecks' });
const KINDS = { number: 'a number is', one: 'one is', several: 'several are', address: 'an address is' };
const WORDS = require('../theirwords').of('KnowWhatWikidataMeans', { which: KINDS });
const PROP = /^P\d{1,6}$/, ITEM = /^Q\d{1,12}$/;

/* ---------- what needs neither Mench nor Wikidata ---------- */
/** What came back, line by line: [{ item: 'Q24639', prop: 'P1082', value: a number, a text or 'Q…', name, day, over, best: ranked above the rest, sourced: it says where it comes from }]. Pure @param {any} data */
function linesOf(data) {
  const tail = (/** @type {any} */ x) => (x && x.value !== undefined ? String(x.value) : ''), end = (/** @type {string} */ s) => s.slice(s.lastIndexOf('/') + 1), rows = (data && data.results && data.results.bindings) || [];
  return rows.map((/** @type {any} */ b) => ({ item: end(tail(b.i)), prop: end(tail(b.p)), value: b.v && b.v.type === 'uri' && /\/entity\/Q\d+$/.test(b.v.value) ? end(b.v.value) : tail(b.v), name: tail(b.l), day: tail(b.d).slice(0, 10), over: !!b.e, best: tail(b.b) === 'true', sourced: tail(b.w) === 'true' })).filter((/** @type {any} */ x) => ITEM.test(x.item) && PROP.test(x.prop) && x.value && !/^_:|\/\.well-known\/genid\//.test(x.value));
}
/** What a source says holds now, of all it says of one thing: what is over is left out, and so is the rest where it holds some of it above the rest. Pure @param {any[]} lines */
const holds = lines => { const now = lines.filter(x => !x.over), best = now.filter(x => x.best); return best.length ? best : now; };
/** What a number that says `was` would be now: { value, theirs: whether `was` is one of the older numbers there }, or null where nothing newer is known. Of several of one day it is the one that is ranked above the others. Pure
    @param {any[]} lines @param {number} was @param {number} today the time it is @returns {{ value: number, theirs: boolean } | null} */
function newer(lines, was, today) {
  const dated = lines.filter(x => !x.over && x.day && x.sourced && N(x.value) > 0).sort((a, b) => b.day.localeCompare(a.day)), last = dated.filter(x => x.day === dated[0].day), best = last.filter(x => x.best), one = new Set(last.map(x => N(x.value))).size === 1 ? last[0] : best.length === 1 ? best[0] : null;
  if (!one || last.some(x => N(x.value) === was)) return null; const theirs = lines.some(x => N(x.value) === was); return theirs || Date.parse(one.day) > today - 2 * 365 * DAY ? { value: N(one.value), theirs } : null;
}
/** How far a number moved, in percent of the larger of the two. Pure @param {number} was @param {number} now */
const movedBy = (was, now) => (was === now ? 0 : 100 * Math.abs(now - was) / Math.max(Math.abs(was), Math.abs(now)));
/** An address on the web, without what makes no difference. Pure @param {any} v */
const bare = v => String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/#?]+$/, '');

/* q, pool        the database
   site()         the home site, in whose name numbers are brought up to date
   propose(…)     what waits for a yes (12518957.js)
   ask            how Wikidata is asked (outbound.js) */
module.exports = ({ q, pool, site, propose, ask = outbound.call, moved = () => {}, now = Date.now, log = () => {} }) => {
  const sparql = async (/** @type {string} */ query) => { const r = await ask(ASK, { method: 'POST', form: { query }, headers: { accept: 'application/sparql-results+json', 'user-agent': 'Mench/1.0 (https://mench.com/about)' }, ms: 55000, most: 24 * 1024 * 1024 }); if (r.status !== 200 || !r.data) throw new Error('Wikidata did not answer (' + (r.status || 'no answer') + ')'); return r.data; };
  const markOf = async () => { const at = await idsOf(q, [FIELD, MARK]), field = N(at.wikidata) || 0, mark = N(at.factschecked) || 0, [l] = field && mark ? await mench.links(q, { entity_in: mark, entity_out: field, entity_type: INCLUDE, alone: true }, 'id, num, value', 'id DESC', 1) : []; return { field, mark, at: l ? { id: N(l.id), num: N(l.num) || 0, began: String(l.value || '') } : null }; };
  const day = (/** @type {number} */ t) => new Date(t).toISOString().slice(0, 10);
  // the day from which what was changed there matters: the one the round before began on, or the one the first of these numbers came in
  const sinceOf = async (/** @type {any} */ m, /** @type {string} */ began) => { const [was] = await mench.interactions(q, { entity_in: m.mark, entity_out: m.field, entity_type: INCLUDE, value: { under: began } }, 'max(c.value) AS day'); if (was && was.day) return was.day; const [first] = await mench.links(q, { with: { c: 'id' }, entity_in: m.field, entity_type: INCLUDE, alone: true }, 'min(c.time) AS at'); return first && first.at ? day(new Date(first.at).getTime()) : began; };

  /** One turn: what it did, in words, or nothing where there was nothing to do */
  async function turn({ by = false } = {}) {
    const m = await markOf(); if (!m.field || !m.mark) return ''; const today = day(now()); let began = m.at ? m.at.began : today, after = m.at ? m.at.num : 0;
    const next = () => mench.links(q, { entity_in: m.field, entity_type: INCLUDE, entity_out: mench.SOME, alone: true, num: { over: 0 }, id: { over: after } }, 'id, entity_out, num', 'id', MOST.turn); let rows = await next();
    if (!rows.length) { if (!by && now() - Date.parse(began) < MOST.days * DAY) return ''; began = today; after = 0; rows = await next(); if (!rows.length) return ''; }
    const since = await sinceOf(m, began), items = new Map(rows.map(r => ['Q' + r.num, N(r.entity_out)])), list = (/** @type {string[]} */ l) => l.map(x => 'wd:' + x).join(' ');
    const changed = linesItems(await sparql('SELECT ?i WHERE { VALUES ?i { ' + list([...items.keys()]) + ' } ?i schema:dateModified ?m FILTER(?m >= "' + since + 'T00:00:00Z"^^xsd:dateTime) }')).filter(x => items.has(x)), done = changed.length ? await hold(changed, items, m.field) : { numbers: 0, waits: 0 };
    await mench.write(q, site(), site(), INCLUDE, { entity_in: m.mark, entity_out: m.field, num: N(rows[rows.length - 1].id), value: began, replaces: m.at ? m.at.id : undefined });
    if (done.numbers || done.waits) { moved(); log(rows.length + ' entities looked at, ' + changed.length + ' changed at Wikidata since ' + since + ': ' + done.numbers + ' numbers brought up to date, ' + done.waits + ' changes wait for a yes'); }
    return done.numbers || done.waits ? Sx('SayNumbersWereBroughtUpToDateAndChangesWaitForA9tel', "{} numbers were brought up to date, and {} changes wait for a yes", done.numbers, done.waits) : '';
  }
  const linesItems = (/** @type {any} */ data) => ((data.results && data.results.bindings) || []).map((/** @type {any} */ b) => String(b.i.value).replace(/^.*\//, ''));

  /** What Mench says of these, held against what stands there now @param {string[]} changed @param {Map<string, number>} items @param {number} known the field that says the number of each */
  async function hold(changed, items, known) {
    const every = (/** @type {string} */ kind) => { try { return WORDS.all(kind); } catch (e) { return []; } };      // (somebody may have taken every line of a kind away)
    const of = Object.keys(KINDS).flatMap(kind => every(kind).map(w => ({ kind, id: w.id, prop: String(w.words).trim() }))).filter(w => PROP.test(w.prop)), ids = changed.map(x => N(items.get(x))), by = new Map(of.map(w => [w.id, w]));
    const said = of.length ? await mench.links(q, { entity_type: INCLUDE, alone: true, entity_out: ids, if: `((l.entity_in = ANY(:plain::bigint[]) AND l.value IS NOT NULL) OR (${facts.NAMES} AND l.value = ANY(:ties::text[])))`, given: { plain: of.filter(w => w.kind === 'number' || w.kind === 'address').map(w => w.id), ties: of.filter(w => w.kind === 'one' || w.kind === 'several').map(w => '@' + w.id) } }, 'id, entity_in, entity_out, value', 'id') : []; if (!said.length) return { numbers: 0, waits: 0 };
    const has = new Set(said.map(l => N(l.entity_out))), some = changed.filter(x => has.has(N(items.get(x)))), props = [...new Set(of.map(w => w.prop))], lines = /** @type {any[]} */ ([]);
    for (let i = 0; i < some.length; i += 80) lines.push(...linesOf(await sparql('SELECT ?i ?p ?v ?l ?d ?e ?b WHERE { VALUES ?i { ' + some.slice(i, i + 80).map(x => 'wd:' + x).join(' ') + ' } VALUES (?p ?ps) { ' + props.map(p => '(p:' + p + ' ps:' + p + ')').join(' ') + ' } ?i ?p ?s . ?s ?ps ?v ; wikibase:rank ?r . FILTER(?r != wikibase:DeprecatedRank) BIND(?r = wikibase:PreferredRank AS ?b) BIND(EXISTS { ?s prov:wasDerivedFrom ?f } AS ?w) OPTIONAL { ?s pq:P585 ?d } OPTIONAL { ?s pq:P582 ?e } OPTIONAL { ?v rdfs:label ?l FILTER(lang(?l) = "en") } }')));
    // who they name there, and whom Mench names: each by its number at Wikidata
    const named = [...new Set(said.filter(l => /^@\d+$/.test(l.value)).map(l => N(l.entity_in)))], there = [...new Set(lines.filter(x => ITEM.test(x.value)).map(x => N(x.value.slice(1))))];
    const [ours, called, theirs] = await Promise.all([named.length ? mench.links(q, { entity_in: known, entity_type: INCLUDE, alone: true, entity_out: named }, 'entity_out, num') : [], named.length ? mench.entities(q, { id: named }, 'id, name') : [], there.length ? mench.links(q, { entity_in: known, entity_type: INCLUDE, alone: true, num: there, entity_out: mench.SOME }, 'entity_out, num') : []]), itemOf = new Map(ours.map(l => [N(l.entity_out), 'Q' + l.num])), onMench = new Map(theirs.map(l => ['Q' + l.num, N(l.entity_out)])), nameOf = new Map(called.map(u => [N(u.id), String(u.name || '').toLowerCase()]));
    const numbers = /** @type {any[]} */ ([]), waits = /** @type {any[]} */ ([]);
    for (const item of some) for (const w of by.values()) {
      const id = N(items.get(item)), its = said.filter(l => N(l.entity_out) === id && (w.kind === 'number' || w.kind === 'address' ? N(l.entity_in) === w.id : l.value === '@' + w.id)), all = lines.filter(x => x.item === item && x.prop === w.prop), source = PAGE + item + '#' + w.prop; if (!its.length || !all.length) continue;
      if (w.kind === 'number') { const l = its[0], was = N(String(l.value).replace(/[\s,]/g, '')), is = its.length > 1 || !isFinite(was) ? null : newer(all, was, now()), little = !!is && movedBy(was, is.value) <= MOST.moves; if (!is || (little && !is.theirs)) continue; if (little) numbers.push({ type: INCLUDE, entity_in: w.id, entity_out: id, value: String(is.value), replaces: N(l.id) }); else waits.push({ of: id, under: w.id, value: String(is.value), instead: N(l.id), source }); continue; }
      const now$ = holds(all); if (w.kind === 'address') { const l = its[0]; if (its.length > 1 || !now$.length || all.some(x => bare(x.value) === bare(l.value) && !x.over)) continue; waits.push({ of: id, under: w.id, value: now$[0].value.replace(/^http:/, 'https:'), instead: N(l.id), source }); continue; }
      const gone = its.filter(l => { const at = itemOf.get(N(l.entity_in)), same = at ? all.filter(x => x.value === at) : []; return same.length > 0 && same.every(x => x.over); }), had = new Set(its.map(l => itemOf.get(N(l.entity_in))).filter(Boolean)), fresh = now$.filter((x, i) => ITEM.test(x.value) && !had.has(x.value) && now$.findIndex(y => y.value === x.value) === i);
      const as = (/** @type {any} */ x) => (onMench.has(x.value) ? { under: onMench.get(x.value), value: '@' + w.id } : x.name ? { under: w.id, value: x.name } : null);
      if (w.kind === 'one') { const l = its[0], at = itemOf.get(N(l.entity_in)), one = fresh.length === 1 && as(fresh[0]); if (its.length > 1 || !at || now$.some(x => x.value === at) || fresh.some(x => x.name.toLowerCase() === nameOf.get(N(l.entity_in)))) continue; if (one) waits.push({ of: id, ...one, instead: N(l.id), source }); else if (gone.length) waits.push({ of: id, under: 0, value: '', instead: N(l.id), source }); continue; }
      for (const l of gone) waits.push({ of: id, under: 0, value: '', instead: N(l.id), source }); for (const x of fresh) if (onMench.has(x.value) && onMench.get(x.value) !== id) waits.push({ of: id, ...as(x), source });
    }
    let n = 0; if (numbers.length || waits.length) await together(pool, async run => {
      const still = new Set((numbers.length ? await mench.links(run, { id: numbers.map(x => x.replaces) }, 'id') : []).map(l => N(l.id))); await mench.writeAll(run, site(), site(), numbers.filter(x => still.has(x.replaces)));      // (one that somebody changed meanwhile is theirs)
      n = (await propose(run, site(), site(), waits)).filter(Boolean).length;
    });
    return { numbers: numbers.length, waits: n };
  }
  /** When these were last held against Wikidata: the day of the turn that came past their number there. '' where none has @param {number} id @returns {Promise<string>} */
  async function on(id) {
    const m = await markOf(); if (!m.at) return ''; const [l] = await mench.links(q, { entity_in: m.field, entity_out: N(id), entity_type: INCLUDE, alone: true }, 'id', 'id', 1); if (!l) return '';
    const [r] = await mench.interactions(q, { entity_in: m.mark, entity_out: m.field, entity_type: INCLUDE, num: { from: N(l.id) }, ...(N(l.id) <= m.at.num ? { value: m.at.began } : { value: { under: m.at.began } }) }, 'c.time', 'c.value DESC, c.id', 1); return r ? day(new Date(r.time).getTime()) : '';
  }
  /** How far this round is, for whoever looks: { began, of: how many there are, done: how many of them it has come past } */
  async function far() { const m = await markOf(); if (!m.field) return null; const [[a], [b]] = await Promise.all([mench.links(q, { entity_in: m.field, entity_type: INCLUDE, alone: true, entity_out: mench.SOME }, 'count(*) AS n'), m.at ? mench.links(q, { entity_in: m.field, entity_type: INCLUDE, alone: true, entity_out: mench.SOME, id: { upto: m.at.num } }, 'count(*) AS n') : [{ n: 0 }]]); return { began: m.at ? m.at.began : '', of: N(a.n), done: N(b.n) }; }
  return { turn, hold, on, far };
};
Object.assign(module.exports, { linesOf, holds, newer, movedBy, bare });
