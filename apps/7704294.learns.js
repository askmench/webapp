// App 7704294 on mench.com, Genie AI: what it learns from the answers a person wrote, and which topics it asks to answer alone.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A few times a day (server.js, JobGenieLearns), in the hours in which people are told things (@HourMembersAreToldFrom, @HourMembersAreToldUntil, on the clock of the space), for whoever has reading on
   and runs the space, and only for what they read themselves.

     a better skill    people changed what Genie AI wrote, set it aside or answered in its place, @GuestsBeforeABetterSkill of them about the same thing. The skill that answers it is held against what was
                       answered instead, by the AI model that reads for this member, and where the rule turned out to be another one it writes the skill anew
     a new skill       @GuestsBeforeANewSkill guests asked for the same, a person answered them, and no skill does
     nothing           only the wording differed, or it was about one guest: that is noted, so that the same answers are not asked about again

   What it writes is a suggestion, and no skill: an intent of the model, kept to the space, that references @GenieLearned with how many guests it is about (0: nothing to change) and @GenieSuggestsBecause with
   why, and leads to the want it is for, to the skill it betters (@GenieSkillUsed) and to the readings it was learned from. Whoever may approve the skills of the space reads it whole, changes it where they like,
   and with their yes it is written as a skill of theirs (answer). What they said stands on @ApprovedSkills or @DeclinedSkills, as of any suggestion (apps/7704290.js).

   A topic asks to go out alone once as many of its answers were looked at, and as many of those right, as Genie Scorecard asks for (apps/7970735.js, fit): the want stands on the list
   @GenieAsksToAnswerAlone for the space, its number how many were looked at and its value how sure it would have to be. With a yes it goes out alone (setAuto, apps/7704294.js). With a no, or where it is taken back
   later, it stands on @GenieKeepsAsking, and is asked about again once @AnswersBeforeGenieAsksAgain more were looked at. One that goes out alone, and was wrong in @WrongAnswersBeforeATopicWaits of its latest
   ten answers, waits for a person again by itself, and whoever runs the space is told. */
const mench = require('../interactions'), zones = require('../zones');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { MENTION, NEXT, REPLY, INCLUDES_ANY: ONLY, LISTED_INTENT: LISTED } = require('../ids'), { within, wrote, among, no } = require('../rights');
const SENDS = 'MayLetGenieSend', APPROVES = 'MayApproveSkills';      // who says whether a topic goes out alone, and who says yes to a skill it suggests: whoever runs the space, and whoever was given that there (rights.js)
const { parse } = require('./7704290'), { spoken } = require('./3541686'), S = require('./7970735'), Wants = require('./7704294.wants'), Holds = require('./7704294.holds');
const skill = require('../skills').reads({ ProposeASkillFromAnswers: { needs: 'want, guests', may: 'says, space, name, when, how, facts', lists: { cases: 'asked, answered, draft?' }, holds: ['"change"', '"why"', '"name"', '"when"', '"how"'], both: true } });      // what the model is told, as Mench has it
const MAY = require('../numbers')({ back: 'DaysGenieLearnsFrom', better: 'GuestsBeforeABetterSkill', anew: 'GuestsBeforeANewSkill', most: 'SkillsGenieSuggestsADay', again: 'AnswersBeforeGenieAsksAgain', wrong: 'WrongAnswersBeforeATopicWaits', from: 'HourMembersAreToldFrom', until: 'HourMembersAreToldUntil' });
const N = Number, BORN = { learned: 'GenieLearned', because: 'GenieSuggestsBecause', asks: 'GenieAsksToAnswerAlone', kept: 'GenieKeepsAsking', yes: 'ApprovedSkills', no: 'DeclinedSkills' };
const CASES = 12, OPENED = 200, LATEST = 10, DAY = 86400000, SOON = 3 * 86400;      // CASES: how many conversations one question holds. OPENED: how many are opened in one look, the newest first. SOON: how many seconds after a guest wrote an answer still counts as one to them

/* ---------- the rules: pure: no database ---------- */
const one = (v, most) => String(v ?? '').replace(/[​⁠]/g, '').replace(/\s+/g, ' ').trim().slice(0, most);
/** What a person answered this message with, of all that went out before the guest wrote again: what somebody of the team wrote, or where nobody is named as its writer the first. `not`: the AI model that read it, whose words are none.
    { text, at: seconds, by: is its writer known }, or null where nothing went out in three days @param {any} th an opened conversation @param {number} message @param {string} [not] */
function answeredWith(th, message, not = '') {
  const said = spoken(th), i = said.findIndex(m => N(m.no) === N(message)); if (i < 0) return null; let j = i + 1; while (j < said.length && said[j].way === 'in') j++;
  const out = []; for (; j < said.length && said[j].way !== 'in'; j++) if (said[j].sec - said[i].sec <= SOON && !(not && said[j].by && said[j].by.handle === not) && one(said[j].text, 9)) out.push(said[j]);
  const by = out.filter(m => m.by), use = by.length ? by : out.slice(0, 1); return use.length ? { text: one(use.map(m => m.text).join('\n'), 1500), at: use[use.length - 1].sec, by: by.length > 0 } : null;
}
const wordsIn = v => new Set(one(v, 4000).toLowerCase().match(/\p{L}{3,}/gu) || []), alike = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n >= 5 && n / (a.size + b.size - n) >= 0.7; };
/** What nobody is named as the writer of, and went to more guests than one in nearly the same words, is what a program sends everybody: it answers nobody @param {any[]} cases */
function byPeople(cases) { const all = cases.map(c => wordsIn(c.answered)); return cases.filter((c, i) => c.by || !cases.some((o, k) => o.head !== c.head && alike(all[i], all[k]))); }
/** What the model makes of them: { change: 'better' | 'new' | 'none', why, name, when, how }, or null where it cannot be read @param {string} raw */
function readProposal(raw) {
  const words = String(raw || '').replace(/\r/g, ''), a = words.indexOf('{'), b = words.lastIndexOf('}'); let j = null; try { j = JSON.parse(words.slice(a, b + 1)); } catch (e) { return null; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null; const how = String(j.how ?? '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim(), x = { change: String(j.change || '').toLowerCase(), why: one(j.why, 400), name: one(j.name, 120), when: one(j.when, 400), how: how.slice(0, 4000) };
  return ['better', 'new'].includes(x.change) && x.name.length > 2 && x.how.length > 2 ? x : { ...x, change: 'none' };
}
/** How sure Genie AI has to be of a topic, by what it was right with: the lowest ten from which on enough of them were right. 0 where none is @param {any[]} list its readings @param {{ looked: number, right: number }} need */
function sureEnough(list, need) {
  for (const from of [50, 60, 70, 80, 90]) { const of = list.filter(x => x.reply && x.confidence >= from).map(S.wasRight).filter(Boolean); if (of.length >= need.looked && of.filter(w => w === 'good').length * 100 >= need.right * of.length) return from; }
  return 0;
}
/** Of the latest ten answers of a topic that goes out alone, as sure as it has to be, how many were wrong @param {any[]} list its readings, the newest first @param {number} sure @returns {{ of: number, wrong: number }} */
function wrongLately(list, sure) { const last = list.filter(x => x.reply && x.confidence >= sure).map(x => S.wasRight(x) || (x.states.some(s => s.state === 'auto') ? 'went' : '')).filter(Boolean).slice(0, LATEST); return { of: last.length, wrong: last.filter(w => w === 'bad').length }; }

/* `genie`: { lookBack, autoOf, setAuto, person, entities, withHandle, feature } of apps/7704294.js */
module.exports = ({ q, pool, pub, born, skills, wants, inbox, ai, genie, tell = () => {}, page = async () => '', log = () => {}, now = () => Date.now() }) => {
  const Say = pub.Say, NEED = require('../numbers')({ looked: 'AnswersBeforeATopicGoesAlone', right: 'PercentRightForATopicToGoAlone' });
  const holds = Holds({ q, inbox, ai, genie, answered: answeredWith, people: byPeople, log, now });
  const ids = async () => { const at = await born.idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(at[h.toLowerCase()]) || 0])); };
  // what was said for a space by whoever could say it then
  const listed = async (p, action, lists, more = {}) => mench.links(q, { entity_type: LISTED, entity_out: lists, entity_in: N(p.id), if: await wrote('l', action, p.runners, undefined, p.id), ...more }, 'l.id, l.intent_in, l.entity_out, l.num, l.value', 'l.id');

  // what Genie AI made of the answers of a space: [{ id, version, tag, guests, why, want, was: the hashtag of the skill it betters, body, time, said: 'yes' | 'no' | '' }], the newest first. One that is about nobody (guests 0) was looked at, and changes nothing
  async function suggested(p) {
    const U = await ids(); if (!U.learned) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: U.learned, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_type = ${ONLY} AND k.entity_in = :space::bigint)`, given: { space: N(p.id) } },
      'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, l.value, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time', 'p.id DESC', 400), models = new Set((rows.length ? await ai.modelsAmong([...new Set(rows.map(r => N(r.creator)))]) : []).map(m => N(m.id))), mine = rows.filter(r => models.has(N(r.creator)));
    if (!mine.length) return []; const at = mine.map(r => N(r.id)), used = (await genie.entities()).skill;
    const to = new Map((await mench.links(q, { entity_type: REPLY, intent_in: at, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out', 'l.id DESC')).map(l => [N(l.intent_in), N(l.intent_out)]));
    const says = new Map((await mench.links(q, { entity_type: MENTION, intent_in: at, entity_in: [used, U.because].filter(Boolean), value: mench.SOME }, 'l.intent_in, l.entity_in, l.value')).map(l => [N(l.intent_in) + ':' + N(l.entity_in), one(l.value, 500)])), said = new Map((U.yes && U.no ? await listed(p, APPROVES, [U.yes, U.no], { intent_in: at }) : []).map(l => [N(l.intent_in), N(l.entity_out) === U.yes ? 'yes' : 'no']));
    return mine.map(r => { const id = N(r.id), of = k => says.get(id + ':' + k) || ''; return { id, version: N(r.version), tag: r.hashtag, guests: N(one(r.value, 9)) || 0, why: of(U.because), want: to.get(id) || 0, was: of(used).replace(/^#/, ''), body: r.body, time: r.time, said: said.get(id) || '' }; });
  }

  /* ---------- a few times a day ---------- */
  // What guests asked in a space, and what a person answered in place of what Genie AI wrote, by what they wanted: Map(the want's id → [{ tag, head, asked, draft, answered, edited, by }]), of those enough guests asked for. `least(want)`: how many
  // that is. What was answered before the latest word about a want was looked at then
  async function cases(site, me, all, had, least) {
    const last = new Map(), by = new Map(), open = new Map(); for (const s of had) last.set(s.want, Math.max(last.get(s.want) || 0, Date.parse(s.time) / 1000 || 0));
    for (const x of all) { const state = (x.states[0] || {}).state; if (x.wantId && x.said !== 'good' && (x.said || x.held !== 'good') && !['sent', 'auto'].includes(state)) open.set(x.wantId, [...(open.get(x.wantId) || []), { ...x, edited: state === 'edited' }]); }
    const guests = list => new Set(list.map(x => x.head)).size, some = [...open].filter(([w, list]) => guests(list) >= least(w)).flatMap(([, list]) => list).sort((a, b) => b.id - a.id).slice(0, OPENED); if (!some.length) return by;
    const heads = new Map((await mench.intents(q, { id: [...new Set(some.map(x => x.head))] }, 'id, hashtag')).map(h => [N(h.id), h.hashtag])), threads = new Map(), out = [];
    for (const x of some) { const tag = heads.get(x.head); if (!tag) continue; if (!threads.has(tag)) threads.set(tag, await inbox.thread(site, me, tag).catch(() => null)); const th = threads.get(tag), a = th && th.ok ? answeredWith(th, x.message, (x.by || {}).handle) : null;
      if (a && a.at > (last.get(x.wantId) || 0)) out.push({ tag: x.tag, head: x.head, want: x.wantId, asked: x.asked, draft: x.reply || '', answered: a.text, edited: x.edited, by: a.by || x.edited }); }
    for (const c of byPeople(out)) by.set(c.want, [...(by.get(c.want) || []), c]); return new Map([...by].filter(([w, list]) => guests(list) >= least(w)));
  }
  // One question about one want: what was answered held against the skill there is. Is it a suggestion?
  async function learn(site, me, p, w, its, s) {
    const guests = new Set(its.map(c => c.head)).size, U = await genie.entities(), at = await ids(), names = new Map((await mench.entities(q, { id: [at.learned, at.because].filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle]));
    const facts = s ? [...new Set([...String(s.how).matchAll(/(?:^|[^\w@])(@[A-Za-z0-9_]+)/g)].map(m => m[1]))].join(', ') : '', same = (a, b) => one(a, 9000) === one(b, 9000); let found = null;
    const made = await ai.feature(site, me, genie.feature, { ...skill.both('ProposeASkillFromAnswers', { space: p.name, want: w.name, says: w.says, guests: String(guests), name: s ? s.name : '', when: s ? s.when : '', how: s ? s.how : '', facts, cases: its.slice(0, CASES).map(c => ({ asked: one(c.asked, 800), answered: c.answered, draft: one(c.draft, 1200) })) }),
      limits: [';@' + p.handle], title: () => (found.change === 'none' ? Sx('SayNothingToChange7z8w', "Nothing to change: {}", w.name) : found.name),
      // (what cannot be read changes nothing, and is noted as that: asked again, it would be paid for again)
      reshape: raw => { found = readProposal(raw) || { change: 'none', why: Sx('SayWhatItWroteCouldNotBeRead', "What it wrote could not be read") }; if (found.change !== 'none' && s && same(found.how, s.how) && same(found.when, s.when)) found.change = 'none'; return found.change === 'none' ? found.why || Sx('SayTheSkillSaysWhatWasAnswered', "The {skill} says what was answered") : (found.when || w.says || w.name) + '\n\n' + found.how; },
      more: () => { const on = found.change !== 'none'; return ['@' + names.get(at.learned) + ' ' + (on ? guests : 0), ...(on && found.why && at.because ? ['@' + names.get(at.because) + ' ' + found.why.replace(/[@#]/g, '')] : []), '+#' + w.tag, ...(on && s ? ['@' + U.handle('skill') + ' ' + s.hashtag] : []), ...its.slice(0, CASES).map(c => '#' + c.tag)]; } });
    log('[genie] what ' + guests + ' guests were answered about #' + w.tag + ' in space ' + p.id + ': ' + (made ? found.change : 'nobody reads for member ' + me.id)); return !!made && found.change !== 'none';
  }
  /** What changed for one member and a space they run: the skills suggested, and the topics that ask to go out alone or wait for a person again. { skills, asks, waits }: names @param {any} site @param {any} me @param {any} p */
  async function look(site, me, p) {
    const out = { skills: [], asks: [], waits: [] }, all = p.listings === null ? null : await genie.lookBack(me, { days: MAY.back }); if (!all) return out;      // (the listings are still being read: which home a skill is for is not known yet)
    const tree = await wants.tree(p), at = new Map(tree.map(w => [w.tag.toLowerCase(), w.id])), mine = all.filter(x => x.space === p.id).map(x => ({ ...x, wantId: (x.want && at.get(x.want.tag.toLowerCase())) || 0 })); if (!mine.length) return out;
    // what the team answered without a draft says whether it would have done: first, since an answer that says the same is none to learn from
    await holds.hold(site, me, p, mine).catch(e => log('[genie] no draft of space ' + p.id + ' was held against what was sent: ' + String(e && e.message).slice(0, 200)));
    // the skills: what most guests asked about first, some a day, and nothing about what waits for a yes already
    const U = await ids(), had = await suggested(p), waits = new Set(had.filter(s => s.guests && !s.said).map(s => s.want)), right = Wants.answering(tree, await wants.linked(p, await skills.forSpace(p, p.listings || []), tree), null), guests = its => new Set(its.map(c => c.head)).size;
    let left = MAY.most - had.filter(s => now() - Date.parse(s.time) < DAY).length;
    if (U.learned && left > 0) for (const [id, its] of [...await cases(site, me, mine.filter(x => !waits.has(x.wantId)), had, w => (right.has(w) ? MAY.better : MAY.anew))].sort((a, b) => guests(b[1]) - guests(a[1]))) {
      if (left-- <= 0) break; const w = tree.find(x => x.id === id), s = right.get(id);
      try { if (await learn(site, me, p, w, its, s ? s.skill : null)) out.skills.push(w.name); } catch (e) { log('[genie] nothing was learned about #' + w.tag + ' in space ' + p.id + ': ' + String(e && e.message).slice(0, 200)); break; }
    }
    // the topics. (Where whatever a guest wants goes out alone, there is none to ask about)
    const auto = await genie.autoOf(p), again = S.askedAgain(mine), word = new Map(U.asks && U.kept ? (await listed(p, SENDS, [U.asks, U.kept], { intent_in: tree.map(w => w.id) })).map(l => [N(l.intent_in), l]) : []);
    if (U.asks && U.kept && !auto.on) for (const w of tree) {
      const its = mine.filter(x => x.wantId === w.id), t = S.tally(its, again), goes = auto.topics.find(x => x.id === w.id), had$ = word.get(w.id);
      if (goes) { const l = wrongLately(its, goes.sure); if (l.wrong >= MAY.wrong) { await genie.setAuto(site, me, { space: p.handle, topic: w.tag, on: false }); out.waits.push(w.name); await told(p, SENDS, 'waits' + w.id, Sx('SayGenieAsksYouAgainBeforeItAnswers', "{Genie} asks you again before it answers"), Sx('SayOfItsLatestAnswersWereWrong86dk', "{}: {} of its latest {} answers were wrong", w.name, l.wrong, l.of)); } continue; }
      if ((had$ && (N(had$.entity_out) === U.asks || its.filter(x => x.id > N(had$.id) && S.wasRight(x)).length < MAY.again)) || S.fit(t, right.has(w.id) || t.answers > 0) !== 'ready') continue;
      const sure = sureEnough(its, NEED); if (sure) { await say(site, me, p, U, w.id, U.asks, t.looked, String(sure)); out.asks.push(w.name); }
    }
    if (out.asks.length) await told(p, SENDS, 'asks', out.asks.length === 1 ? Sx('SayMayGenieAnswerThisAlone0qne', "May {Genie} answer this alone?") : Sx('SayMayGenieAnswerTheseAlone7ccg', "May {Genie} answer these {} alone?", out.asks.length), out.asks.join('. '));
    if (out.skills.length) await told(p, APPROVES, 'learned', out.skills.length === 1 ? Sx('SayGenieSuggestsASkill', "{Genie} suggests {a skill}") : Sx('SayGenieSuggestsSkills4zwk', "{Genie} suggests {} {skills}", out.skills.length), out.skills.join('. '));
    return out;
  }
  const told = async (p, action, about, title, body) => { const to = await page().catch(() => ''); for (const id of new Set([...p.runners, ...await among(action, p.people || [], p.id)].map(N))) tell(id, { title, body, to, tag: 'genie' + p.id + about }); };
  // the one word about a topic of a space: that it asks, or that it goes on asking its people; `list` 0 takes it back
  async function say(site, me, p, U, want, list, num, value) {
    const had = (await listed(p, SENDS, [U.asks, U.kept], { intent_in: want })).map(l => N(l.id)), last = list ? had.pop() : undefined;
    if (list) await mench.write(q, site.id, me.id, LISTED, { entity_out: list, entity_in: N(p.id), intent_in: want, num, value, replaces: last }); if (had.length) await mench.takeBack(q, site.id, me.id, had);
  }
  /** A topic was let out alone, or taken back, by whoever may say so or by what stands above: it asks no more, or goes on asking them */
  async function said(site, me, p, want, on) { const U = await ids(); if (U.asks && U.kept) await say(site, me, p, U, want, on ? 0 : U.kept); }
  // For everyone who has reading on, of each space they run. In words, or '' where there was nothing
  async function run(site) {
    const z = await zones.now(q), n = { skills: 0, asks: 0, waits: 0 };
    for (const id of await ai.featureOnFor(genie.feature)) { const me = await genie.withHandle({ id }); if (!me.handle || !(await ai.featureBy(me, genie.feature))) continue;
      for (const p of (await skills.spacesOf(me)).filter(p => p.runs)) { const time = zones.timeIn(z.of(p.id), now()); if (time < zones.oclock(MAY.from) || time >= zones.oclock(MAY.until)) continue;
        const r = await look(site, me, p).catch(e => { log('[genie] nothing was learned in space ' + p.id + ': ' + String(e && e.message).slice(0, 200)); return null; }); if (r) for (const k of Object.keys(n)) n[k] += r[k].length; } }
    return [n.skills && (n.skills === 1 ? Sx('Say1SkillSuggested69e0', "1 {skill} suggested") : Sx('SaySkillsSuggested6auy', "{} {skills} suggested", n.skills)), n.asks && (n.asks === 1 ? Sx('Say1TopicAsksToGoOutAlone7vpd', "1 topic asks to go out alone") : Sx('SayTopicsAskToGoOutAlone4f7q', "{} topics ask to go out alone", n.asks)), n.waits && (n.waits === 1 ? Sx('Say1TopicWaitsForAPersonAgain43w9', "1 topic waits for a person again") : Sx('SayTopicsWaitForAPersonAgain7zpv', "{} topics wait for a person again", n.waits))].filter(Boolean).join(', ');
  }

  /* ---------- what waits for whoever may say yes ---------- */
  /** { skills: [{ tag, version, guests, why, want, name, when, how, was: { tag, name, when, how } | null, time }], outs: [{ topic, name, looked, sure }], right: of a hundred, how many had to be right, days }: each only where this member may say yes to it @param {any} me @param {any} p */
  async function waiting(me, p) {
    const none = { skills: [], outs: [] }, [reads, lets] = [within(me, APPROVES, p), within(me, SENDS, p)]; if (!reads && !lets) return none; const U = await ids(); if (!U.learned || !U.asks || !U.kept) return none;
    const [had, asks, auto] = await Promise.all([reads ? suggested(p) : [], lets ? listed(p, SENDS, [U.asks]) : [], genie.autoOf(p)]), open = had.filter(s => s.guests && !s.said); if (!open.length && !asks.length) return none;
    const tree = await wants.tree(p), at = new Map(tree.map(w => [w.id, w])), have = open.some(s => s.was) ? await skills.forSpace(p, p.listings || []) : [], names = open.length ? await pub.lookup(q, open.map(s => s.body), []) : null;
    return { skills: open.filter(s => at.has(s.want)).map(s => { const x = parse(pub.named(s.body, names)), w = at.get(s.want), of = s.was ? have.find(y => y.hashtag.toLowerCase() === s.was.toLowerCase()) : null;
        return { tag: s.tag, version: s.version, guests: s.guests, why: s.why, want: { tag: w.tag, name: w.name }, name: x.name, when: x.when, how: x.how, was: of ? { tag: of.hashtag, name: of.name, when: of.when, how: of.how } : null, time: s.time }; }),
      outs: auto.on ? [] : asks.filter(l => at.has(N(l.intent_in)) && !auto.topics.some(t => t.id === N(l.intent_in))).map(l => { const w = at.get(N(l.intent_in)); return { topic: w.tag, name: w.name, looked: N(l.num), sure: N(l.value) || 0 }; }), right: NEED.right, days: MAY.back };
  }
  const spaceOf = async (me, space, action) => { const want = String(space || '').replace(/^@/, '').toLowerCase(), p = (await skills.spacesOf(me)).find(x => x.handle.toLowerCase() === want); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours")); if (!within(me, action, p)) throw new Say(no(p.name)); return p; };
  const theOne = async (me, space, tag) => { const p = await spaceOf(me, space, APPROVES), s = (await suggested(p)).find(x => x.tag.toLowerCase() === String(tag || '').replace(/^#/, '').toLowerCase()); if (!s || !s.guests || s.said) throw new Say(Sx('SayThatSuggestionWaitsNoLonger', "That suggestion waits no longer")); return { p, s }; };
  // GET /api/genieai/learned?space=&skill=: what each guest asked, and what they were answered, of one that waits
  async function behind(site, me, { space = '', skill: tag = '' } = {}) {
    if (!me || me.viaKey) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first"));
    const { p, s } = await theOne(me, space, tag), from = new Set((await mench.links(q, { entity_type: NEXT, intent_in: s.id, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_out')).map(l => N(l.intent_out)));
    const all = ((await genie.lookBack(me)) || []).filter(x => x.space === p.id && from.has(x.id)), heads = new Map((all.length ? await mench.intents(q, { id: [...new Set(all.map(x => x.head))] }, 'id, hashtag') : []).map(h => [N(h.id), h.hashtag])), cases = [];
    for (const x of all) { const th = heads.has(x.head) ? await inbox.thread(site, me, heads.get(x.head)).catch(() => null) : null, a = th && th.ok ? answeredWith(th, x.message, (x.by || {}).handle) : null; if (a) cases.push({ thread: heads.get(x.head), listing: x.listing, time: x.time, asked: x.asked, answered: a.text }); }
    return { ok: true, cases };
  }
  /** POST { do: 'learned', space, skill, version, yes, name, when, how }: a yes writes it as a skill of theirs, in the words that stand in the window; a no sets it aside. { do: 'alone', space, topic, yes, sure, confirmed }: whether a topic goes out alone */
  async function answer(site, me, body = {}) {
    genie.person(me);
    if (body.do === 'alone') { const p = await spaceOf(me, body.space, SENDS), U = await ids(), w = (await wants.tree(p)).find(x => x.tag.toLowerCase() === String(body.topic || '').replace(/^#/, '').toLowerCase()); if (!w || !(await listed(p, SENDS, [U.asks], { intent_in: w.id })).length) throw new Say(Sx('SayThatTopicAsksNoLonger', "That topic asks no longer"));
      if (body.yes === true) await genie.setAuto(site, me, { space: p.handle, topic: w.tag, on: true, sure: body.sure, confirmed: body.confirmed }); else await said(site, me, p, w.id, false); return { ok: true }; }
    const { p, s } = await theOne(me, body.space, body.skill), U = await ids(); if (N(body.version) !== s.version) throw new Say(Sx('SayItWasChangedSinceYouReadItReadItOnceMore6xe0', "It was changed since you read it. Read it once more")); let made = null;
    if (body.yes === true) { const w = (await wants.tree(p)).find(x => x.id === s.want); made = await skills.add(site, me, { space: p.handle, name: body.name, when: body.when, how: body.how, want: w ? w.tag : '' }); }
    await mench.write(q, site.id, me.id, LISTED, { entity_out: made ? U.yes : U.no, entity_in: N(p.id), intent_in: s.id, num: s.version }); log('[genie] member ' + me.id + ' said ' + (made ? 'yes' : 'no') + ' to what Genie AI learned in #' + s.tag + (made ? ', which is #' + made.hashtag : ''));
    return { ok: true, hashtag: made ? made.hashtag : undefined };
  }
  return { run, look, waiting, behind, answer, said, suggested };
};
Object.assign(module.exports, { BORN, answeredWith, byPeople, readProposal, sureEnough, wrongLately });
