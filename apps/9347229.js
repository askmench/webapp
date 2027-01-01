// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). The law of short-term rentals in the USA and Canada, and the app of each place in it.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Every rule is an intent, and Mench holds all of them. Nothing of a law is said here: this file reads the intents that reference @GenieLaw and says how they stand to each other.

     a rule       its title is what to do, its second line when, and after an empty line why and how. Then lines that open with an entity: @LawCitation the section it stands on, @LawValue what it comes to,
                  @LawPage the official text, @LawPageForPrograms an address at which a program reads it, one for each section where the page does not show them all, @LawRead the day it was read there (or @LawReadInACopy of which year, or @LawNotRead), @LawChanges a day on which something in it changes, and what. Then who enforces it
                  (an entity under @LawAuthorities), @Skill, @GenieLaw, the app of its region and its place. Last, +#AnAnswer: the way it settles its question
     a law        an intent that leads to its rules: an act, or a chapter of a code. So does the intent of a city, which leads to the city's own rules
     a place      an intent with a line @AppLaw @ThePlace leads to its laws and its cities, and says the page of its app (apps/7938657.js). What else a place or a city is called stands in its intent, @AlsoCalled on a
                  line for each name. The one with @AppLaw alone leads to the countries, which lead to their states or provinces. It says as well which agent answers a question on the law (@CustomAgents @TheAgent), and
                  what somebody could begin with (@YouCouldAsk)
     to compare   the first of all leads, besides, to two intents. The one that names @LawTabsSubjects leads to the subjects, each to the questions it holds, each question to the answers there are. Every rule stands under
                  one answer, so two places are alike where they stand under the same one. The one that names @LawTabsPurposes leads to what the law is for: each purpose to the questions that are settled for its sake.
                  A question that references @GenieAI is one an answer to a guest could get wrong. An answer that references @LawOfOnePlace says nothing in common: each rule under it is of its place alone, and no
                  two of them are alike

   Only what whoever runs Mench, or the site itself, was the last to write counts as law here: anybody may write an intent that names @GenieLaw.

   What holds somewhere is what its own place says, what the country says, and what the city says where it has rules: `over` hands them out in that order, and the page says of each whose it is.

   A question on the law is asked of the agent the first intent names, in Messages: it and the answer are intents like any other, and what the agent looks up is given to it by `get` (apps/5699954.pages.js). Somebody with no AI
   model is shown the rules that fit their words. Genie AI is told the rules of the place a home stands in (`toldFor`), so that no answer to a guest breaks one.

   A place and a city have an address by their own entity as well, /genielaw/@Place (`page`), and whoever reads a page without running it is sent the words of the law with it (apps/9347229.plain.js). */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const mench = require('../interactions'), { made } = require('../memory'), Mench = require('../engine/mench.js'), { MENTION, LOCATE_ENTITY } = require('../ids'), { above } = require('./5736774.facts'), { rank } = /** @type {any} */ (require('./7723776.context'));      // rank: which texts bear on a question, one rule for all of Mench
const N = Number, low = v => String(v || '').trim().toLowerCase(), bare = v => low(v).replace(/^[@#]/, ''), flat = v => low(v).normalize('NFD').replace(/\p{M}/gu, '');
const MOST = require('../numbers')({ fit: 'RulesThatFitAQuestion', told: 'RulesGenieIsToldOfAPlace' });
// what a line says, by the handle its first entity was born with. Of `sure` there are several: how sure a rule is
const FIELDS = { lawcitation: 'cite', lawvalue: 'value', lawpage: 'url', lawpageforprograms: 'texts', lawchanges: 'changes', lawread: 'sure', lawreadinacopy: 'sure', lawnotread: 'sure', alsocalled: 'called', youcouldask: 'could', customagents: 'agent', applaw: 'law', apppage: 'app' };
const BORN = ['GenieLaw', 'LawAuthorities', 'LawTabsSubjects', 'LawTabsPurposes', 'LawOfOnePlace', 'Skill', 'GenieAI', 'ISOCode', ...Object.keys(FIELDS)];

/* ---------- pure ---------- */
/** An intent of the law, from its words as Mench keeps them (references by number): { title, when, says, kids, up, ents, cite, value, url, texts, sure, read, changes, called, could, agent, law, app }
    @param {any} body @param {Map<number, string>} fields an entity's number → what its line says */
function readLaw(body, fields) {
  /** @type {any} */ const out = { kids: [], up: 0, ents: [], called: [], could: [] }, words = []; let refs = false;
  for (const ln of Mench.tokenize(String(body || ''))) {
    const named$ = ln.segs.filter(s => s.ref), first = ln.segs.find(s => s.ref || (s.text || '').trim());
    if (!first || !first.ref) { if (!refs) words.push(ln.raw.trim()); continue; } refs = true;
    const id = N(first.name), field = first.sign === '@' && !first.prefix ? fields.get(id) : '', rest = field ? ln.raw.slice(first.start + 1 + String(first.name).length).trim() : '';
    if (field === 'law' || field === 'app' || field === 'agent') out[field] = N((named$[1] || {}).name) || 0; else if (field === 'called' || field === 'could') out[field].push(rest); else if (field === 'texts') (out.texts ||= []).push(rest); else if (field === 'sure') Object.assign(out, { sure: id, read: rest }); else if (field) out[field] = rest;
    else if (first.sign === '#') { if (first.prefix === '+') out.up = id; else if (!first.prefix) out.kids.push(id); } else if (!first.prefix) out.ents.push(id);
  }
  const gap = words.indexOf(''); return { ...out, title: words[0] || '', when: (gap < 0 ? words.slice(1) : words.slice(1, gap)).join(' '), says: gap < 0 ? '' : words.slice(gap).join('\n').trim() };
}
const WORD = /[\p{L}\p{N}]+/gu, undot = v => String(v || '').replace(/\b([A-Z])\.\s?([A-Z])\b\.?/g, '$1$2'), wordsOf = text => flat(undot(text)).match(WORD) || [];
// a text spelled one way, whichever side of the border it comes from: licence as license, neighbour as neighbor
const spelled = text => String(text || '').replace(/\p{L}+/gu, w => w.replace(/nc(es?)$/i, 'ns$1').replace(/^(\p{L}{3,})our(s?)$/iu, '$1or$2'));
/** The rules that bear on what was asked, best first, as texts are chosen for every AI model on Mench (apps/7723776.context.js). Pure @param {any[]} rules @param {string} asked */
const fitting = (rules, asked) => rank(spelled(asked), rules.map((r, i) => ({ id: rules.length - i, r, title: spelled(r.title), text: spelled([r.asks, r.says, r.value].join(' ')) }))).map(x => x.doc.r);
/* A place, or a city in one, stands here as { p, city }: the place with what is above it (p.above), and the city's number, 0 for the place itself */
const up = p => { const out = []; for (let a = p; a; a = a.above) out.push(a); return out; }, lies = (a, b) => !b.city && up(a.p).includes(b.p) && (!!a.city || a.p !== b.p);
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
/** What holds somewhere of each question, the nearest first: a city's own rules, those of its state, those of its country. What stands farther and only says again how a nearer one settles it is left out; what is of one
    place alone (`apart`) never is. Pure @param {any[][]} levels the rules of each, the nearest first */
const nearest = levels => { const seen = new Set(), out = []; for (const rules of levels) { const here = rules.filter(r => r.apart || !seen.has(r.question + ':' + r.answer)); for (const r of here) seen.add(r.question + ':' + r.answer); out.push(...here); } return out; };
/** What two places say of each question: [{ question, a: [rules], b: [rules], same }], those that differ first. A question the very same rules settle in both, as where two cities lie in one state, is left out. Pure
    @param {any[]} questions @param {any[]} a @param {any[]} b */
const between = (questions, a, b) => questions.map(x => { const of = list => list.filter(r => r.question === x.id), one = of(a), two = of(b), key = list => [...new Set(list.map(r => (r.apart ? 'of ' + r.hashtag : r.answer)))].sort().join(); return { ...x, a: one, b: two, same: !!one.length && key(one) === key(two) }; })
  .filter(x => (x.a.length || x.b.length) && !(x.a.length === x.b.length && x.a.every(r => x.b.includes(r)))).sort((x, y) => N(x.same) - N(y.same) || N(!(x.a.length && x.b.length)) - N(!(y.a.length && y.b.length)));

/** @param {any} at q: asks the database; born; byWhom: whose word on the law counts; ai: the models and agents of the members; pub; genie: the site that shows what Genie does, { name, url }; log; today: the day it is */
module.exports = ({ q, born, byWhom, ai, pub, genie = async () => null, log = () => {}, today = () => new Date().toISOString().slice(0, 10) }) => {
  const EMPTY = { nodes: new Map(), rules: [], places: new Map(), root: null, subjects: [], purposes: [], questions: [], answers: new Map(), names: new Map(), calls: [], lands: [], fields: new Map(), lists: new Set() };
  const said = new Map();      // an intent of the law → what it says, and of which version: the words of one are asked for once, however often the law is read again
  /* What Mench holds of the law, read whole and kept: again as soon as one of its intents, or a name in it, changed */
  async function read() {
    const ids = await born.idsOf(q, BORN), at = h => N(ids[low(h)]) || 0, law = at('GenieLaw'); if (!law || !at('LawCitation')) return EMPTY;
    const its = `p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.entity_in = ${law} AND l.entity_type = ${MENTION} AND l.entity_out IS NULL AND l.intent_out IS NULL)`;
    const fields = new Map(Object.entries(FIELDS).map(([h, what]) => [at(h), what])), hands = new Set((await byWhom()).map(N)), nodes = new Map();
    const held = (await mench.intents(q, { with: { c: 'version' }, body: mench.SOME, if: its }, 'p.id, p.version, p.hashtag, p.entity_creator AS creator, c.entity_creator AS hand, c.time')).filter(r => hands.has(N(r.creator)) && hands.has(N(r.hand))), anew = held.filter(r => (said.get(N(r.id)) || {}).version !== N(r.version)).map(r => N(r.id));
    for (const r of anew.length ? await mench.intents(q, { id: anew }, 'id, version, body') : []) said.set(N(r.id), { version: N(r.version), words: readLaw(r.body, fields) });
    for (const r of held) if (said.has(N(r.id))) nodes.set(N(r.id), { id: N(r.id), version: N(r.version), time: new Date(r.time).toISOString(), hashtag: r.hashtag, ...said.get(N(r.id)).words });
    const all = [...nodes.values()], root = all.find(x => x.law === 0) || null, lists = at('LawAuthorities') ? new Set((await mench.links(q, { entity_in: at('LawAuthorities'), entity_type: pub.INCLUDE, alone: true }, 'entity_out')).map(l => N(l.entity_out))) : new Set();
    const apps = new Set(all.map(x => x.app).filter(Boolean)), odd = new Set([law, at('Skill'), ...apps]), kids = x => (x ? x.kids.map(id => nodes.get(id)).filter(Boolean) : []);
    // what places are compared by: the subjects with their questions and the answers there are, and the purposes behind them
    const top = h => kids((root ? kids(root) : []).find(x => x.law === undefined && x.ents.includes(at(h)))), subjects = [], answers = new Map(), questions = [];
    for (const s of top('LawTabsSubjects')) { subjects.push(s); s.questions = kids(s).map(x => { const x$ = { id: x.id, hashtag: x.hashtag, title: x.title, when: x.when, why: x.says, subject: s.id, guests: x.ents.includes(at('GenieAI')), answers: kids(x) }; for (const a of x$.answers) answers.set(a.id, { answer: a, question: x$, apart: !!at('LawOfOnePlace') && a.ents.includes(at('LawOfOnePlace')) }); questions.push(x$); return x$; }); }
    const purposes = top('LawTabsPurposes').map(x => ({ id: x.id, hashtag: x.hashtag, title: x.title, why: x.when, questions: x.kids.filter(id => questions.some(y => y.id === id)) }));
    // each place with its laws, its cities and what stands above it
    const places = new Map(), rules = [];
    const under = (x, above) => {
      const p = { id: x.law, node: x, app: x.app, above, laws: [], cities: [], below: [], rules: [] }; places.set(x.law, p);
      for (const k of kids(x)) {
        if (k.law) { p.below.push(under(k, p)); continue; } const its$ = kids(k).filter(r => r.cite !== undefined), place = k.ents.find(e => !odd.has(e) && !lists.has(e)) || p.id, city = place !== p.id, law$ = { id: k.id, hashtag: k.hashtag, title: k.title, when: k.when, called: k.called, place, rules: its$ };
        for (const r of its$) { const a = answers.get(r.up); Object.assign(r, { place, city, of: p.id, who: r.ents.filter(e => lists.has(e)), answer: r.up, question: a ? a.question.id : 0, asks: a ? a.question.title : '', apart: !!a && a.apart }); rules.push(r); }
        if (city) p.cities.push(law$); else { p.laws.push(law$); p.rules.push(...its$); }
      }
      return p;
    };
    const lands = root ? kids(root).filter(x => x.law).map(x => under(x, null)) : [];
    const named$ = [...new Set([...places.keys(), ...apps, ...lists, ...rules.flatMap(r => [r.place, r.sure]), root && root.agent].filter(Boolean))], names = new Map((named$.length ? await mench.entities(q, { id: named$ }, `id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover`) : []).map(u => [N(u.id), { id: N(u.id), handle: u.handle, name: u.name, cover: u.cover }]));
    // what each place and each city is called: its name, what else its intent says, and the letters ISO has for a place (CA-BC, of which the last part is said)
    const calls = [], codes = new Map(), nameOf = id => (names.get(id) || {}).name || '', call = (at, name, loud = /^[A-Z]{2}$/.test(name)) => { const words = wordsOf(name); if (words.length && !calls.some(c => c.at === at && c.words.join() === words.join())) calls.push({ words, loud, at }); };
    for (const l of places.size && at('ISOCode') ? await mench.links(q, { entity_type: pub.INCLUDE, entity_in: at('ISOCode'), entity_out: [...places.keys()], alone: true, value: mench.SOME }, 'entity_out, value', 'id') : []) codes.set(N(l.entity_out), [...(codes.get(N(l.entity_out)) || []), l.value.trim().split('-').pop()]);
    for (const p of places.values()) {
      const at$ = { p, city: 0 }; for (const name of [nameOf(p.id), ...p.node.called]) call(at$, name); for (const c of codes.get(p.id) || []) call(at$, c, true);
      for (const c of p.cities) { const in$ = { p, city: c.place }; for (const name of [nameOf(c.place), ...c.called]) call(in$, name); }
    }
    for (const r of rules) r.where = nameOf(r.place);
    log('[law] ' + rules.length + ' rules of ' + places.size + ' places are read, under ' + questions.length + ' questions and ' + purposes.length + ' purposes'); return { nodes, rules, places, lands, root, law, subjects, purposes, questions, answers, names, calls, fields, lists };
  }
  const now = async () => made('the law of short-term rentals', read, { of: [], not: await byWhom() });      // (whose word counts writes much else: what they do elsewhere is no reason to read the law again)
  const who = (h, id) => { const u = h.names.get(id); return u ? { h: u.handle, name: u.name } : null; };
  // the rules that hold in a place: its own, those of what stands above it, and those of its cities, or of the one that is asked for
  const over = (p, city = 0) => { const out = [...p.rules]; for (let a = p.above; a; a = a.above) out.push(...a.rules); return [...p.cities.filter(c => !city || c.place === city).flatMap(c => c.rules), ...out]; };
  // where something lies that lies in all of these, the nearest first: the nearest place whose law is held, and the nearest city or county in it whose own rules are, 0 where none are
  const standing = (h, lies) => { const p = lies.map(id => h.places.get(id)).find(Boolean), c = p && lies.map(id => p.cities.find(x => x.place === id)).find(Boolean); return p ? { p, city: c ? c.place : 0 } : null; };
  // the place a reference names, by its entity's handle or its app's. A city's says which one as well: { p, city } or null
  function byHandle(h, v) { const w = bare(v), is = id => !!id && low((h.names.get(id) || {}).handle) === w; if (w) for (const p of h.places.values()) { if (is(p.id) || is(p.app)) return { p, city: 0 }; const c = p.cities.find(x => is(x.place)); if (c) return { p, city: c.place }; } return null; }
  /** The place somebody means: by a handle, or by any way it is called @param {any} h @param {any} v */
  const placeOf = (h, v) => { const words = wordsOf(v).join(), it = byHandle(h, v) || (words && h.calls.find(c => c.words.join() === words)); return it ? it.at || it : null; };
  // the places a text means: those it references, and where it references none, those it names in words
  const meant = (h, text) => { const said = (String(text).match(/@\w+/g) || []).map(r => byHandle(h, r)).filter(Boolean); return said.length ? said : namedIn(h.calls, 'in ' + text).places; };
  const allOf = said => [...new Set(said.flatMap(s => over(s.p, s.city)))], cityOf = said => said.flatMap(s => (s.p.cities.find(c => c.place === s.city) || { rules: [] }).rules), nameOf$ = (h, id) => (h.names.get(id) || {}).name;
  const line = (h, r) => ({ h: r.hashtag, t: r.title, x: r.says, cite: r.cite || undefined, v: r.value || undefined, url: /^https?:\/\/\S+$/.test(r.url || '') ? r.url : undefined, sure: who(h, r.sure) || undefined, read: r.read || undefined, changes: r.changes || undefined, q: r.question || undefined, a: r.answer || undefined, at: r.where, who: r.who.map(id => who(h, id)).filter(Boolean) });
  const placed = (h, p) => ({ ...who(h, p.id), app: (who(h, p.app) || {}).h, n: p.rules.length + p.cities.reduce((n, c) => n + c.rules.length, 0) });
  const townsOf = (h, p) => p.cities.map(c => who(h, c.place)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  // a place, or a city in one, as it is compared: what it is called, whose it is, the rules that hold there, and those that are its own, for a city its state's or province's among them
  const side = (h, s) => { const c = s.city ? s.p.cities.find(x => x.place === s.city) : null, own = [...(c ? c.rules : []), ...s.p.rules]; return { says: c ? { ...who(h, s.city), in: nameOf$(h, s.p.id) } : placed(h, s.p), id: c ? s.city : s.p.id, own, holds: nearest([...(c ? [c.rules] : []), ...up(s.p).map(p => p.rules)]) }; };
  // where something lies, in words (Los Angeles, California), and what the page of a place or of a city in it is called where somebody looks for it
  const inWords = (h, p, city = 0) => [nameOf$(h, city), nameOf$(h, p.id)].filter(Boolean).join(', '), titleOf = (h, p, city = 0) => (city ? Sx('SayAirbnbAndShortTermRentalRulesIn9hw7', "{Airbnb} and short-term rental rules in {}", inWords(h, p, city)) : p ? Sx('SayTheRulesForAirbnbHosts9bff', "{}: the rules for {Airbnb} hosts", nameOf$(h, p.app)) : [nameOf$(h, h.law), h.root && h.root.title].filter(Boolean).join(': '));
  const subjectsOf = h => h.subjects.map(s => ({ id: s.id, h: s.hashtag, t: s.title, why: s.when, questions: s.questions.map(x => ({ id: x.id, h: x.hashtag, t: x.title, why: x.why })) }));
  const purposesOf = h => h.purposes.map(x => ({ id: x.id, h: x.hashtag, t: x.title, why: x.why, questions: x.questions }));
  // who answers a question on the law: the agent the first intent names, whether an AI model answers this member as it, else why not; and what somebody could begin with
  async function asked(h, me) { const id = h.root ? h.root.agent : 0, a = who(h, id); if (!a) return null; const ready = me && me.id && ai.agents ? await ai.agents.ready(me, id).catch(() => null) : null; return { ...a, ready: !!ready, why: me && me.id && !ready && ai.agents ? await ai.agents.whyNot(me, id).catch(() => '') || undefined : undefined, could: h.root.could }; }

  /** The page of an app of the law: of a place, or of all of them (place 0). Opened on a place or a city (`on`, its handle), it is the law of that one: of a city its own rules and what holds there from above, and none of another's
      @param {any} me @param {number} place @param {any} [on] */
  async function page(me, place, on) {
    const h = await now(), at = on ? byHandle(h, on) : null, p = at ? at.p : place ? h.places.get(N(place)) : null, towns = p ? p.cities.filter(c => !at || !at.city || c.place === at.city) : [], city = at && at.city ? towns[0] : null, base = { app: (who(h, h.law) || {}).h, genie: me && me.id ? undefined : await genie().catch(() => null) || undefined, subjects: subjectsOf(h), purposes: purposesOf(h), asks: await asked(h, me), lands: (h.lands || []).map(l => ({ ...placed(h, l), below: l.below.map(b => ({ ...placed(h, b), towns: townsOf(h, b) })).sort((a, b) => a.name.localeCompare(b.name)) })), total: h.rules.length };
    if (!p) return { ...base, title: titleOf(h), about: h.root ? h.root.when : '' };
    const above = []; for (let a = p.above; a; a = a.above) above.push({ ...placed(h, a), rules: a.rules.map(r => line(h, r)) });
    return { ...base, place: placed(h, p), city: city ? who(h, city.place) : undefined, title: titleOf(h, p, city ? city.place : 0), about: (city || p.node).when, rules: p.rules.map(r => line(h, r)), laws: p.laws.map(l => ({ h: l.hashtag, t: l.title, rules: l.rules.map(r => r.hashtag) })), cities: towns.map(c => ({ ...who(h, c.place), t: c.title, tag: c.hashtag, rules: c.rules.map(r => line(h, r)) })), above, below: p.below.map(b => placed(h, b)) };
  }
  // How many rules stand behind the number beside such an app
  const count = async place => { const h = await now(), p = place ? h.places.get(N(place)) : null; return p ? p.rules.length + p.cities.reduce((n, c) => n + c.rules.length, 0) : h.rules.length; };
  /** GET /api/law: ?question=<hashtag> how every place settles one, ?purpose=<hashtag> how much each asks for the sake of one, ?one=&two= what holds in two places, or in two cities, of each question, ?find=&place= the rules that hold some words.
      ?where=&about= is what a model asks (apps/5699954.pages.js), with a place by its handle or in words ("Vancouver, BC"): the city's own rules and those that fit what it asks about, in full, and of the others that hold there
      the titles, so that it never takes a rule in other words for none. Beside a state or a province stand the cities whose own rules are held */
  async function get(site, me, arg) {
    const h = await now(), v = k => String(arg(k) || '').slice(0, 200), places = [...h.places.values()], ruled = r => ({ ...who(h, r.place), app: r.city ? undefined : (who(h, (h.places.get(r.place) || {}).app) || {}).h, rule: r.hashtag, v: r.value || undefined }), alone = r => !r.city, byName = (a, b) => a.name.localeCompare(b.name);
    if (v('where') || v('about')) {
      const said = v('where') ? meant(h, v('where')) : []; if (v('where') && !said.length) return { ok: false, error: Sx('SayGenieLawDoesNotKnowThePlaceSayTheStateOrTheP07h4', "{Genie Law} does not know the place {}. Say the state or the province it is in as well: it holds the law of the USA and Canada, of each state, province and territory, and the rules of their largest cities", v('where').slice(0, 80)) };
      const pool = said.length ? allOf(said) : h.rules, fits = [...new Set([...cityOf(said), ...(v('about') ? fitting(pool, v('about')).slice(0, MOST.fit) : [])])], towns = said.filter(s => !s.city).flatMap(s => s.p.cities.map(c => nameOf$(h, c.place)));
      return { ok: true, where: said.map(s => inWords(h, s.p, s.city)).join('; '), cities: towns.length ? towns : undefined, rows: fits.map(r => line(h, r)), also: said.length ? pool.filter(r => !fits.includes(r)).map(r => r.title) : [] };
    }
    if (v('question')) { const x = h.questions.find(y => low(y.hashtag) === bare(v('question'))); if (!x) return { ok: false }; return { ok: true, t: x.title, why: x.why, when: x.when, h: x.hashtag, answers: x.answers.map(a => { const its = h.rules.filter(r => r.answer === a.id); return { h: a.hashtag, t: a.title, places: its.filter(alone).map(ruled).sort(byName), cities: its.filter(r => r.city).map(ruled) }; }) }; }
    if (v('purpose')) { const x = h.purposes.find(y => low(y.hashtag) === bare(v('purpose'))); if (!x) return { ok: false }; const its = r => x.questions.includes(r.question); return { ok: true, t: x.title, why: x.why, h: x.hashtag, places: places.map(p => ({ ...who(h, p.id), app: (who(h, p.app) || {}).h, rules: p.rules.filter(its).map(r => ({ h: r.hashtag, t: r.title })), cities: p.cities.map(c => ({ ...who(h, c.place), n: c.rules.filter(its).length })).filter(c => c.n) })).filter(p => p.rules.length || p.cities.length).sort((a, b) => b.rules.length - a.rules.length || byName(a, b)) }; }
    if (v('one')) { const at = placeOf(h, v('one')), by = placeOf(h, v('two')); if (!at || !by) return { ok: false }; const a = side(h, at), b = side(h, by), many = (s, x) => s.own.filter(r => x.questions.includes(r.question)).length;
      // (whose a rule is, is said where it is not of the place it stands beside; what is of one place alone is said in its own words)
      const say = s => r => ({ h: r.hashtag, t: r.apart ? r.title : (h.answers.get(r.answer) || { answer: { title: r.title } }).answer.title, v: r.value || undefined, cite: r.cite, at: r.place === s.id ? undefined : r.where });
      return { ok: true, one: a.says, two: b.says, both: up(at.p).filter(p => up(by.p).includes(p)).map(p => nameOf$(h, p.id)), purposes: h.purposes.map(x => ({ h: x.hashtag, t: x.title, a: many(a, x), b: many(b, x) })).filter(x => x.a || x.b), lines: between(h.questions, a.holds, b.holds).map(x => ({ t: x.title, why: x.why, h: x.hashtag, same: x.same || undefined, a: x.a.map(say(a)), b: x.b.map(say(b)) })) }; }
    const p = placeOf(h, v('place')); return { ok: true, find: v('find'), rows: fitting(p ? over(p.p, p.city) : h.rules, v('find')).slice(0, MOST.fit).map(r => line(h, r)) };
  }
  /** What Genie AI is told of the law where a home stands: the rules an answer to a guest could break, [{ tag, name, at: whose law it is, says: all of it in a line }], the nearest first; one that says the same from above is left out.
      A home lies in its city on Mench, that in its province and that in its country (apps/3900164.places.js), so the links say which law is meant. Empty where they lead to a place whose law is not held
      @param {number[]} homes the home, and the multi-unit it is a unit of: the first that lies somewhere says where */
  async function toldFor(homes) {
    const h = await now(); let lies = []; for (const id of h.rules.length ? homes : []) if ((lies = await above(q, N(id))).length) break;
    // a town may lie in a county beside the state it lies in (Lahaina, in Maui County): the rules of that hold there too
    const beside = lies.length ? (await mench.links(q, { entity_out: lies, entity_in: mench.SOME, entity_type: LOCATE_ENTITY, alone: true }, 'l.entity_in', 'l.id')).map(l => N(l.entity_in)) : [], s = standing(h, [...lies, ...beside]); if (!s) return [];
    const seen = new Set(), list = over(s.p, s.city || -1).filter(r => (h.questions.find(x => x.id === r.question) || {}).guests && !seen.has(r.question + ':' + r.answer) && seen.add(r.question + ':' + r.answer)); return list.slice(0, MOST.told).map(r => ({ ...ruleOf(r), says: r.title + (r.value && !r.title.includes(r.value) ? ' (' + r.value + ')' : '') + '. [' + r.where + (r.cite ? ', ' + r.cite : '') + ']' }));
  }
  const ruleOf = r => ({ tag: r.hashtag, name: r.title, at: r.where });
  /** Which of these intents are rules of the law: Map(its number → { tag, name, at: whose law it is }) @param {number[]} ids */
  const rulesAmong = async ids => { const h = ids.length ? await now() : EMPTY, out = new Map(); for (const id of ids) { const r = h.nodes.get(N(id)); if (r && r.cite !== undefined) out.set(N(id), ruleOf(r)); } return out; };
  /** The rules a day has come for: something in each changes on it, or did since (@LawChanges). [the rule] @param {string} [day] */
  const dueFor = async (day = today()) => (await now()).rules.filter(r => /^\d{4}-\d\d-\d\d/.test(r.changes || '') && r.changes.slice(0, 10) <= day);
  return { now, page, count, get, toldFor, rulesAmong, placeOf, standing, over, line, titleOf, read: readLaw, dueFor };
};
require('../numbers').live(module.exports, { readLaw, fitting, namedIn, between, nearest, up });
