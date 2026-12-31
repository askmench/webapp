// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). The law of short-term rentals in the USA and Canada, and the app of each place in it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Every rule is an intent, and Mench holds all of them. Nothing of a law is said here: this file reads the intents that reference @GenieLaw and says how they stand to each other.

     a rule       its title is what to do, its second line when, and after an empty line why and how. Then lines that open with an entity: @LawCitation the section it stands on, @LawValue what it comes to,
                  @LawPage the official text, @LawChecked when that was read, then who enforces it (an entity under @LawAuthorities), @Skill, @GenieLaw, the app of its region and its place.
                  Last, +#AnAnswer: the way it settles its question
     a law        an intent that leads to its rules: an act, or a chapter of a code. So does the intent of a city, which leads to the city's own rules
     a place      an intent with a line @AppLaw @ThePlace leads to its laws and its cities, and says the page of its app (apps/7938657.js). The one with @AppLaw alone leads to the countries, which lead to their states or provinces
     to compare   the first of all leads, besides, to the subjects, each to the questions it holds, each question to the answers there are. Every rule stands under one answer, so two places are alike where they stand under
                  the same one. Beside each question stands why there is such a law at all. A question that references @GenieAI is one an answer to a guest could get wrong

   Only what whoever runs Mench, or the site itself, was the last to write counts as law here: anybody may write an intent that names @GenieLaw.

   What holds somewhere is what its own place says, what the country says, and what the city says where it has rules: `over` hands them out in that order, and the page says of each rule whose it is.

   A question is answered by the member's own AI model (the feature @GenieLawAnswers), from the rules and nothing else: they are put before the model with what somebody asked, and the answer names those it rests on.
   Without a model the same rules are found by their words. Genie AI is told the rules of the place a home stands in the same way (`toldFor`), so that no answer to a guest breaks one. */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const mench = require('../interactions'), Mench = require('../engine/mench.js'), { MENTION } = require('../ids');
const N = Number, low = v => String(v || '').trim().toLowerCase(), bare = v => low(v).replace(/^[@#]/, ''), flat = v => low(v).normalize('NFD').replace(/\p{M}/gu, '');
const MOST = require('../numbers')({ ask: 'CharactersOfAQuestionOnTheLaw', rules: 'RulesPutBeforeAModel', turns: 'TurnsOfATalkOnTheLaw', told: 'RulesGenieIsToldOfAPlace' });
const skill = require('../skills').reads({ AnswerAQuestionOnTheLaw: { both: true, needs: 'where, rules, asked', may: 'today', lists: { 'turns?': 'who, words' }, holds: ['"answer"', '"rules"'] } });
const FIELDS = { lawcitation: 'cite', lawvalue: 'value', lawpage: 'url', lawchecked: 'read', applaw: 'law', apppage: 'app' };      // what a line says, by the handle its first entity was born with
const BORN = ['GenieLaw', 'LawAuthorities', 'Skill', 'GenieAI', 'ISOCode', ...Object.keys(FIELDS)], LOOK = 20000, FEATURE = 'GenieLawAnswers';

/* ---------- pure ---------- */
/** An intent of the law, from its words as Mench keeps them (references by number): { title, when, says, kids, up, ents, cite, value, url, read, law, app } @param {any} body @param {Map<number, string>} fields an entity's number → what its line says */
function readLaw(body, fields) {
  /** @type {any} */ const out = { kids: [], up: 0, ents: [] }, words = []; let refs = false;
  for (const ln of Mench.tokenize(String(body || ''))) {
    const named$ = ln.segs.filter(s => s.ref), first = ln.segs.find(s => s.ref || (s.text || '').trim());
    if (!first || !first.ref) { if (!refs) words.push(ln.raw.trim()); continue; } refs = true;
    const id = N(first.name), field = first.sign === '@' && !first.prefix ? fields.get(id) : '';
    if (field === 'law') out.law = N((named$[1] || {}).name) || 0; else if (field === 'app') out.app = N((named$[1] || {}).name) || 0; else if (field) out[field] = ln.raw.slice(first.start + 1 + String(first.name).length).trim();
    else if (first.sign === '#') { if (first.prefix === '+') out.up = id; else if (!first.prefix) out.kids.push(id); } else if (!first.prefix) out.ents.push(id);
  }
  const gap = words.indexOf(''); return { ...out, title: words[0] || '', when: (gap < 0 ? words.slice(1) : words.slice(1, gap)).join(' '), says: gap < 0 ? '' : words.slice(gap).join('\n').trim() };
}
// a word without its ending, and spelled one way whichever side of the border it comes from: license as licence, neighbor as neighbour
const WORD = /[\p{L}\p{N}]+/gu, stem = w => w.replace(/ies$/, 'y').replace(/(\w{2}[^s])s$/, '$1').replace(/^(\w{3,}?)(?:ing|ed|e)$/, '$1').replace(/nc$/, 'ns').replace(/^(\w{3,})our$/, '$1or'), stems = text => (flat(text).match(WORD) || []).map(stem), undot = v => String(v || '').replace(/\b([A-Z])\.\s?([A-Z])\b\.?/g, '$1$2'), wordsOf = text => flat(undot(text)).match(WORD) || [];
const bags = new WeakMap(), bagOf = r => { let b = bags.get(r); if (!b) bags.set(r, b = [r.title, r.asks, r.says + ' ' + (r.value || '')].map(t => new Set(stems(t)))); return b; };
/** Rules in the order they fit what was asked: how many of its words the title, the question it settles and its text hold, a title counting most, and a word the more the fewer rules say it, so that the small words of a
    language, and what every rule speaks of, count for nothing. `share`: only those that fit at least so much of what the first one does; `all`: the rules a word is weighed by, more than the ones to choose from.
    Pure @param {any[]} rules @param {string} asked @param {number} share @param {any[]} all */
function ranked(rules, asked, share = 0, all = rules) {
  const words = [...new Set(stems(asked))]; if (!words.length || !rules.length) return [];
  const worth = new Map(words.map(w => { const n = all.filter(r => bagOf(r).some(x => x.has(w))).length; return [w, n ? Math.log(all.length / n) : 0]; }));
  const fit = rules.map((r, i) => { const [title, asks, says] = bagOf(r); return [r, i, words.reduce((n, w) => n + worth.get(w) * ((title.has(w) ? 3 : 0) + (asks.has(w) ? 2 : 0) + (says.has(w) ? 1 : 0)), 0)]; }).filter(x => x[2] > 1.5).sort((a, b) => b[2] - a[2] || a[1] - b[1]); return fit.filter(x => x[2] >= share * fit[0][2]).map(x => x[0]);
}
/* A place, or a city in one, stands here as { p, city }: the place with what is above it (p.above), and the city's number, 0 for the place itself */
const up = p => { const out = []; for (let a = p; a; a = a.above) out.push(a); return out; }, lies = (a, b) => !b.city && up(a.p).includes(b.p) && (!!a.city || a.p !== b.p);
/** The names in brackets behind another one: "Los Angeles (LA)", "(Manhattan, Brooklyn and the Bronx)". Pure @param {string} text */
const besides = text => [...text.matchAll(/\(([^()]{2,120})\)/g)].flatMap(m => m[1].split(/,| and /)).map(x => x.trim().replace(/^the /i, '')).filter(Boolean);
/** Which places some words name, { places: [{ p, city }], rest: the words that name none }: each place once, and none that is only where another one of them lies. Pure
    The longest name holds, so West Virginia is not Virginia. A short one that is `loud` counts where it is written in capitals alone, as BC is, or ON. What follows at once says where the place lies: Vancouver, WA is not the
    one in British Columbia, and Washington, DC is no state. A name several have (LA, CA) is the one in the place the words are said in; else all of them, a state before a country
    @param {{ words: string[], loud: boolean, at: { p: any, city: number } }[]} calls every way each of them is called @param {string} text @param {any} inside the place the words are said in */
function namedIn(calls, text, inside = null) {
  const plain = undot(text), raw = plain.match(WORD) || [], words = raw.map(flat), loud = plain !== plain.toUpperCase(), found = [], out = inside ? [inside] : [];
  for (let i = 0; i < words.length; i++) {
    const fit = calls.filter(c => c.words.every((w, k) => words[i + k] === w) && (!c.loud || (loud && raw[i] === raw[i].toUpperCase()))), long = Math.max(0, ...fit.map(c => c.words.length)); if (!long) continue;
    const of = fit.filter(c => c.words.length === long); found.push({ from: i, to: i + long, loud: of.every(c => c.loud), of: of.map(c => c.at) }); i += long - 1;
  }
  found.forEach((f, n) => {
    const next = found[n + 1] && found[n + 1].from === f.to ? found[n + 1] : null, before = n && found[n - 1].to === f.from ? found[n - 1] : null, where = next ? next.of.filter(b => !b.city) : [];
    if (where.length && (f.of.some(a => a.city) || (next.loud && !f.loud))) f.of = f.of.filter(a => where.some(b => lies(a, b)));
    if (before && before.of.some(a => f.of.some(b => lies(a, b)))) { f.of = []; return; }      // it says where the one before it lies
    const near = inside ? f.of.filter(a => up(a.p).includes(inside.p)) : []; if (near.length) f.of = near; else if (f.of.some(a => a.p.above)) f.of = f.of.filter(a => a.p.above);
    out.push(...f.of);
  });
  return { places: out.filter((a, i) => !out.some((b, k) => (k < i && b.p === a.p && b.city === a.city) || lies(b, a))), rest: raw.filter((_, i) => !found.some(f => i >= f.from && i < f.to)).join(' ') };
}
/** What two places say of each question: [{ question, a: [rules], b: [rules], same }], those that differ first. Pure @param {any[]} questions @param {any[]} a @param {any[]} b */
const between = (questions, a, b) => questions.map(x => { const of = list => list.filter(r => r.question === x.id), one = of(a), two = of(b), key = list => list.map(r => r.answer).sort().join(); return { ...x, a: one, b: two, same: !!one.length && key(one) === key(two) }; }).filter(x => x.a.length || x.b.length)
  .sort((x, y) => N(x.same) - N(y.same) || N(!(x.a.length && x.b.length)) - N(!(y.a.length && y.b.length)));
/** One rule as a model is told it. Pure @param {any} r */
const tell = r => `#${r.hashtag} [${r.where}${r.cite ? '; ' + r.cite : ''}] ${r.title}. ${String(r.says || '').replace(/\s+/g, ' ')}${r.value ? ' (' + r.value + ')' : ''}`;
/** What a model answered: { answer, rules } from the JSON it was asked for, or its words as they are. Pure @param {any} text @param {any[]} rules */
function answered(text, rules) {
  const t = String(text || ''), m = /\{[\s\S]*\}/.exec(t); let got = null; try { got = m ? JSON.parse(m[0]) : null; } catch { got = null; }
  const words = got && typeof got.answer === 'string' ? got.answer : t.replace(/```\w*/g, ''), known = new Map(rules.map(r => [low(r.hashtag), r])), tags = [...(got && Array.isArray(got.rules) ? got.rules : []), ...(words.match(/#[A-Za-z0-9]+/g) || [])].map(bare);
  return { answer: words.replace(/\s*[([]?#[A-Za-z0-9]+[)\]]?/g, '').trim(), rules: [...new Set(tags)].map(h => known.get(h)).filter(Boolean) };
}

/** @param {any} at q: asks the database; born; byWhom: whose word on the law counts; ai: the models of the members; Say, Refuse; log */
module.exports = ({ q, born, byWhom, ai, pub, log = () => {} }) => {
  const EMPTY = { nodes: new Map(), rules: [], places: new Map(), root: null, subjects: [], questions: [], answers: new Map(), names: new Map(), calls: [], lands: [], mark: '' };
  /** @type {any} */ const held = { at: 0, of: EMPTY, run: null };
  /* What Mench holds of the law, read whole and kept: again as soon as one of its intents changed, which is looked at every few seconds behind whoever asks */
  async function read() {
    const ids = await born.idsOf(q, BORN), at = h => N(ids[low(h)]) || 0, law = at('GenieLaw'); if (!law || !at('LawCitation')) return EMPTY;
    const its = `p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_in = ${law} AND l.type = ${MENTION} AND l.entity_out IS NULL AND l.intent_out IS NULL)`;
    const [m] = await mench.intents(q, { if: its }, 'count(*) AS n, max(p.version) AS v'), mark = m.n + ':' + m.v; if (held.of.mark === mark) return held.of;
    const fields = new Map(Object.entries(FIELDS).map(([h, what]) => [at(h), what])), hands = new Set((await byWhom()).map(N)), nodes = new Map();
    for (const r of await mench.intents(q, { with: { c: 'version' }, body: mench.SOME, if: its }, 'p.id, p.hashtag, p.body, p.creator, c.entity_creator AS hand')) if (hands.has(N(r.creator)) && hands.has(N(r.hand))) nodes.set(N(r.id), { id: N(r.id), hashtag: r.hashtag, ...readLaw(r.body, fields) });
    const all = [...nodes.values()], root = all.find(x => x.law === 0) || null, lists = at('LawAuthorities') ? new Set((await mench.links(q, { entity_in: at('LawAuthorities'), type: pub.INCLUDE, alone: true }, 'entity_out')).map(l => N(l.entity_out))) : new Set();
    const apps = new Set(all.map(x => x.app).filter(Boolean)), odd = new Set([law, at('Skill'), ...apps]), kids = x => x.kids.map(id => nodes.get(id)).filter(Boolean);
    // the subjects, their questions and answers: what the first of all leads to and is no place
    const subjects = [], answers = new Map(), questions = [];
    for (const top of root ? kids(root).filter(x => x.law === undefined) : []) for (const s of kids(top)) { subjects.push(s); s.questions = kids(s).map(x => { const x$ = { id: x.id, hashtag: x.hashtag, title: x.title, when: x.when, why: x.says.replace(/^[^:]{0,60}:\s*/, ''), subject: s.id, guests: x.ents.includes(at('GenieAI')), answers: kids(x) }; for (const a of x$.answers) answers.set(a.id, { answer: a, question: x$ }); questions.push(x$); return x$; }); }
    // each place with its laws, its cities and what stands above it
    const places = new Map(), rules = [];
    const under = (x, above) => {
      const p = { id: x.law, node: x, app: x.app, above, laws: [], cities: [], below: [], rules: [] }; places.set(x.law, p);
      for (const k of kids(x)) {
        if (k.law) { p.below.push(under(k, p)); continue; } const its$ = kids(k).filter(r => r.cite !== undefined), place = k.ents.find(e => !odd.has(e) && !lists.has(e)) || p.id, city = place !== p.id, law$ = { id: k.id, hashtag: k.hashtag, title: k.title, when: k.when, place, rules: its$ };
        for (const r of its$) { const a = answers.get(r.up); Object.assign(r, { place, city, of: p.id, who: r.ents.filter(e => lists.has(e)), answer: r.up, question: a ? a.question.id : 0, asks: a ? a.question.title : '' }); rules.push(r); }
        if (city) p.cities.push(law$); else { p.laws.push(law$); p.rules.push(...its$); }
      }
      return p;
    };
    const lands = root ? kids(root).filter(x => x.law).map(x => under(x, null)) : [];
    const named$ = [...new Set([...places.keys(), ...apps, ...lists, ...rules.map(r => r.place)])], names = new Map((named$.length ? await mench.entities(q, { id: named$ }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }]));
    // what each place and each city is called: its name, the letters ISO has for it (CA-BC, of which the last part is said), and what stands in brackets in its intent
    const calls = [], codes = new Map(), nameOf = id => (names.get(id) || {}).name || '', call = (at, name, loud = /^[A-Z]{2}$/.test(name)) => { const words = wordsOf(name); if (words.length && !calls.some(c => c.at === at && c.words.join() === words.join())) calls.push({ words, loud, at }); };
    for (const l of places.size && at('ISOCode') ? await mench.links(q, { type: pub.INCLUDE, entity_in: at('ISOCode'), entity_out: [...places.keys()], alone: true, value: mench.SOME }, 'entity_out, value') : []) codes.set(N(l.entity_out), l.value.split(',').map(c => c.trim().split('-').pop()));
    for (const p of places.values()) {
      const at$ = { p, city: 0 }, short = codes.get(p.id) || []; for (const name of [nameOf(p.id), ...nameOf(p.id).split(' and '), ...besides(p.node.title)]) call(at$, name); for (const c of short) call(at$, c, true);
      // New York City is New York as well, where its state is said behind it
      for (const c of p.cities) { const in$ = { p, city: c.place }, base = nameOf(c.place).replace(/ City$/, ''); for (const name of [nameOf(c.place), ...besides(c.title + ' ' + c.when)]) call(in$, name); if (base !== nameOf(c.place)) for (const name of [nameOf(p.id), ...short]) call(in$, base + ' ' + name, false); }
    }
    for (const r of rules) r.where = (names.get(r.place) || {}).name || '';
    log('[law] ' + rules.length + ' rules of ' + places.size + ' places are read, under ' + questions.length + ' questions'); return { nodes, rules, places, lands, root, law, subjects, questions, answers, names, calls, mark };
  }
  async function now() {
    if (Date.now() - held.at < LOOK) return held.of; const first = held.of === EMPTY;
    const run = held.run || (held.run = read().then(x => { held.of = x; held.at = Date.now(); return x; }).finally(() => { held.run = null; })); if (first) return run; run.catch(e => log('[law] not read again: ' + String(e && e.message).slice(0, 160))); return held.of;
  }
  const who = (h, id) => { const u = h.names.get(id); return u ? { h: u.handle, name: u.name } : null; };
  // the rules that hold in a place: its own, those of what stands above it, and those of its cities, or of the one that is asked for
  const over = (p, city = 0) => { const out = [...p.rules]; for (let a = p.above; a; a = a.above) out.push(...a.rules); return [...p.cities.filter(c => !city || c.place === city).flatMap(c => c.rules), ...out]; };
  /** The place somebody means: by its entity's handle, its app's handle, or any way it is called. A city's says which one as well: { p, city } or null @param {any} h @param {any} v */
  function placeOf(h, v) {
    const w = bare(v), is = id => low((h.names.get(id) || {}).handle) === w, words = wordsOf(v).join(); if (!w) return null;
    for (const p of h.places.values()) { if (is(p.id) || is(p.app)) return { p, city: 0 }; const c = p.cities.find(x => is(x.place)); if (c) return { p, city: c.place }; }
    const it = h.calls.find(c => c.words.join() === words); return it ? it.at : null;
  }
  const allOf = said => [...new Set(said.flatMap(s => over(s.p, s.city)))], cityOf = said => said.flatMap(s => (s.p.cities.find(c => c.place === s.city) || { rules: [] }).rules);
  const line = (h, r) => ({ h: r.hashtag, t: r.title, x: r.says, cite: r.cite || undefined, v: r.value || undefined, url: /^https?:\/\/\S+$/.test(r.url || '') ? r.url : undefined, read: r.read || undefined, q: r.question || undefined, a: r.answer || undefined, at: r.where, who: r.who.map(id => who(h, id)).filter(Boolean) });
  const placed = (h, p) => ({ ...who(h, p.id), app: (who(h, p.app) || {}).h, n: p.rules.length + p.cities.reduce((n, c) => n + c.rules.length, 0) });
  const subjectsOf = h => h.subjects.map(s => ({ id: s.id, h: s.hashtag, t: s.title, why: s.says.replace(/^[^:]{0,60}:\s*/, '') || s.when.replace(/^[^:]{0,60}:\s*/, ''), questions: s.questions.map(x => ({ id: x.id, h: x.hashtag, t: x.title, why: x.why })) }));

  /** The page of an app of the law: of a place, or of all of them (place 0) @param {any} me @param {number} place */
  async function page(me, place) {
    const h = await now(), p = place ? h.places.get(N(place)) : null, by = me && me.id ? await ai.featureBy(me, FEATURE, true) : null, base = { subjects: subjectsOf(h), ai: by ? by.name : '', lands: (h.lands || []).map(l => ({ ...placed(h, l), below: l.below.map(b => placed(h, b)).sort((a, b) => a.name.localeCompare(b.name)) })), total: h.rules.length };
    if (!p) return { ...base, about: h.root ? h.root.when : '' };
    const above = []; for (let a = p.above; a; a = a.above) above.push({ ...placed(h, a), rules: a.rules.map(r => line(h, r)) });
    return { ...base, place: placed(h, p), about: p.node.when, rules: p.rules.map(r => line(h, r)), laws: p.laws.map(l => ({ h: l.hashtag, t: l.title, rules: l.rules.map(r => r.hashtag) })), cities: p.cities.map(c => ({ ...who(h, c.place), t: c.title, tag: c.hashtag, rules: c.rules.map(r => line(h, r)) })), above, below: p.below.map(b => placed(h, b)) };
  }
  // How many rules stand behind the number beside such an app
  const count = async place => { const h = await now(), p = place ? h.places.get(N(place)) : null; return p ? p.rules.length + p.cities.reduce((n, c) => n + c.rules.length, 0) : h.rules.length; };
  /** GET /api/law: ?question=<hashtag> how every place settles one, ?one=&two= what two places say of each question, ?find=&place= the rules that hold some words. ?where=&about= is what a model asks (apps/5699954.pages.js), with a
      place in words ("Vancouver, BC"): the city's own rules and those that fit what it asks about, in full, and of the others that hold there the titles, so that it never takes a rule in other words for none. Beside a state or a
      province stand the cities whose own rules are held */
  async function get(site, me, arg) {
    const h = await now(), v = k => String(arg(k) || '').slice(0, 200);
    if (v('where') || v('about')) {
      const said = namedIn(h.calls, 'in ' + v('where')).places; if (v('where') && !said.length) return { ok: false, error: Sx('SayGenieLawDoesNotKnowThePlaceSayTheStateOrTheP07h4', "{Genie Law} does not know the place {}. Say the state or the province it is in as well: it holds the law of the USA and Canada, of each state, province and territory, and the rules of their largest cities", v('where').slice(0, 80)) };
      const pool = said.length ? allOf(said) : h.rules, fits = [...new Set([...cityOf(said), ...(v('about') ? ranked(pool, v('about'), 0.3, h.rules) : [])])].slice(0, 10), towns = said.filter(s => !s.city).flatMap(s => s.p.cities.map(c => (h.names.get(c.place) || {}).name));
      return { ok: true, where: called(h, said), cities: towns.length ? towns : undefined, rows: fits.map(r => line(h, r)), also: said.length ? pool.filter(r => !fits.includes(r)).map(r => r.title) : [] };
    }
    if (v('question')) { const x = h.questions.find(y => low(y.hashtag) === bare(v('question'))); if (!x) return { ok: false }; const places = [...h.places.values()]; return { ok: true, t: x.title, why: x.why, when: x.when, h: x.hashtag, answers: x.answers.map(a => ({ h: a.hashtag, t: a.title, places: places.flatMap(p => p.rules.filter(r => r.answer === a.id).map(r => ({ ...who(h, p.id), app: (who(h, p.app) || {}).h, rule: r.hashtag, v: r.value || undefined }))).sort((b, c) => b.name.localeCompare(c.name)), cities: h.rules.filter(r => r.city && r.answer === a.id).map(r => ({ ...who(h, r.place), rule: r.hashtag, v: r.value || undefined })) })) }; }
    if (v('one')) { const a = placeOf(h, v('one')), b = placeOf(h, v('two')); if (!a || !b) return { ok: false }; const say = r => ({ h: r.hashtag, t: (h.answers.get(r.answer) || { answer: { title: r.title } }).answer.title, v: r.value || undefined, cite: r.cite }); return { ok: true, one: placed(h, a.p), two: placed(h, b.p), lines: between(h.questions, a.p.rules, b.p.rules).map(x => ({ t: x.title, why: x.why, h: x.hashtag, same: x.same || undefined, a: x.a.map(say), b: x.b.map(say) })) }; }
    const p = placeOf(h, v('place')), list = ranked(p ? over(p.p, p.city) : h.rules, v('find'), 0.3, h.rules).slice(0, 40); return { ok: true, rows: list.map(r => line(h, r)) };
  }
  const called = (h, said) => said.map(s => [(h.names.get(s.city) || {}).name, (h.names.get(s.p.id) || {}).name].filter(Boolean).join(', ')).join('; ');
  // the rules a question is answered from: those of the place, or of the places the question names, as many as a model is given
  function chosen(h, words, place) {
    const { places: said, rest: asked } = namedIn(h.calls, words, placeOf(h, place)), pool = said.length ? allOf(said) : h.rules, best = ranked(pool, asked, 0, h.rules), close = ranked(pool, asked, 0.45, h.rules), rest = said.length ? pool.filter(r => !best.includes(r)) : [];
    return { where: called(h, said), close: close.length ? close : cityOf(said), rules: [...best, ...rest].slice(0, MOST.rules) };
  }
  /** POST /api/law { words, place, turns }: an answer of the member's own AI model, from the rules alone; without one, the rules that hold the words */
  async function ask(site, me, body = {}) {
    const words = String(body.words || '').trim().slice(0, MOST.ask); if (!me || !me.id) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); if (!words) throw new pub.Say(Sx('SayWriteSomethingFirst', "Write something first"));
    const h = await now(), { where, rules, close } = chosen(h, words, String(body.place || '')), turns = (Array.isArray(body.turns) ? body.turns : []).slice(-MOST.turns).map(t => ({ who: t && t.me ? 'member' : 'you', words: String((t && t.words) || '').slice(0, MOST.ask) })).filter(t => t.words);
    if (!(await ai.featureBy(me, FEATURE, true))) return { ok: true, found: true, rules: close.slice(0, 12).map(r => line(h, r)) };
    const made = await ai.feature(site, me, FEATURE, { own: true, ...skill.both('AnswerAQuestionOnTheLaw', { where: where || 'the USA and Canada', today: new Date().toISOString().slice(0, 10), rules: rules.map(tell).join('\n'), turns, asked: words }), limits: ['OnlyMe'], title: words });
    if (!made) return { ok: true, found: true, rules: close.slice(0, 12).map(r => line(h, r)) }; const got = answered(made.text, rules);
    return { ok: true, answer: got.answer, rules: got.rules.slice(0, 12).map(r => line(h, r)), by: made.app && made.app.name, where };
  }
  /** What Genie AI is told of the law where a home stands: the rules an answer to a guest could break, a line for each, the nearest first; one that says the same from above is left out. '' where nothing is known of the place, or its
      country is another one: WA is in Australia too @param {{ city?: string, state?: string, country?: string }} home */
  async function toldFor({ city = '', state = '', country = '' } = {}) {
    const h = await now(), at = v => { const w = wordsOf(v).join(); return w ? h.calls.filter(c => c.words.join() === w).map(c => c.at) : []; }, nation = wordsOf(country).join(' ');
    const land = nation ? h.lands.find(l => at(country).some(a => a.p === l) || nation.startsWith(wordsOf((h.names.get(l.id) || {}).name).join(' '))) : null; if (!h.rules.length || (nation ? !land : !state)) return '';
    const here = a => !land || up(a.p).includes(land), region = (at(state).find(a => !a.city && a.p.above && here(a)) || {}).p, town = [...at(city), ...at(city + ' City')].find(a => a.city && here(a) && (!region || a.p === region)), p = region || (town && town.p) || land; if (!p) return '';
    const seen = new Set(), list = over(p, town ? town.city : -1).filter(r => (h.questions.find(x => x.id === r.question) || {}).guests && !seen.has(r.question + ':' + r.answer) && seen.add(r.question + ':' + r.answer)); return list.slice(0, MOST.told).map(r => '- ' + r.title + (r.value && !r.title.includes(r.value) ? ' (' + r.value + ')' : '') + '. [' + r.where + (r.cite ? ', ' + r.cite : '') + ']').join('\n');
  }
  return { now, page, count, get, ask, toldFor, placeOf, over, changed: () => { held.at = 0; } };
};
require('../numbers').live(module.exports, { readLaw, ranked, namedIn, between, tell, answered, FEATURE });
