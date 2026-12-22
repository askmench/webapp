// App 7704294 on mench.com: Genie AI (@GenieAI), as it was named on 16 December 2026.
/* Genie AI (Shervin, 16 December 2026, 1:44 am): "We need another app called Genie AI, and that Genie AI basically would be a
   portal, similar to how you see a user interface for ChatGPT or Claude ... Genie AI would be giving information on the
   properties and the reservations to the guest and assisting them with their reservation as a hospitality assistant ...
   Every time an inbound message comes, we want to scan that to see what the intent is and if we can match it to one of
   the skills ... If it does, then we map that, suggest that, and go through the responding process if we have high
   confidence. If we don't, then we leave it as pending for a human to review."

   One reading does all of it. A guest's message is read once by the AI app its member chose for the AI feature
   @GenieGuestReplies (apps/3895805.js), with that member's own key: Mench pays for no AI. It is told what is known of
   the property and the stay (portfolio.js genieFacts: what a listing says to anyone, a booked guest's own booking, and
   what lets someone in only near the stay), the conversation, and the project's skills in force for that property
   (apps/7704290.js), numbered. It answers with the guest's intent, the one skill that answers it or none, the reply
   written from that skill and the facts alone, and how sure it is. Nothing here has a table of its own:

       the reading      a post by the version that read, kept as every use of an AI is (ai.js aside), with what it took.
                        Its words are the reply. It references @GenieAsked with the message read, @GenieIntent with the
                        intent, @GenieSkillUsed with the skill's hashtag, @GenieConfidence with the number, the property
                        and the stay, and @GenieAI with where it belongs: chat:<key> or thread:<the conversation's post>
       the chat         a member asks as a guest would, about a property and a stay they choose: each turn is a reading
                        limited to them, and the turns that share a key are one chat
       a guest's        when a connection writes a message from a guest of a property Genie is on for (the import says so:
       message          onInbound), it is read once the guest has stopped writing, where the newest message of the
                        conversation is theirs, where it arrived now and not with an import of old ones, and where the
                        connection's member has the feature on. The reading is limited as the conversation is
       where it stands  a link of the hidden type @ConversationAside from the reading to the conversation's first post,
                        written by a member who reads it: genie:read:<message> (it waits for a person), genie:sent,
                        genie:edited (sent, changed by the person first), genie:auto (Genie AI sent it) or genie:dismissed. The newest stands. Only links written by who
                        reads the conversation count: nobody else's post is taken for a reading
       sent by itself   only where whoever runs the project switched that on (a link of the type @GenieAutoReply from
                        them to the project, its value how sure Genie AI must be), where a skill answered, nothing is
                        left for a person, and it is at least that sure. It goes out as a person's answer does, through
                        the PMS (apps/3541686.messaging.js genieSend), and is written by the version that wrote it. With
                        no such link nothing is sent by itself: every reading waits for a person
       done             never set here. Only a person says a conversation is done (apps/3541686.js)

   Since 22 December 2026 (Shervin, 1:18 pm: "Catch missed guest messages", "Let Genie read reviews and texts", "Get Genie
   ready to send by itself. I ask you for a final yes once the skills agree and about 20 drafts were good"):
       what it reads    READS: a guest's messages, their texts to the team's own Twilio number (a guest is known by the number
                        they booked with, and a text from any other number waits for a person, unread), and their reviews. A
                        review is answered in public: it is told what the listing says to anyone and nothing of the stay, and
                        its answer is a draft to publish where the review stands, never sent from here
       what it missed   catchUp: every ten minutes, at a start and as reading is turned on, the conversations of the last day
                        whose last word is the guest's and that it has not read
       is it ready      record: what people did with its drafts. One sent as it wrote it is good. With 20 good ones, and nine of
                        every ten handled, it says so to whoever runs the team, who decides */
'use strict';
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const skill = require('../skills').reads({
  AnswerAGuestFromOneSkill: { needs: 'facts, asked, skills', may: 'team, a placeholder', lists: { turns: 'guest?, who?, time?, words' }, holds: ['"intent"', '"skill"', '"confidence"', '"reply"', '"person"'], both: true },
  TellGenieAboutAStay: { needs: 'property, facts of the property, stay, facts of the stay, no booking, far off', may: 'over, today' },
  ShowGenieASkill: { needs: 'name, when, how', may: 'for this property' },
  AnswerAGuestReview: { needs: 'facts, asked, skills', may: 'team, guest, where', holds: ['"intent"', '"skill"', '"confidence"', '"reply"', '"person"'], both: true }
});                                                            // what a model is told, as the ledger has it
const crypto = require('crypto');
const lang = require('../lang');                               // which language a text is in, told with no service asked
const { inert, REF_LINE, appliesTo } = require('./7704290');

const N = Number;
const BORN = { app: 'GenieAI', asked: 'GenieAsked', intent: 'GenieIntent', skill: 'GenieSkillUsed', sure: 'GenieConfidence', auto: 'GenieAutoReply', aside: 'ConversationAside', feature: 'GenieGuestReplies', tells: 'GenieTells' };
const MENTION = 31835, ONLY = 27984;
const MOST = { skills: 150, skill: 1500, short: 220, catalogue: 52000, all: 58000, turns: 12, turn: 1200, ask: 2000, facts: 9000, reply: 3000, chats: 30 };      // (all: what one question holds, under what ai.js aside() sends of it)
const SURE = { usual: 90, least: 50 };
const FRESH = 30 * 60;                                        // seconds: a message older than this as it is written came with an import, and is history
// What it reads of what a connection brings in. fresh: how old one may be as it is written, in seconds; back: how far back
// what it missed is looked for. A review reaches a PMS hours or days after it was written
const READS = { Conversations: { fresh: FRESH, back: 86400 }, PMSTexts: { fresh: FRESH, back: 86400 }, GuestReviews: { fresh: 7 * 86400, back: 7 * 86400, review: true } };
// When it may be trusted to send by itself: so many drafts sent as it wrote them, and so large a share of all that were handled, within so many days
const READY = { good: 20, share: 90, days: 90 };
const QUIET = 20000;                                          // a guest who writes several messages is read once they have stopped
const TIERS = ['anyone', 'confirmed', 'near'];                // who a custom field is told to (portfolio.js genieMay says what each covers)
const AGAIN = { times: 5, wait: 30000 };                      // a message that came while the listings were still being read is looked at again

/* ---------- the rules: pure, no ledger ---------- */
const one = (v, most) => String(v ?? '').replace(/[​⁠]/g, '').replace(/\s+/g, ' ').trim().slice(0, most);
// How much each skill has to do with what the guest wrote: the words they share, each weighed by how few skills say it.
// Decides only which skills are told whole when not all fit; a fixed rule, no AI. Map(skill → number)
const wordsIn = t => new Set(String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2));
function relevance(skills, about) {
  const asked = wordsIn(about), of = new Map(skills.map(s => [s, asked.size ? wordsIn([s.name, s.when, s.how].join(' ')) : new Set()])), said = new Map();
  for (const set of of.values()) for (const w of set) if (asked.has(w)) said.set(w, (said.get(w) || 0) + 1);
  return new Map(skills.map(s => [s, [...of.get(s)].reduce((sum, w) => sum + (asked.has(w) ? Math.log((skills.length + 1) / said.get(w)) : 0), 0)]));
}
// The skills as they are told, numbered: those written for this property first, then the rest. Each is told whole while there
// is room (`room`, in characters), and by its name and its start after that: first the ones written for this property, then
// the ones that have most to do with what the guest wrote (`about`), then as they come.
// { text, byNumber: Map(n → skill), short: Set(the skills told by their start only) }
function catalogue(skills, listingId = 0, { room = MOST.catalogue, about = '' } = {}) {
  const mine = skills.filter(s => s.scope && !s.scope.every && appliesTo(s.scope, listingId)), rest = skills.filter(s => !mine.includes(s));
  const all = [...mine, ...rest].slice(0, MOST.skills), near = relevance(all, about), forms = new Map();
  for (const s of all) {
    const when = one(s.when, 600), how = String(s.how || '').replace(/[​⁠]/g, '').trim(), of = { name: one(s.name, 160) || '#' + s.hashtag, 'for this property': mine.includes(s) };
    forms.set(s, { whole: skill('ShowGenieASkill', { ...of, when, how: how.slice(0, MOST.skill) }), brief: skill('ShowGenieASkill', { ...of, when: when.slice(0, MOST.short), how: when ? '' : one(how, MOST.short) }) });
  }
  // who is given the room first: the ones written for this property, then the nearest to what the guest wrote, then as they come
  const first = [...all].sort((a, b) => (mine.includes(b) - mine.includes(a)) || (near.get(b) - near.get(a)) || (all.indexOf(a) - all.indexOf(b)));
  const told = new Set(), short = new Set();
  let size = 0;
  for (const s of first) { const len = forms.get(s).brief.length + 8; if (size + len > room) break; size += len; told.add(s); }      // by its start at least (8: its number and the line between); past the room, not told at all
  for (const s of first) { if (!told.has(s)) continue; const f = forms.get(s), more = f.whole.length - f.brief.length; if (size + more <= room) size += more; else short.add(s); }
  const byNumber = new Map(), parts = [];
  for (const s of all) { if (!told.has(s)) continue; const n = byNumber.size + 1; byNumber.set(n, s); parts.push(n + '. ' + (short.has(s) ? forms.get(s).brief : forms.get(s).whole)); }
  return { text: parts.join('\n\n'), byNumber, short };
}
// what is known, as lines: the property, then the stay, then what may not be told yet
const factLines = list => (list || []).map(([k, v]) => k + ': ' + v).join('\n');
function factsText(facts) {
  const l = facts && facts.listing, s = facts && facts.stay;
  return skill('TellGenieAboutAStay', { property: l && l.t, 'facts of the property': l && factLines(l.facts), stay: !!s, 'facts of the stay': s && factLines(s.facts), 'no booking': s && !s.booked,
    'far off': s && s.booked && s.phase === 'before', over: s && s.booked && s.phase === 'after', today: facts && facts.today }).slice(0, MOST.facts);
}
// What the AI is told it is and the rules it answers by, and what it is shown: { system, text }. `team`: its name; `facts`, the
// conversation, the message to answer, the skills. turns: [{ way: 'in' | 'out', who, text, time }]
const askFor = ({ team = '', facts, turns = [], asked, skills }) => skill.both('AnswerAGuestFromOneSkill', { team, 'a placeholder': '{{guest_first}}', facts: factsText(facts), asked: String(asked || '').trim().slice(0, MOST.ask), skills,
  turns: turns.slice(-MOST.turns).map(m => ({ guest: m.way === 'in', who: m.way === 'in' && m.who ? one(m.who, 60) : '', time: m.time ? String(m.time).slice(0, 16).replace('T', ' ') : '', words: String(m.text || '').trim().slice(0, MOST.turn) })) });
// The same for a guest's review: what the property says to anyone, the review, who wrote it and where, the skills. Nothing of the stay
const askForReview = ({ team = '', facts, asked, skills, guest = '', where = '' }) => skill.both('AnswerAGuestReview', { team, facts: factLines(facts && facts.listing && [['Property', facts.listing.t], ...facts.listing.facts]).slice(0, MOST.facts),
  asked: String(asked || '').trim().slice(0, MOST.ask), skills, guest: one(String(guest || '').split(/\s+/)[0], 40), where: one(where, 40) });
const HIDDEN = /\[\s*(?:key|card|email|phone|masked)\s*\d{1,4}\s*\]/i;      // a stand-in of guard.js still in a text
// What the AI answered, read: { intent, skill (the one it named, or null), confidence, reply, person }, or null where it cannot be read
// (`free`: an answer to a review, which needs no skill to stand on)
function readAnswer(raw, byNumber, free = false) {
  const words = String(raw || '').replace(/\r/g, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = words.indexOf('{'), b = words.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  let j = null; try { j = JSON.parse(words.slice(a, b + 1)); } catch (e) { return null; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  const intent = one(j.intent, 200), skill = byNumber.get(Math.round(N(j.skill))) || null;
  let reply = String(j.reply ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, MOST.reply);
  if (/\{\{[^}]*\}\}/.test(reply)) reply = '';                 // a placeholder left in is no answer to send
  let confidence = Math.max(0, Math.min(100, Math.round(N(j.confidence)) || 0));
  if (!(skill || free) || !reply) confidence = Math.min(confidence, skill ? 40 : 0);      // no skill, or nothing to say: never sure
  if (!intent && !reply) return null;
  let person = one(j.person, 240);
  // A stand-in a guardrail of the member's left in (guard.js: "[key 1]" where a password stood, which is never put back): the
  // answer lacks what it stands for, so it is a person's to finish and never goes by itself
  if ((skill || free) && HIDDEN.test(reply)) { confidence = Math.min(confidence, SURE.least - 1); person = person || Sx('SayAValueYourGuardrailsHideFromTheModelIsMissin7zyd', "A value your guardrails hide from the model is missing from the answer: put it in before you send it"); }
  return { intent, skill, confidence, reply: skill || free ? reply : '', person };
}
// what a reading says where it has nothing to send
const noReply = r => r.person ? r.person : r.skill ? Sx('SayTheSkillFitsAndNothingSureEnoughCanBeSaidFro9f06', "The skill {} fits, and nothing sure enough can be said from it.", one(r.skill.name, 120)) : Sx('SayNoSkillOfTheTeamAnswersThis9ydc', "No skill of the team answers this.");
// the words of a reading's post: what follows its title, without the lines that only reference
const replyOf = body => String(body || '').replace(/\r/g, '').split('\n').slice(1).filter(l => !REF_LINE.test(l)).join('\n').replace(/[​⁠]/g, '').replace(/\n{3,}/g, '\n\n').trim();
// may Genie AI send this reading by itself? `auto`: { on, sure } of its project
const sends = (r, auto) => !!auto && auto.on && !!r.skill && !!r.reply && !r.person && r.confidence >= Math.max(SURE.least, N(auto.sure) || SURE.usual);

/* ---------- the ledger ---------- */
module.exports = ({ q, pool, pub, pms, portfolio, skills, inbox, messaging, ai, born, admins = new Set(), log = () => {}, moved = () => {}, now = () => Date.now(), later = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; }, cancel = t => clearTimeout(t), quiet = QUIET, home = 0 }) => {
  const Say = pub.Say;
  const within = (map, id, most, span = 3600000) => { const t = now(), had = (map.get(id) || []).filter(x => t - x < span); if (had.length >= most) return false; if (map.size > 5000) map.clear(); map.set(id, [...had, t]); return true; };
  const read = new Map();                                       // readings an hour for one member: a flood of messages does not run a key dry
  // the users this app writes by, found by the handles they were born with, with the handle each has today
  let usersKept = null;
  async function users() {
    if (usersKept && now() - usersKept.at < 60000) return usersKept;
    const at = await born.idsOf(q, Object.values(BORN)), out = { at: now(), ready: false };
    for (const [k, h] of Object.entries(BORN)) out[k] = N(at[h.toLowerCase()]) || 0;
    const rows = await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.keys(BORN).map(k => out[k]).filter(Boolean)]);
    out.handle = k => (rows.find(r => N(r.id) === out[k]) || {}).handle || '';
    out.ready = Object.keys(BORN).every(k => out[k] || k === 'tells');      // (what else it may tell came later: the app works on a ledger that does not hold @GenieTells yet)
    if (out.ready) usersKept = out;
    return out;
  }
  const withHandle = async me => { const [u] = await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [me.id]); return { ...me, handle: u ? u.handle : '', name: u ? u.name : '' }; };
  const person = me => { if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the site does that")); };

  /* One reading. `me`: the member whose AI app is asked ({ id, handle }); `p`: the project (apps/7704290.js projectsOf);
     `facts`: portfolio.genieFacts; `turns`: the conversation before the message; `asked`: the message; `where`: chat:<key>
     or thread:<post>, or review:<post> (`review`: { guest, where } for a guest's review); `limits`: the lines that keep the
     reading to its readers. { reading: { tag, id, by }, intent, skill, confidence, reply, person } or { none: why } where
     nobody reads for this member. */
  async function reading(site, me, { p, facts, turns, asked, where, limits, own = false, review = null }) {
    const U = await users();
    if (!U.ready) return { none: 'ready' };
    const listingId = facts && facts.listing ? facts.listing.id : 0, all = (await skills.forProject(p, p.listings || [])).filter(s => listingId ? appliesTo(s.scope, listingId) : s.scope.every);
    const words = String(asked || '').trim().slice(0, MOST.ask), asks = o => review ? askForReview({ facts, asked: words, ...review, ...o }) : askFor({ facts, turns, asked: words, ...o }), lead = asks({ skills: '' }).text.length;
    // every skill is told whole while the question holds them; past that, the ones nearest what the guest wrote are
    const cat = catalogue(all, listingId, { room: Math.max(4000, Math.min(MOST.catalogue, MOST.all - lead)), about: [words, ...(turns || []).filter(t => t.way === 'in').slice(-3).map(t => t.text)].join(' ') });
    let found = null;
    const usable = () => !!(found && (found.skill || review) && found.reply);      // a skill that fits with nothing to send is told in words, and never kept as an answer
    const made = await ai.feature(site, me, BORN.feature, { own, may: () => within(read, me.id, 240), ...asks({ team: p.name, skills: cat.text }),
      limits, language: (words.length >= 12 && lang.detect(words)) || 'en',
      reshape: raw => { found = readAnswer(raw, cat.byNumber, !!review);
        // a skill it could read only the start of: its answer is for a person to check, never sure enough to go by itself
        if (found && found.skill && cat.short.has(found.skill)) { found.confidence = Math.min(found.confidence, SURE.least - 1); found.person = found.person || Sx('SayTheSkillWasReadByItsStartOnlyCheckTheAnswerA6ra8', "The skill was read by its start only: check the answer against it"); }
        return found ? found.reply || noReply(found) : ''; },
      title: () => Sx('SayGenieAI9eco', "Genie AI: {}", found.intent || one(words, 100)),
      more: () => ['@' + U.handle('app') + ' ' + where, '@' + U.handle('asked') + ' ' + inert(one(words, MOST.ask)), ...(found.intent ? ['@' + U.handle('intent') + ' ' + inert(found.intent)] : []),
        ...(usable() && found.skill ? ['@' + U.handle('skill') + ' ' + found.skill.hashtag] : []), '@' + U.handle('sure') + ' ' + (usable() ? found.confidence : 0),
        ...(facts && facts.listing ? ['@' + facts.listing.h] : []), ...(facts && facts.stay ? ['@' + facts.stay.h] : [])] });
    if (!made) return { none: 'off' };
    return { reading: { tag: made.hashtag, id: made.id, by: made.by, app: made.app, model: made.model }, intent: found.intent, skill: usable() && found.skill ? { tag: found.skill.hashtag, name: found.skill.name } : null, confidence: usable() ? found.confidence : 0,
      reply: usable() ? found.reply : '', note: usable() ? '' : made.text, person: found.person, skills: all.length };
  }
  // Readings as they are kept, read back: Map(post id → { tag, time, by, asked, intent, skill, confidence, reply, where, says })
  // (`says`: its words are an answer, by a skill or to a review; without it they say why there is none)
  async function readingsOf(ids) {
    const U = await users(), out = new Map();
    if (!ids.length || !U.ready) return out;
    for (const p of await q(`SELECT p.id, p.hashtag, p.body, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.posts p JOIN mench.users u ON u.id = p.creator WHERE p.id = ANY($1::bigint[]) AND p.body IS NOT NULL`, [ids]))
      out.set(N(p.id), { tag: p.hashtag, time: p.time, by: { handle: p.handle, name: p.name }, asked: '', intent: '', skill: '', confidence: 0, reply: replyOf(p.body), where: '' });
    const fields = new Map([[U.asked, 'asked'], [U.intent, 'intent'], [U.skill, 'skill'], [U.sure, 'confidence'], [U.app, 'where']]);
    for (const l of await q(`SELECT post_in, user_in, value FROM mench.links WHERE post_in = ANY($1::bigint[]) AND user_in = ANY($2::bigint[]) AND type = $3 AND user_out IS NULL AND post_out IS NULL AND value IS NOT NULL ORDER BY id`, [[...out.keys()], [...fields.keys()], MENTION])) {
      const r = out.get(N(l.post_in)), k = fields.get(N(l.user_in)), v = String(l.value).replace(/[​⁠]/g, '');
      if (r) r[k] = k === 'confidence' ? Math.max(0, Math.min(100, N(v) || 0)) : v;
    }
    // each skill by its name today
    const tags = [...new Set([...out.values()].map(r => r.skill).filter(Boolean))];
    const named = new Map((tags.length ? await q(`SELECT hashtag, body FROM mench.posts WHERE lower(hashtag) = ANY($1) AND body IS NOT NULL`, [tags.map(t => t.toLowerCase())]) : []).map(s => [s.hashtag.toLowerCase(), one(String(s.body).split('\n')[0], 160)]));
    for (const r of out.values()) r.says = !!r.skill || (/^review:/.test(r.where) && r.confidence > 0);
    for (const r of out.values()) r.skill = r.skill ? { tag: r.skill, name: named.get(r.skill.toLowerCase()) || '#' + r.skill } : null;
    return out;
  }

  /* ---------- a project's switch: does Genie AI send by itself, and how sure must it be ---------- */
  async function autoOf(p) {
    const U = await users();
    if (!U.auto || !p) return { on: false, sure: SURE.usual };
    const [l] = await q(`SELECT value FROM mench.links WHERE type = $1 AND user_out = $2 AND creator = ANY($3::bigint[]) AND user_in = creator AND post_in IS NULL AND post_out IS NULL ORDER BY id DESC LIMIT 1`, [U.auto, p.id, [...p.runners]]);
    const v = l ? String(l.value || '') : '', sure = /^\d{2,3}$/.test(v) ? Math.max(SURE.least, Math.min(100, N(v))) : 0;
    return { on: !!sure, sure: sure || SURE.usual };
  }
  async function setAuto(site, me, body = {}) {
    person(me);
    const U = await users(), projects = await skills.projectsOf(me), want = String(body.project || '').replace(/^@/, '').toLowerCase(), p = projects.find(x => x.handle.toLowerCase() === want);
    if (!U.auto) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "Genie AI is not ready on this site yet"));
    if (!p) throw new Say(Sx('SayChooseATeamOfYours', "Choose a team of yours"));
    if (!p.runs) throw new Say(Sx('SayOnlyWhoeverRunsDecidesWhetherGenieAIAnswersB458h', "Only whoever runs {} decides whether Genie AI answers by itself", p.name));
    const on = body.on === true, sure = Math.round(N(body.sure)) || SURE.usual;
    if (on && (sure < SURE.least || sure > 100)) throw new Say(Sx('SayHowSureGenieAIMustBeIsANumberFromTo1006x7p', "How sure Genie AI must be is a number from {} to 100", SURE.least));
    if (on && body.confirmed !== true) throw new Say(Sx('SayHavingGenieAIAnswerGuestsByItselfHasToBeConf29bs', "Having Genie AI answer guests by itself has to be confirmed"));
    await q(`SELECT mench.append($1, $2, $3, p_user_in => $2, p_user_out => $4, p_value => $5)`, [site.id, me.id, U.auto, p.id, on ? String(sure) : 'off']);
    log('[genie] member ' + me.id + ' switched answering by itself ' + (on ? 'on at ' + sure : 'off') + ' for project ' + p.id);
    return { ok: true, auto: await autoOf(p) };
  }

  /* ---------- what else it may tell: a PMS's custom fields, as whoever runs the project chose ----------
     Shervin's check-in and check-out instructions and his house rules are custom fields of his PMS, beside the cleaning
     budgets and the lockbox codes: which of them a guest is told is his to say, field by field. A link of the type
     @GenieTells from the field to the project, written by whoever runs the project; its value is who is told and what the
     field is of (near:Listings), or off. The newest word of whoever runs the project stands. */
  const toldKept = new Map();                                   // project → { at, list }: read for every message, so kept half a minute
  async function tellsOf(p) {
    const U = await users(), out = new Map();
    if (!U.tells || !p || !p.runners.size) return out;
    for (const l of await q(`SELECT DISTINCT ON (l.user_in) l.user_in, l.value FROM mench.links l WHERE l.type = $1 AND l.user_out = $2 AND l.creator = ANY($3::bigint[]) AND l.user_in IS NOT NULL AND l.post_in IS NULL AND l.post_out IS NULL ORDER BY l.user_in, l.id DESC`, [U.tells, p.id, [...p.runners]])) {
      const m = /^(anyone|confirmed|near):(Listings|Reservations)$/.exec(String(l.value || ''));
      if (m) out.set(N(l.user_in), { tier: m[1], of: m[2] });
    }
    return out;
  }
  // what a project has Genie AI tell besides, as portfolio.genieFacts takes it: [{ id, name, tier, of }]
  async function tellsFor(p) {
    if (!p) return [];
    const had = toldKept.get(p.id);
    if (had && now() - had.at < 30000) return had.list;
    const t = await tellsOf(p), names = new Map((t.size ? await q(`SELECT id, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [[...t.keys()]]) : []).map(r => [N(r.id), r.name]));
    const list = [...t].map(([id, v]) => ({ id, name: names.get(id) || '', tier: v.tier, of: v.of })).filter(x => x.name);
    if (toldKept.size > 200) toldKept.clear();
    toldKept.set(p.id, { at: now(), list });
    return list;
  }
  // the custom fields of the project's connections, as the member's are listed (apps/3900164.js customFields): [{ id, handle, name, of, values }]
  async function customOf(site, me, p) {
    const all = await pms.customFields(site, me, '').catch(e => { if (e instanceof Say) return null; throw e; });
    if (!all || !Array.isArray(all.kinds)) return [];
    const mine = new Set((await q(`SELECT handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[...p.conns]])).map(r => String(r.handle).toLowerCase())), out = [];
    for (const k of all.kinds) for (const u of k.users || []) {
      const here = (u.fields || []).filter(f => mine.has(String(f.connection || '').toLowerCase()));
      if (here.length && u.user && (k.of === 'Listings' || k.of === 'Reservations')) out.push({ id: N(u.user.id), handle: u.user.handle, name: u.user.name || u.user.handle, of: k.of, values: here.reduce((sum, f) => sum + (N(f.values) || 0), 0) });
    }
    return out;
  }
  const projectOf = async (me, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(); return (await skills.projectsOf(me)).find(x => x.handle.toLowerCase() === want) || null; };
  // GET /api/genieai/tells?project=: each custom field of the project's connections with who is told it; for whoever runs the project, all of them
  async function tells(site, me, query = {}) {
    if (!me) return { signin: true };
    const p = await projectOf(me, query.project);
    if (!p) throw new Say(Sx('SayChooseATeamOfYours', "Choose a team of yours"));
    const chosen = await tellsOf(p), fields = p.runs ? await customOf(site, me, p) : [];
    const rows = p.runs ? fields.map(f => ({ handle: f.handle, name: f.name, of: f.of, values: f.values, tier: (chosen.get(f.id) || {}).tier || 'off' }))
      : (await tellsFor(p)).map(f => ({ name: f.name, of: f.of, tier: f.tier }));
    return { ok: true, can: !!p.runs, ready: !!(await users()).tells, fields: rows.sort((a, b) => (a.of === 'Listings' ? 0 : 1) - (b.of === 'Listings' ? 0 : 1) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })) };
  }
  // POST { do: 'tell', project, field: its user's handle, tier: anyone | confirmed | near | off, confirmed }
  async function setTell(site, me, body = {}) {
    person(me);
    const U = await users(), p = await projectOf(me, body.project), tier = String(body.tier || ''), want = String(body.field || '').replace(/^@/, '').toLowerCase();
    if (!U.tells) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "Genie AI is not ready on this site yet"));
    if (!p) throw new Say(Sx('SayChooseATeamOfYours', "Choose a team of yours"));
    if (!p.runs) throw new Say(Sx('SayOnlyWhoeverRunsDecidesWhatGenieAITellsAGuest5i01', "Only whoever runs {} decides what Genie AI tells a guest", p.name));
    if (tier !== 'off' && !TIERS.includes(tier)) throw new Say(Sx('SayChooseWhoIsTold', "Choose who is told"));
    const f = (await customOf(site, me, p)).find(x => x.handle.toLowerCase() === want);
    if (!f) throw new Say(Sx('SayChooseACustomFieldOfThisTeamsConnections36jh', "Choose a custom field of this team's connections"));
    if (tier === 'anyone' && body.confirmed !== true) throw new Say(Sx('SayTellingAFieldToAnyoneWhoAsksHasToBeConfirmed', "Telling a field to anyone who asks has to be confirmed"));
    await q(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, me.id, U.tells, f.id, p.id, tier === 'off' ? 'off' : tier + ':' + f.of]);
    toldKept.delete(p.id);
    log('[genie] member ' + me.id + ' has @' + f.handle + ' told to ' + (tier === 'off' ? 'nobody' : tier) + ' in project ' + p.id);
    return { ok: true, field: f.handle, tier };
  }

  /* ---------- the chat ---------- */
  // the turns of the member's chats: every reading kept to them that says chat:<key>, oldest first
  async function chatRows(me, key = '') {
    const U = await users();
    if (!U.ready) return [];
    return q(`SELECT l.post_in AS id, l.value FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.post_in IS NOT NULL AND l.user_out IS NULL AND l.post_out IS NULL AND l.value ${key ? '= $4' : `LIKE 'chat:%'`}
        AND EXISTS (SELECT 1 FROM mench.links o WHERE o.post_in = l.post_in AND o.type = $3 AND o.user_in = $${key ? 5 : 4} AND o.user_out IS NULL AND o.post_out IS NULL)
      ORDER BY l.post_in DESC LIMIT ${key ? 60 : 600}`, key ? [U.app, MENTION, ONLY, 'chat:' + key, me.id] : [U.app, MENTION, ONLY, me.id]);
  }
  const keyOf = v => (/^chat:([a-f0-9]{12})$/.exec(String(v || '')) || [])[1] || '';
  // what a turn's post names besides: the property and the stay it was asked about (handles)
  async function contextOf(postId) {
    const rows = await q(`SELECT u.handle, u.name FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = $1 AND l.type = $2 AND l.user_out IS NULL AND l.post_out IS NULL AND l.value IS NULL AND u.handle ~ '^S[0-9a-f]{14}$' ORDER BY l.id`, [postId, MENTION]);
    return { listing: (rows.find(r => r.name === 'Listing') || {}).handle || '', stay: (rows.find(r => r.name === 'Reservation') || {}).handle || '' };
  }
  // GET /api/genieai: the projects, the chosen one's properties, who reads for the member, the switch, their chats, one chat opened, and what waits for a person
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const U = await users();
    if (!U.ready) return { ok: true, ready: false };
    const projects = await skills.projectsOf(me), want = String(query.project || '').replace(/^@/, '').toLowerCase(), p = projects.find(x => x.handle.toLowerCase() === want) || projects[0] || null;
    const by = await ai.featureBy(me, BORN.feature, true), out = { ok: true, ready: true, reader: by, projects: projects.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, runs: x.runs })), project: p ? p.handle : '' };
    if (!p) return { ...out, listings: [], chats: [], waiting: [], auto: { on: false, sure: SURE.usual }, can: {} };
    const rows = await chatRows(me), byKey = new Map();
    for (const r of rows) { const k = keyOf(r.value); if (!k) continue; const c = byKey.get(k) || { key: k, first: N(r.id), last: N(r.id), turns: 0 }; c.first = Math.min(c.first, N(r.id)); c.last = Math.max(c.last, N(r.id)); c.turns++; byKey.set(k, c); }
    const chats = [...byKey.values()].sort((a, b) => b.last - a.last).slice(0, MOST.chats), firsts = await readingsOf(chats.map(c => c.first));
    const open = keyOf('chat:' + String(query.chat || '')), turnIds = open ? rows.filter(r => keyOf(r.value) === open).map(r => N(r.id)).sort((a, b) => a - b) : [];
    const turns = turnIds.length ? await readingsOf(turnIds) : new Map(), ctx = turnIds.length ? await contextOf(turnIds[0]) : null;
    const auto = await autoOf(p);
    return { ...out, loading: p.listings === null || undefined, listings: (p.listings || []).map(l => ({ h: l.h, t: l.t, parent: l.parent || undefined, multi: l.multi || undefined, address: l.address || undefined })),
      auto, can: { set: p.runs }, record: p.runs && !auto.on ? await record(me, p) : undefined, skills: (await skills.forProject(p, p.listings || [])).length,
      chats: chats.map(c => { const f = firsts.get(c.first); return { key: c.key, title: f ? one(f.asked, 90) : '', time: f ? f.time : null, turns: c.turns }; }).filter(c => c.title),
      chat: open && turnIds.length ? { key: open, ...ctx, turns: turnIds.map(id => turns.get(id)).filter(Boolean).map(({ where, ...t }) => t) } : undefined,
      waiting: await waitingFor(me, p) };
  }
  // the stays of a property the chat can be about
  async function stays(me, query = {}) {
    if (!me) return { signin: true };
    const list = await portfolio.genieStays(me, String(query.listing || ''));
    return { ok: true, loading: list === null || undefined, stays: list || [] };
  }
  // What Genie AI would be told of a property and a stay, for the member to see before they ask: the same lines, by the
  // same tiers (portfolio.js genieTold), of what they themselves read. GET /api/genieai/facts?listing=&stay=
  async function known(me, query = {}) {
    if (!me) return { signin: true };
    const lh = String(query.listing || '').replace(/^@/, ''), sh = String(query.stay || '').replace(/^@/, '');
    const p = lh ? (await skills.projectsOf(me)).find(x => (x.listings || []).some(l => l.h === lh)) : null;
    if (!p) throw new Say(Sx('SayChooseAPropertyGenieIsOnFor8i9z', "Choose a property Genie is on for"));
    const facts = await portfolio.genieFacts(me, { listing: lh, reservation: sh, tells: await tellsFor(p) });
    if (facts === null) return { ok: true, loading: true };
    return { ok: true, text: factsText(facts), stay: facts.stay ? { booked: facts.stay.booked, phase: facts.stay.phase } : undefined };
  }
  // POST { do: 'ask', project, listing, stay, chat, text }: one turn of a chat, read as a guest's message would be
  const KEY = /^[a-f0-9]{12}$/;
  async function ask(site, me0, body = {}) {
    person(me0);
    const me = await withHandle(me0), text = String(body.text || '').replace(/\r\n?/g, '\n').trim();
    if (text.length < 2) throw new Say(Sx('SayWriteWhatTheGuestAsks', "Write what the guest asks"));
    if (text.length > MOST.ask) throw new Say(Sx('SayAMessageIsCharactersAtMost94g8', "A message is {} characters at most", MOST.ask.toLocaleString('en-US')));
    const projects = await skills.projectsOf(me), want = String(body.project || '').replace(/^@/, '').toLowerCase(), p = projects.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseATeamOfYours', "Choose a team of yours"));
    if (!(await ai.featureBy(me, BORN.feature, true))) throw new Say(Sx('SayGenieAIAnswersWithYourOwnAIAppConnectOneFirs35ww', "Genie AI answers with your own AI app: connect one first. If you turned Genie Guest Replies off in AI Settings, turn it back on"));
    const lh = String(body.listing || '').replace(/^@/, ''), sh = String(body.stay || '').replace(/^@/, '');
    if (lh && !(p.listings || []).some(l => l.h === lh)) throw new Say(Sx('SayChooseAPropertyGenieIsOnForIn9d75', "Choose a property Genie is on for in {}", p.name));
    const facts = lh || sh ? await portfolio.genieFacts(me, { listing: lh, reservation: sh, tells: await tellsFor(p) }) : { listing: null, stay: null };
    if (facts === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your listings are still being read. Try again in a moment"));
    if (sh && !facts.stay) throw new Say(Sx('SayThatStayIsNotOneOfThisPropertys2eth', "That stay is not one of this property's"));
    const key = KEY.test(String(body.chat || '')) ? String(body.chat) : crypto.randomBytes(6).toString('hex');
    const before = KEY.test(String(body.chat || '')) ? [...(await readingsOf((await chatRows(me, key)).map(r => N(r.id)))).entries()].sort((a, b) => a[0] - b[0]).map(x => x[1]) : [];
    const turns = before.flatMap(t => [{ way: 'in', text: t.asked }, ...(t.skill ? [{ way: 'out', text: t.reply }] : [])]);      // what found no skill was never said to the guest
    const r = await reading(site, me, { p, facts, turns, asked: text, where: 'chat:' + key, limits: [';@' + me.handle], own: true });
    if (r.none) throw new Say(Sx('SayGenieAIAnswersWithYourOwnAIAppConnectOneFirs35ww', "Genie AI answers with your own AI app: connect one first. If you turned Genie Guest Replies off in AI Settings, turn it back on"));
    return { ok: true, chat: key, turn: { tag: r.reading.tag, time: new Date(now()).toISOString(), by: r.reading.by, asked: text, intent: r.intent, skill: r.skill, confidence: r.confidence, reply: r.reply || r.note }, skills: r.skills };
  }

  /* ---------- a guest's message, as a connection writes it ---------- */
  // who may say where a reading stands: who reads the conversation's connection (apps/3541686.js writersOf)
  const writersOf = (me, p, source) => [...new Set([me.id, ...[...admins].map(N), ...(source ? [N(source.creator)] : []), ...(p ? [...p.people, ...p.runners] : [])].filter(Boolean))];
  const stand = async (site, by, readingId, head, state, message) => q(`SELECT mench.append($1, $2, $3, p_post_in => $4, p_post_out => $5, p_value => $6)`, [site.id, by, (await users()).aside, readingId, head, 'genie:' + state + ':' + message]);
  const STANDS = /^genie:(read|sent|edited|auto|dismissed):(\d+)$/;
  // where the conversations stand: Map(first post → { reading, state, message }), the newest word of who may say
  async function standing(heads, who) {
    const U = await users(), out = new Map();
    if (!heads.length || !U.aside) return out;
    for (const l of await q(`SELECT DISTINCT ON (l.post_out) l.post_out, l.post_in, l.value FROM mench.links l WHERE l.type = $1 AND l.post_out = ANY($2::bigint[]) AND l.value LIKE 'genie:%' AND l.creator = ANY($3::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.post_out, l.id DESC`, [U.aside, heads, who])) {
      const m = STANDS.exec(String(l.value)); if (m) out.set(N(l.post_out), { reading: N(l.post_in), state: m[1], message: N(m[2]) });
    }
    return out;
  }
  const waitingTimers = new Map();
  // the import's word of a message from a guest (apps/3900164.pmsimport.js onInbound): { conn, site, born, head, post, at, newest }
  function heard(e) {
    const kind = e && READS[e.born];
    if (!kind || !e.head || !e.post) return;                      // (whether it is the conversation's last word is asked when it is read: a PMS's own note may stand after it)
    if (N(e.at) * 1000 < now() - kind.fresh * 1000) return;       // brought in with older ones: history, not a message to answer
    const key = N(e.head), had = waitingTimers.get(key);
    if (had) cancel(had);
    if (waitingTimers.size > 5000) waitingTimers.clear();
    waitingTimers.set(key, soon(e, key, 0));
  }
  // (right after a start the properties Genie is on for are still being read: the message is looked at again, a few times)
  const soon = (e, key, tries) => later(() => {
    waitingTimers.delete(key);
    consider(e).then(why => { if (why === 'reading' && tries < AGAIN.times && !waitingTimers.has(key)) waitingTimers.set(key, soon(e, key, tries + 1)); })
      .catch(err => log('[genie] a guest\'s message of connection ' + e.conn + ' was not read: ' + String(err && err.message).slice(0, 200)));
  }, tries ? AGAIN.wait : quiet);
  // one conversation is read once at a time, by whichever came to it first: its newest message, or what looks for the missed ones
  const busy = new Set();
  async function consider(e) {
    const key = N(e.head);
    if (busy.has(key)) return 'busy';
    busy.add(key);
    try { return await look(e); } finally { busy.delete(key); }
  }
  async function look(e) {
    const r = await pms.reach(N(e.conn));
    if (!r || !r.conn) return 'gone';
    const me = await withHandle({ id: N(r.conn.creator) }), site = r.own || { id: N(e.site) };
    if (!me.handle || !(await ai.featureBy(me, BORN.feature))) return 'off';
    const [head] = await q(`SELECT hashtag FROM mench.posts WHERE id = $1 AND body IS NOT NULL`, [N(e.head)]);
    if (!head) return 'gone';
    inbox.forget(me);
    const ix = await inbox.index(me).catch(() => null);
    if (ix && ix.waiting) return 'reading';                       // which properties Genie is on for is still being read after a start
    const th = await inbox.thread(site, me, head.hashtag), kind = th && th.ok ? READS[th.kind] : null;
    if (!kind || th.done) return 'not listed';      // (a conversation about a property Genie is not on for is not listed at all)
    const said = (th.messages || []).filter(m => m.way !== 'note');
    if (!said.length || said[said.length - 1].way !== 'in') return 'answered';
    let from = said.length - 1; while (from > 0 && said[from - 1].way === 'in') from--;
    const asked = said.slice(from).map(m => String(m.text || '').trim()).filter(Boolean).join('\n'), last = said[said.length - 1];
    const [lastPost] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [last.tag]);
    if (!asked || !lastPost) return 'empty';
    const projects = await skills.projectsOf(me), p = projects.find(x => x.id === N(r.conn.company) && x.conns.has(N(r.conn.id))) || projects.find(x => x.conns.has(N(r.conn.id)));
    if (!p) return 'no project';
    const who = writersOf(me, p, { creator: r.conn.creator }), was = (await standing([N(e.head)], who)).get(N(e.head));
    if (was && was.message === N(lastPost.id)) return 'read';     // this message was read already
    const about = th.about || [], lh = (about.find(a => a.kind === 'Listing') || {}).handle || '';
    let sh = kind.review ? '' : (about.find(a => a.kind === 'Reservation') || {}).handle || '';
    // a text names no booking: its writer is known by the number they booked with, and any other number waits for a person, unread
    if (th.kind === 'PMSTexts') { const s = await portfolio.stayOfPhone(me, await messaging.otherSide(me, head.hashtag)); if (s === null) return 'reading'; if (!s) return 'no guest'; sh = s.h; }
    const also = kind.review ? [] : await tellsFor(p);            // a review is answered in public: only what the listing says to anyone
    const facts = await portfolio.genieFacts(me, { listing: sh ? '' : lh, reservation: sh, tells: also }).then(f => f && !f.listing && lh ? portfolio.genieFacts(me, { listing: lh, reservation: sh, tells: also }) : f);
    if (!facts) return 'reading';                                 // the listings are still being read after a start: the next message is read
    if (!facts.listing) return 'no property';                     // Genie AI answers about a property it is on for, and this one is not known
    if (!facts.listing.live) return 'not on';
    const limits = (await q(`SELECT u.handle FROM mench.links l JOIN mench.users u ON u.id = l.user_in WHERE l.post_in = $1 AND l.type = $2 AND l.user_out IS NULL AND l.post_out IS NULL ORDER BY l.id`, [N(e.head), ONLY])).map(x => ';@' + x.handle);
    if (!limits.length) return 'open';                            // a conversation is never read into a post anyone could open
    const turns = said.slice(Math.max(0, from - MOST.turns), from).map(m => ({ way: m.way === 'in' ? 'in' : 'out', who: m.way === 'in' ? m.who : '', text: m.text, time: m.time }));
    const guest = (about.find(a => a.kind === 'Guest') || {}).name || '';
    let got; try { got = await reading(site, me, { p, facts, turns, asked, where: (kind.review ? 'review:' : 'thread:') + N(e.head), limits, review: kind.review ? { guest: /^@?S[0-9a-f]{14}$/.test(guest) ? '' : guest, where: String(last.via || '').replace(/\s*review$/i, '') } : null }); }
    catch (err) { if (!(err instanceof Say)) throw err; log('[genie] a guest\'s message was not read for member ' + me.id + ': ' + String(err.message).slice(0, 160)); return 'refused'; }
    if (got.none) return got.none;
    await stand(site, me.id, got.reading.id, N(e.head), 'read', N(lastPost.id));
    log('[genie] read a guest\'s ' + (kind.review ? 'review' : th.kind === 'PMSTexts' ? 'text' : 'message') + ' of connection ' + r.conn.id + ' as #' + got.reading.tag + ': ' + (got.skill ? 'a skill fits, ' + got.confidence + ' sure' : kind.review ? got.confidence + ' sure' : 'no skill fits'));
    // sent by itself, where whoever runs the project said so and it is sure enough: a message through the PMS, and nothing else
    const auto = th.kind === 'Conversations' ? await autoOf(p) : null;
    if (sends(got, auto)) {
      const [by] = await q(`SELECT id FROM mench.users WHERE handle = $1`, [got.reading.by.handle]);
      const done = by ? await messaging.genieSend(me, head.hashtag, { text: got.reply, by: N(by.id), who: 'Genie AI (' + got.reading.model + ')' }) : { ok: false, why: Sx('SayItsWriterWasNotFound0yd8', "its writer was not found") };
      if (done.ok) await stand(site, me.id, got.reading.id, N(e.head), 'auto', N(lastPost.id));
      else log('[genie] #' + got.reading.tag + ' was not sent by itself: ' + String(done.why).slice(0, 160));
    }
    inbox.forget(); moved();
    return 'read';
  }
  // the newest message of a conversation that somebody said: a PMS's own note after it changes nothing (apps/3541686.js lastWords)
  const lastSaid = r => r.said || r.tail;
  // what waits for a person in a project: the readings that stand as read, whose message is still the newest of its conversation
  async function waitingFor(me, p) {
    const ix = await inbox.index(me).catch(() => null);
    if (!ix || !ix.rows) return [];
    const mine = new Set(ix.sources.filter(s => p.conns.has(N(s.id))).map(s => N(s.id))), open = ix.rows.filter(r => READS[r.kind] && !r.done && !r.snoozed && mine.has(r.source));
    if (!open.length) return [];
    const who = writersOf(me, p, null).concat(ix.sources.map(s => N(s.creator)));
    const at = await standing(open.map(r => r.post), [...new Set(who)]), live = open.filter(r => { const s = at.get(r.post); return s && s.state === 'read' && s.message === lastSaid(r); }).slice(0, 60);
    if (!live.length) return [];
    const kept = await readingsOf(live.map(r => at.get(r.post).reading)), heads = new Map((await q(`SELECT id, hashtag, body FROM mench.posts WHERE id = ANY($1::bigint[])`, [live.map(r => r.post)])).map(x => [N(x.id), x]));
    return live.map(r => { const k = kept.get(at.get(r.post).reading), h = heads.get(r.post), l = r.listing ? (ix.listings || new Map()).get(r.listing) : null;
      return k && h ? { reading: k.tag, thread: h.hashtag, title: one(String(h.body || '').split('\n')[0], 120), listing: l ? l.name : '', time: r.last ? new Date(r.last * 1000).toISOString() : null, asked: k.asked, intent: k.intent, skill: k.skill, confidence: k.confidence, reply: k.says ? k.reply : '', note: k.says ? '' : k.reply, by: k.by, kind: r.kind === 'Conversations' ? undefined : r.kind === 'GuestReviews' ? 'review' : 'text' } : null; }).filter(Boolean);
  }
  /* ---------- what it missed ----------
     A message is read as a connection writes it. One that came just before the server stopped, while its connection was down,
     or before reading was turned on was read by nobody. So the conversations of each member who has reading on are looked at
     again (every ten minutes, as a background job; at a start; and as reading is turned on): where the last word is the
     guest's and not older than its kind goes back, and Genie AI has not read it, it reads it now. One after another, for the
     connections that member made, since each is read with the key of whoever made it. How many were read. */
  async function readersOn() {
    const U = await users(), out = [];
    if (!U.ready || !U.feature) return out;
    for (const r of await q(`SELECT DISTINCT creator FROM mench.links WHERE type = $1 AND user_in = creator AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [U.feature])) {
      const me = await withHandle({ id: N(r.creator) });
      if (me.handle && await ai.featureBy(me, BORN.feature)) out.push(me);
    }
    return out;
  }
  let catching = null;
  const catchUp = () => catching || (catching = missed().finally(() => { catching = null; }));
  async function missed() {
    let got = 0;
    for (const me of await readersOn()) {
      const ix = await inbox.index(me).catch(() => null);
      if (!ix || !ix.rows || ix.waiting) continue;                // which properties Genie is on for is still being read: the next turn looks
      const mine = new Set(ix.sources.filter(s => N(s.creator) === me.id).map(s => N(s.id)));
      const late = ix.rows.filter(r => READS[r.kind] && mine.has(r.source) && !r.done && !r.snoozed && r.way === 'in' && (r.saidAt || r.last) * 1000 >= now() - READS[r.kind].back * 1000);
      if (!late.length) continue;
      const at = await standing(late.map(r => r.post), [...new Set([me.id, ...[...admins].map(N), ...ix.sources.map(s => N(s.creator))])]);
      for (const r of late) {
        const s = at.get(r.post);
        if ((s && s.message === lastSaid(r)) || waitingTimers.has(r.post)) continue;      // read already, or about to be
        const why = await consider({ conn: r.source, site: home, born: r.kind, head: r.post, post: lastSaid(r), at: r.saidAt || r.last }).catch(err => { log('[genie] a missed message of connection ' + r.source + ' was not read: ' + String(err && err.message).slice(0, 200)); return ''; });
        if (why === 'read') got++;
        if (why === 'off' || why === 'refused') break;             // reading was turned off meanwhile, or the member's key answers no more: nothing else is asked of it now
      }
    }
    if (got) log('[genie] ' + got + (got === 1 ? ' message that nobody had read was' : ' messages that nobody had read were') + ' read');
    return got;
  }

  /* ---------- is it ready to send by itself ----------
     What people did with its drafts in a project's conversations, the last READY.days: sent as it wrote it (good), changed
     before it was sent, set aside, or passed by (the team wrote something else). { good, edited, aside, passed, handled,
     share, ready, need, skills: [{ tag, name, good, handled }] }. Kept five minutes; a draft sent looks again. */
  const recordKept = new Map();
  async function record(me, p) {
    const had = recordKept.get(p.id);
    if (had && now() - had.at < 300000) return had.out;
    const out = { good: 0, edited: 0, aside: 0, passed: 0, handled: 0, share: 0, ready: false, need: { good: READY.good, share: READY.share }, skills: [] };
    const U = await users(), ix = await inbox.index(me).catch(() => null);
    if (!U.aside || !ix || !ix.rows || ix.waiting) return out;
    const mine = new Set(ix.sources.filter(s => p.conns.has(N(s.id))).map(s => N(s.id))), since = now() / 1000 - READY.days * 86400;
    const rows = new Map(ix.rows.filter(r => READS[r.kind] && !READS[r.kind].review && mine.has(r.source) && r.last >= since).map(r => [r.post, r]));
    if (!rows.size) return out;
    const last = new Map();                                       // each reading → how it stands: the newest word on it
    for (const l of await q(`SELECT l.post_out, l.post_in, l.value FROM mench.links l WHERE l.type = $1 AND l.post_out = ANY($2::bigint[]) AND l.value LIKE 'genie:%' AND l.creator = ANY($3::bigint[]) AND l.user_in IS NULL AND l.user_out IS NULL ORDER BY l.id`,
      [U.aside, [...rows.keys()], [...new Set(writersOf(me, p, null).concat(ix.sources.map(s => N(s.creator))))]])) { const m = STANDS.exec(String(l.value)); if (m) last.set(N(l.post_in), { state: m[1], message: N(m[2]), row: rows.get(N(l.post_out)) }); }
    const kept = await readingsOf([...last.keys()]), bySkill = new Map();
    for (const [id, s] of last) {
      const k = kept.get(id); if (!k || !k.says) continue;         // nothing it could have sent
      const how = s.state === 'sent' ? 'good' : s.state === 'edited' ? 'edited' : s.state === 'dismissed' ? 'aside' : s.state === 'read' && s.row.way === 'out' && lastSaid(s.row) > s.message ? 'passed' : '';
      if (!how) continue;
      out[how]++; out.handled++;
      const b = bySkill.get(k.skill.tag) || { tag: k.skill.tag, name: k.skill.name, good: 0, handled: 0 };
      b.handled++; if (how === 'good') b.good++; bySkill.set(k.skill.tag, b);
    }
    out.share = out.handled ? Math.round(100 * out.good / out.handled) : 0;
    out.ready = out.good >= READY.good && out.share >= READY.share;
    out.skills = [...bySkill.values()].sort((a, b) => b.handled - a.handled || a.name.localeCompare(b.name)).slice(0, 60);
    if (recordKept.size > 200) recordKept.clear();
    recordKept.set(p.id, { at: now(), out });
    return out;
  }
  // a reading the member may act on: the reading, its conversation and where it stands
  async function mine(me, tag) {
    const [post] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1) AND body IS NOT NULL`, [String(tag || '').replace(/^#/, '').slice(0, 60)]);
    const k = post ? (await readingsOf([N(post.id)])).get(N(post.id)) : null, m = k ? /^(?:thread|review):(\d+)$/.exec(k.where) : null;
    if (!m) throw new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of Genie AI's that waits for you"));
    const [head] = await q(`SELECT hashtag FROM mench.posts WHERE id = $1`, [N(m[1])]);
    inbox.forget(me);
    const f = head ? await inbox.found(me, head.hashtag) : null;
    if (!f) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That conversation is not one you read here"));
    const projects = await skills.projectsOf(me), p = projects.find(x => x.conns.has(N(f.source.id))) || null;
    const st = (await standing([N(m[1])], writersOf(me, p, f.source))).get(N(m[1]));
    if (!st || st.reading !== N(post.id)) throw new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of Genie AI's that waits for you"));
    return { k, head: N(m[1]), tag: head.hashtag, st, f, id: N(post.id) };
  }
  // POST { do: 'send', reading, text }: a person sends Genie AI's answer, as it is or changed, as their own; { do: 'dismiss', reading }
  async function act(site, me, body = {}) {
    person(me);
    const what = String(body.do || '');
    if (what === 'ask') return ask(site, me, body);
    if (what === 'auto') return setAuto(site, me, body);
    if (what === 'tell') return setTell(site, me, body);
    if (what !== 'send' && what !== 'dismiss') throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this app does"));
    const x = await mine(me, body.reading);
    if (x.st.state !== 'read') throw new Say(x.st.state === 'dismissed' ? Sx('SayThatAnswerWasSetAsideAlready', "That answer was set aside already") : Sx('SayThatAnswerWasSentAlready', "That answer was sent already"));
    if (what === 'dismiss') { await stand(site, me.id, x.id, x.head, 'dismissed', x.st.message); inbox.forget(me); moved(); return { ok: true, state: 'dismissed' }; }
    if (x.f.row.kind === 'GuestReviews') throw new Say(Sx('SayAReviewIsAnsweredWhereItStandsCopyTheReplyAn3uiy', "A review is answered where it stands: copy the reply and publish it there"));
    if (lastSaid(x.f.row) !== x.st.message) throw new Say(Sx('SayTheConversationHasMovedOnSinceGenieAIReadItO0rne', "The conversation has moved on since Genie AI read it. Open it to answer"));
    const text = String(body.text || x.k.reply || '').trim();
    if (!x.k.skill && !String(body.text || '').trim()) throw new Say(Sx('SayGenieAIFoundNoSkillForThisWriteTheAnswerYour7lub', "Genie AI found no skill for this: write the answer yourself"));
    if (!text) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
    const done = await messaging.send(site, me, { thread: x.tag, text });
    const asWritten = text === x.k.reply;
    await stand(site, me.id, x.id, x.head, asWritten ? 'sent' : 'edited', x.st.message);
    inbox.forget(me); moved(); recordKept.clear();
    log('[genie] member ' + me.id + ' sent the answer of #' + x.k.tag + (asWritten ? ' as Genie AI wrote it' : ', changed'));
    return { ok: true, state: 'sent', via: done.via };
  }
  // the number beside it in a menu: Genie AI's answers that wait for the member, in every project of theirs
  async function count(me) {
    if (!me) return 0;
    const seen = new Set();
    for (const p of await skills.projectsOf(me)) for (const w of await waitingFor(me, p)) seen.add(w.reading);
    return seen.size;
  }
  // what Genie AI made of a conversation, for Messages: its newest reading and where it stands, or null
  async function ofThread(me, tag) {
    const f = me ? await inbox.found(me, String(tag || '').replace(/^#/, '')).catch(() => null) : null;
    if (!f || !READS[f.row.kind]) return null;
    // most conversations were never read by Genie AI: that is asked first, and nothing else is read for them
    const U = await users();
    if (!U.aside || !(await q(`SELECT 1 FROM mench.links l WHERE l.type = $1 AND l.post_out = $2 AND l.value LIKE 'genie:%' AND l.user_in IS NULL AND l.user_out IS NULL LIMIT 1`, [U.aside, f.row.post])).length) return null;
    const projects = await skills.projectsOf(me), p = projects.find(x => x.conns.has(N(f.source.id))) || null;
    const st = (await standing([f.row.post], writersOf(me, p, f.source))).get(f.row.post);
    if (!st) return null;
    const k = (await readingsOf([st.reading])).get(st.reading);
    return k ? { reading: k.tag, state: st.state === 'edited' ? 'sent' : st.state, current: st.message === lastSaid(f.row), review: f.row.kind === 'GuestReviews' || undefined, intent: k.intent, skill: k.skill, confidence: k.confidence, reply: k.says ? k.reply : '', note: k.says ? '' : k.reply } : null;
  }

  return { page, stays, known, tells, act, ask, setAuto, setTell, tellsFor, autoOf, count, heard, consider, catchUp, record, ofThread, waitingFor, reading, readingsOf, users };
};
Object.assign(module.exports, { BORN, MOST, SURE, FRESH, READS, READY, catalogue, relevance, factsText, askFor, askForReview, readAnswer, replyOf, sends });
