// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). What changed in the law, and what an agent found that is to be said otherwise, until somebody who may change the law says yes.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An agent that watches the law hands over what it found in a field of its answer (`laws`), rule by rule, and changes nothing by itself.

     who is asked for it    an agent one of whose intents names @LawProposed, or whichever AI model an intent asks that names it, where whoever asks may change the law
     what it is told        where they have homes (the places those lie in), the rules held there, which rules stand on an official text that changed, with what that says today, and what was proposed before. All of it is read from Mench,
                            and the texts from their official pages, so that no token is spent on finding them
     in which words         the skill #HandOverWhatChangedInTheLaw
     what is kept           for each an intent, written by the AI model as the rule would read, for whoever asked alone. It answers what the agent answered, and stands on the list @LawProposed within the rule it changes, or within what a
                            new one is to be part of; what that link says is what changed. It counts as no law: only what whoever runs Mench wrote does
     what comes of it       a yes writes the rule as that intent says it by then, in the name of whoever said yes. Then it stands on @LawProposalTaken, or with a no on @LawProposalLeft, and is not proposed again

   A rule that was read again and still says the same comes off the list @LawPageChanged, as the AI model that read it or whoever said so on its page, and nothing else becomes of it.

   `updates` is what the page says of all this: which rules change on which day, which are to be read again, which were said anew lately, and what waits for a yes. */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const mench = require('../interactions'), { onList } = require('../listed'), { above } = require('./5736774.facts'), { inert } = /** @type {any} */ (require('./7663199')), { MENTION, REPLY, LISTED_INTENT: LISTED, LOCATE_ENTITY: LIES } = require('../ids');
const HOW = 'HandOverWhatChangedInTheLaw', skill = require('../skills').reads({ [HOW]: { needs: 'day, places, rules, acts, answers, most', may: 'member, again, settled', holds: ['"laws"', '"rule"'] } });
const MOST = require('../numbers')({ rows: 'LawChangesInAnAnswer', again: 'LawPagesReadAgainInAnAnswer', shown: 'LawUpdatesShown', days: 'DaysBetweenReadingsOfALaw' });
const N = Number, low = v => String(v || '').trim().toLowerCase(), bare = v => low(v).replace(/^.*[/@#]/, ''), DAY = /^\d{4}-\d\d-\d\d/, PAGE = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i;
const one = (v, most = 300) => inert(String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most)), many = v => inert(String(v ?? '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 4000));

/* ---------- pure ---------- */
/** A rule as its intent says it @param {any} x what is said of it: title, when, says, cite, value, url, texts, sure (an entity), read, changes, ents (the entities on its lines), up (the answer it stands under)
    @param {{ field: (what: string) => string, at: (id: number) => string }} by what the fields and the entities and intents it names go by today @param {string[]} [more] lines before the last */
const textOf = (x, by, more = []) => [x.title, x.when, '', x.says, '', ...['cite', 'value', 'url'].filter(k => x[k]).map(k => '@' + by.field(k) + ' ' + x[k]), ...(x.texts || []).map(u => '@' + by.field('texts') + ' ' + u), ...(x.sure ? ['@' + by.at(x.sure) + (x.read ? ' ' + x.read : '')] : []), ...(x.changes ? ['@' + by.field('changes') + ' ' + x.changes] : []), ...x.ents.map(id => '@' + by.at(id)), ...more, '+#' + by.at(x.up)].filter((l, i) => l || i === 2 || i === 4).join('\n');
/** What an agent handed over of one rule, as the rule would read; null where it says nothing new, or lacks what a rule needs. A change that holds from a day to come leaves the rule as it is and says the day
    @param {any} r the rule there is, or what a new one begins with (`fresh`) @param {any} x as the agent wrote it @param {{ today: string, read: number, answer: number }} at `read`: the entity that says a rule was read on the official page */
function drafted(r, x, { today, read, answer }) {
  const url = PAGE.test(String(x.page || '').trim()) ? String(x.page).trim() : '', from = (DAY.exec(String(x.from || '').trim()) || [''])[0], says = many(x.says), later = from > today && !r.fresh;
  const said = { title: one(x.title, 140), when: one(x.when), says, cite: one(x.section), value: one(x.comes_to, 200) }, now = Object.fromEntries(Object.entries(said).filter(([, v]) => v)), changes = from > today ? from + ' ' + one(later ? [x.why, x.comes_to].filter(Boolean).join(' ') || x.title : Sx('SayItBeginsToHold8vhu', "it begins to hold")) : '';
  if (!url && !r.url) return null; const next = { ...r, ...(later ? {} : now), url: url || r.url, texts: url && url !== r.url ? undefined : r.texts, sure: read, read: today, changes: changes || (r.changes && r.changes.slice(0, 10) > today ? r.changes : ''), up: answer || r.up };
  if (!next.title || !next.says || !next.cite || !next.up) return null; return r.fresh || ['title', 'when', 'says', 'cite', 'value', 'changes', 'up'].some(k => (next[k] || '') !== (r[k] || '')) ? next : null;
}

/** @param {any} at q; pool; pub; born; law: the law as it stands (apps/9347229.js); check: opens an official page (apps/9347229.check.js); homes: a member's homes; agents: what an agent's intents name; can: may this member do that;
    write: an intent of a member's, as the New window writes it; loops: the loops that name an app, for whoever may read them; today; log */
module.exports = ({ q, pool, pub, born, law, check, homes = async () => ({ rows: [] }), agents = () => null, can = async () => false, write = async () => ({}), loops = async () => ({ loops: [] }), today = () => new Date().toISOString().slice(0, 10), log = () => {} }) => {
  const ids = async () => { const t = await born.idsOf(q, ['LawProposed', 'LawProposalTaken', 'LawProposalLeft', 'LawPageChanged', 'LawPageSeen', 'LawPageNotOpened', 'LawReadTwice', 'LawRead', 'Skill', 'GenieLaw']); return { shut: N(t.lawpagenotopened) || 0, twice: N(t.lawreadtwice) || 0, waits: N(t.lawproposed) || 0, taken: N(t.lawproposaltaken) || 0, left: N(t.lawproposalleft) || 0, changed: N(t.lawpagechanged) || 0, seen: N(t.lawpageseen) || 0, read: N(t.lawread) || 0, skill: N(t.skill) || 0, law: N(t.genielaw) || 0 }; };
  const isRule = r => !!r && r.cite !== undefined && !!r.of, tagged = (h, v) => { const w = bare(v); return w ? [...h.nodes.values()].find(x => low(x.hashtag) === w) || null : null; };
  // what everything a rule names goes by today, and the fields it says things by
  async function named(h, list) {
    const some = [...new Set(list.map(N).filter(Boolean))], fields = new Map([...h.fields].map(([id, what]) => [what, id])), at = new Map([...await mench.entities(q, { id: [...some, ...fields.values()] }, 'id, handle AS name'), ...await mench.intents(q, { id: some }, 'id, hashtag AS name')].map(r => [N(r.id), r.name]));
    return { at: id => at.get(N(id)) || '', field: what => at.get(fields.get(what) || 0) || '' };
  }
  // the places a member's homes lie in, each once: { p, city, id, handle, name, n: how many homes }
  async function placesOf(h, me) {
    const all = [...new Set(((await homes(me).catch(() => null)) || { rows: [] }).rows.flatMap(r => (r.all || [r]).map(x => N(x.id))))], out = []; if (!all.length) return out;
    for (const l of await mench.links(q, { with: { u: 'entity_in' }, entity_type: LIES, entity_out: all, alone: true, by: '1, 2, 3' }, `l.entity_in AS id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, count(DISTINCT l.entity_out) AS n`, '4 DESC')) { const s = law.standing(h, [N(l.id), ...await above(q, N(l.id))]); if (s) out.push({ ...s, id: N(l.id), handle: l.handle, name: l.name, n: N(l.n) }); }
    return out;
  }
  const upOf = p => { const out = []; for (let a = p; a; a = a.above) out.push(a); return out; }, touched = (mine, r) => mine.filter(m => (r.city ? m.id === r.place : upOf(m.p).some(p => p.id === r.of))).reduce((n, m) => n + m.n, 0);
  // the rules whose official text changed, or whose day came, since they were written: [{ r, link, said, time }]
  const turned = async (h, t) => (t.changed ? await mench.links(q, { with: { c: 'id' }, if: onList('l', t.changed) }, 'l.id, l.intent_in, l.value, c.time', 'l.id DESC') : []).map(l => ({ r: h.nodes.get(N(l.intent_in)), link: N(l.id), said: l.value || '', time: new Date(l.time).toISOString() })).filter((x, i, all) => isRule(x.r) && x.link > x.r.version && all.findIndex(y => y.r === x.r) === i);
  // what was proposed: [{ id, h, link, list, within, why, by, time, x: what its intent says }]
  async function proposed(h, lists) {
    const some = lists.filter(Boolean); if (!some.length) return [];
    return (await mench.links(q, { with: { p: 'intent_in', c: 'id', u: 'p.entity_creator' }, entity_type: LISTED, entity_out: some, 'p.body': mench.SOME }, `l.id AS link, l.entity_out, l.intent_out, l.value, p.id, p.hashtag, p.body, c.time, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`, 'l.id DESC', 200)).map(r => ({ id: N(r.id), h: r.hashtag, link: N(r.link), list: N(r.entity_out), within: h.nodes.get(N(r.intent_out)) || null, why: r.value || '', by: { h: r.handle, name: r.name }, time: new Date(r.time).toISOString(), x: law.read(r.body, h.fields) }));
  }

  /** What an answer is told of it, or '' where it is not asked for any @param {any} me @param {{ agent?: any, intent?: number }} of */
  async function told(me, { agent = null, intent = 0 }) {
    const t = await ids(); if (!t.waits || !me || !skill.has(HOW) || !(await can(me.id, 'MayChangeIntents'))) return ''; const crew = agents();
    const asked = agent ? !!crew && (await crew.armed(agent, me)).names.some(x => N(x.id) === t.waits) : (await mench.links(q, { intent_in: N(intent), entity_in: t.waits, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length > 0; if (!asked) return '';
    const h = await law.now(), mine = await placesOf(h, me), rules = [...new Set(mine.flatMap(m => law.over(m.p, m.city || -1)))], groups = new Map(); for (const r of rules) groups.set(r.where, [...(groups.get(r.where) || []), r]);
    const say = r => '- #' + r.hashtag + ' ' + r.title + (r.value && !r.title.includes(r.value) ? ' (' + r.value + ')' : '') + (r.cite ? ' [' + r.cite + ']' : ''), acts = [...new Set(mine.flatMap(m => [...upOf(m.p).flatMap(p => p.laws), ...m.p.cities.filter(c => c.place === m.city)]))];
    const again = (await turned(h, t)).sort((a, b) => N(rules.includes(b.r)) - N(rules.includes(a.r))).slice(0, MOST.again), texts = await Promise.all(again.map(async x => { const its = await check.said(x.r).catch(() => ''); return say(x.r) + (x.r.changes ? '\n  ' + x.r.changes : '') + (x.said && !DAY.test(x.said) ? '\n  ' + inert(x.said) : '') + '\n  ' + (x.r.url || '') + '\n  ' + (its ? '"""' + inert(its) + '"""' : Sx('SayItsPageCannotBeReadByAProgramOpenItYourself2vze', "Its page cannot be read by a program: open it yourself")); }));
    const past = (await proposed(h, [t.waits, t.left])).slice(0, 40).map(x => '- ' + (isRule(x.within) ? '#' + x.within.hashtag + ' ' : '') + x.x.title + (x.x.value ? ' (' + x.x.value + ')' : ''));
    return skill(HOW, { day: today(), member: me.handle, places: mine.map(m => '- @' + m.handle + ' ' + [...new Set([m.name, ...upOf(m.p).map(p => (h.names.get(p.id) || {}).name)])].join(', ') + ': ' + m.n).join('\n') || '-', rules: [...groups].map(([where, list]) => where + '\n' + list.map(say).join('\n')).join('\n') || '-', acts: acts.map(l => '#' + l.hashtag + ' ' + l.title).join('; ') || '-',
      answers: h.questions.map(x => '- ' + x.title + ' ' + x.answers.map(a => '#' + a.hashtag + ' ' + a.title).join('; ')).join('\n'), again: texts.join('\n'), settled: past.join('\n'), most: MOST.rows });
  }

  /** What an answer handed over is kept, each as an intent of the AI model `by` @param {any} site @param {any} me @param {{ answer: { id: number, hashtag: string }, by: number, rows: any[] }} got */
  async function keep(site, me, { answer, by, rows }) {
    const t = await ids(), h = await law.now(), past = await proposed(h, [t.waits, t.left]), again = await turned(h, t), day = today(), done = { kept: 0, same: 0, left: 0 }; if (!t.waits) return done;
    for (const x of rows.slice(0, MOST.rows)) {
      const r = tagged(h, x.rule), rule = isRule(r) ? r : null; if (rule && /^(yes|true)$/i.test(String(x.same || ''))) { const its = again.filter(y => y.r === rule); if (its.length) { await settled(site, t, rule, by); done.same++; } continue; }
      const a = tagged(h, x.answer), begin = rule ? { r: rule, within: rule.id } : await fresh(h, x), next = begin && drafted(begin.r, x, { today: day, read: t.read, answer: a && h.answers.has(a.id) ? a.id : 0 });
      if (!next || past.some(y => y.within && y.within.id === begin.within && y.x.title === next.title && (y.x.value || '') === (next.value || '') && (y.x.changes || '') === (next.changes || ''))) { done.left++; continue; }
      const ents = next.ents.filter(id => id !== t.law && id !== t.skill), by$ = await named(h, [...ents, next.up, next.sure]), text = textOf({ ...next, ents }, by$, ['+#' + answer.hashtag]) + '\n;@' + me.handle, made = await pub.publish(pool, q, { site, me: { id: by, admin: false }, text, language: 'en' });
      await mench.write(q, site.id, by, LISTED, { entity_in: me.id, entity_out: t.waits, intent_in: N(made.id), intent_out: begin.within, value: one(x.why, 500) || null }); done.kept++;
    }
    log('[law] of ' + rows.length + ' changes an answer to member ' + me.id + ' handed over, ' + done.kept + ' wait for a yes, ' + done.same + ' rules still say the same, ' + done.left + ' say nothing new or lack something'); return done;
  }
  // what a new rule begins with: the place it is of, what it is to be part of, and who enforces what else stands there. A city none of whose rules are held yet is part of its state
  async function fresh(h, x) {
    const w = bare(x.place), known = w ? law.placeOf(h, '@' + w) : null, [u] = !known && w ? await mench.entities(q, { named: w }, 'id') : [], s = known || (u ? law.standing(h, [N(u.id), ...await above(q, N(u.id))]) : null); if (!s) return null;
    const town = known ? s.p.cities.find(c => c.place === s.city) : null, act = town || (known ? s.p.laws.find(l => l.id === (tagged(h, x.part_of) || {}).id) || s.p.laws[0] : null), near = (act ? act.rules : []).flatMap(r => r.who), who = [...new Set(near)].sort((a, b) => near.filter(y => y === b).length - near.filter(y => y === a).length).slice(0, 1);
    return { within: act ? act.id : s.p.node.id, r: { fresh: true, ents: [...who, s.p.app, town ? town.place : known ? s.p.id : N(u.id)].filter(Boolean), of: s.p.id } };
  }

  const past = x => isRule(x.within) && x.within.version > x.link;      // the rule was written anew since: what was proposed before that waits no more
  const settled = async (site, t, rule, by) => mench.takeBack(q, site.id, by, (await mench.links(q, { if: onList('l', t.changed) + ' AND l.intent_in = :r', given: { r: rule.id } }, 'l.id')).map(l => N(l.id)));      // read again, a rule still says the same: it comes off that list
  /** The answer to what waits: { proposal, yes }, or to a rule that is to be read again: { rule, same: true } @param {any} site @param {any} me @param {any} body */
  async function decide(site, me, body = {}) {
    if (!me || me.viaKey || me.viaLoop || !(await can(me.id, 'MayChangeIntents'))) throw new pub.Refuse(Sx('SaySignInFirst', "Sign in first")); const t = await ids(), h = await law.now();
    if (body.same === true) { const r = tagged(h, body.rule); if (isRule(r)) await settled(site, t, r, me.id); return { ok: true, rule: '' }; }
    const x = (await proposed(h, [t.waits])).find(y => low(y.h) === bare(body.proposal)); if (!x || !x.within || past(x)) throw new pub.Say(Sx('SayThatChangeDoesNotWaitAnyMore', "That change does not wait any more"));
    let rule = isRule(x.within) ? x.within.hashtag : '';
    if (body.yes === true) {
      const who = x.x.ents.filter(id => h.lists.has(id)), ents = [...who, t.skill, t.law, ...x.x.ents.filter(id => !h.lists.has(id))], by = await named(h, [...ents, x.x.up, x.x.sure]), text = textOf({ ...x.x, ents }, by);
      if (rule) await write(site, me, { text, edit: String(x.within.id) });
      else { rule = (await write(site, me, { text })).hashtag; const place = x.x.ents[x.x.ents.length - 1], own = x.within.law && x.within.law !== place ? place : 0; await join(site, me, h, x.within, own ? await town(site, me, h, x.within, own, rule, by, t) : rule); }
    }
    await mench.write(q, site.id, me.id, LISTED, { entity_in: me.id, entity_out: body.yes === true ? t.taken || t.waits : t.left || t.waits, intent_in: x.id, intent_out: x.within.id, value: x.why || null, replaces: x.link });
    log('[law] member ' + me.id + (body.yes === true ? ' said yes to' : ' left out') + ' a change of the law'); return { ok: true, rule: body.yes === true ? rule : '' };
  }
  // the intent of a law, a city or a place leads to one more, on the line after those it leads to
  async function join(site, me, h, node, tag) {
    const [p] = await mench.intents(q, { id: node.id }, 'id, body'), lines = pub.named(String(p.body || ''), await pub.lookup(q, [p.body], [])).split('\n'), last = lines.reduce((at, l, i) => (/^#\w/.test(l.trim()) ? i : at), -1); lines.splice(last < 0 ? lines.length : last + 1, 0, '#' + tag); await write(site, me, { text: lines.join('\n'), edit: String(node.id) });
  }
  // the intent of a city that held no rule of its own until now
  async function town(site, me, h, node, place, rule, by, t) { const [u] = await mench.entities(q, { id: place }, `coalesce(nullif(name, ''), handle) AS name`), p = h.places.get(node.law), its = await named(h, [t.skill, t.law, p.app, place]);
    return (await write(site, me, { text: [Sx('SayTheRulesOfForShortTermRentals50tg', "The rules of {} for short-term rentals", u.name), Sx('SayTheCitysOwnRulesTheLawOfAndFederalLawHoldThe1w9l', "The city’s own rules. The law of {} and federal law hold there as well.", (h.names.get(p.id) || {}).name), '', '#' + rule, ...[t.skill, t.law, p.app, place].map(id => '@' + its.at(id))].join('\n') })).hashtag; }

  /** What the page says of what changed, in a place or in all of them @param {any} me @param {any} [place] */
  async function updates(me, place = null) {
    const h = await law.now(), t = await ids(), s = place ? law.placeOf(h, place) : null, among = s ? new Set(law.over(s.p, s.city)) : null, here = r => !among || among.has(r), day = today(), may = !!me && !me.viaKey && await can(me.id, 'MayChangeIntents'), line = r => law.line(h, r);
    const on = async list => (list ? await mench.links(q, { if: onList('l', list) }, 'l.id, l.intent_in, l.value', 'l.id') : []), its = h.rules.filter(here), pagesOf = ls => { const some = new Set(ls.map(l => N(l.intent_in))); return new Set(its.filter(r => r.url && some.has(r.id)).map(r => r.url)).size; }, pages = new Set(its.filter(r => r.url).map(r => r.url)),
      again$ = new Map((await on(t.twice)).map(l => [N(l.intent_in), l])), twice = its.filter(r => { const l = again$.get(r.id); return l && N(l.id) > r.version && (l.value || '').length === 10; }).length, waits = may ? (await proposed(h, [t.waits])).filter(x => x.within && !past(x)) : [], mine = waits.length ? await placesOf(h, me) : [], read = (await turned(h, t)).filter(x => here(x.r));
    return { ok: true, loops: (await loops(me).catch(() => ({ loops: [] }))).loops || [], pages: pages.size, looked: pagesOf(await on(t.seen)), shut: pagesOf(await on(t.shut)), days: MOST.days, rules: its.length, twice, may,
      waits: waits.map(x => { const r = isRule(x.within) ? x.within : null, place = x.x.ents[x.x.ents.length - 1], of = r ? r.of : (h.rules.find(y => x.within.kids.includes(y.id)) || { of: x.within.law || 0 }).of; return { h: x.h, t: x.x.title, w: x.x.when, x: x.x.says, cite: x.x.cite || undefined, v: x.x.value || undefined, url: x.x.url || undefined, changes: x.x.changes || undefined, why: x.why, by: x.by, time: x.time, was: r ? { ...line(r), w: r.when } : undefined, part: r ? undefined : x.within.title, homes: touched(mine, { of, place, city: place !== of }) }; }),
      again: read.slice(0, MOST.shown).map(x => ({ ...line(x.r), said: x.said, time: x.time })), agains: read.length, coming: h.rules.filter(r => here(r) && DAY.test(r.changes || '') && r.changes.slice(0, 10) > day).sort((a, b) => (a.changes < b.changes ? -1 : 1)).slice(0, MOST.shown).map(line),
      lately: h.rules.filter(r => here(r) && r.version !== r.id).sort((a, b) => b.version - a.version).slice(0, MOST.shown).map(r => ({ ...line(r), time: r.time })) };
  }
  /** What these answers of an agent handed over that still waits, for whoever may say yes to it: Map(the answer's number → { n, law: true }) @param {any} me @param {number[]} answers */
  async function shown(me, answers) {
    const t = await ids(), out = new Map(); if (!t.waits || !answers.length || !me || !(await can(me.id, 'MayChangeIntents'))) return out;
    for (const r of await mench.links(q, { entity_type: REPLY, intent_out: answers, entity_in: mench.NONE, entity_out: mench.NONE, by: '1', if: 'EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = l.intent_in AND ' + onList('w', t.waits) + ')' }, 'l.intent_out AS id, count(DISTINCT l.intent_in) AS n')) out.set(N(r.id), { n: N(r.n), law: true }); return out;
  }
  return { told, keep, decide, updates, shown };
};
require('../numbers').live(module.exports, { textOf, drafted });
