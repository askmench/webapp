// App 7704294 on mench.com: Genie AI (@GenieAI).
/* Genie AI: "We need another app called Genie AI, and that Genie AI basically would be a portal, similar to how you see an
   entity interface for ChatGPT or Claude ... Genie AI would be giving information on the properties and the reservations to the
   guest and assisting them with their reservation as a hospitality assistant ... Every time an inbound message comes, we want
   to scan that to see what the intent is and if we can match it to one of the skills ... If it does, then we map that,
   suggest that, and go through the responding process if we have high confidence. If we don't, then we leave it as pending
   for a human to review."

   One reading does all of it. A guest's message is read once by the AI app its member chose for the AI feature
   @GenieGuestReplies (apps/3895805.js), with that member's own key: Mench pays for no AI. What it is told is the context of the
   message by the one rule (apps/7723776.context.js): the property and the stay, as far as a guest may read them. That is what a listing says to anyone, a
   booked guest's own booking, and what lets someone in only near the stay (apps/3900176.js genieFacts), and what whoever runs the space wrote
   about them for everyone. Then the conversation, as any is told (apps/7723776.conversation.js), what guests want, as a numbered tree (apps/7704294.wants.js), and
   the space's skills in force for that property (apps/7704290.js), numbered, each with all it leads to and every fact in its place: of those that
   answer one want, the nearest alone. Never another guest's conversation. It answers with the guest's intent, which want of the tree that is, the one
   skill that answers it or none, the reply written from that skill and the facts alone, and how sure it is. Where no skill answers, the reply is written from the
   facts alone where they answer, and only the rest is a person's. Nothing here has a table of its own:

       the reading      an intent by the version that read, kept as every use of an AI is (apps/3467924.js aside), with what it took.
                        Its words are the reply. It leads to what the guest wants, where the tree has it, to the rules of the law it kept to and to the rule that beats every skill it comes under, and references
                        @GenieAsked with the message read, @GenieIntent with the intent in a sentence, @GenieSkillUsed with the skill's hashtag or, where the facts
                        alone answered, @GenieAnsweredFromFacts, @GenieConfidence with the number, @GenieWaitsForAPerson with what is left for one, each fact it stands on, the property
                        and the stay, and @GenieAI with where it belongs (WHERE): a chat and its key, a guest's conversation and its intent, or the page of a stay and the stay
       the chat         a member asks as a guest would, about a property and a stay they choose: each turn is a reading
                        limited to them, and the turns that share a key are one chat
       a guest's        when a connection writes a message from a guest of a property Genie is on for (the import says so:
       message          onInbound), it is read once the guest has stopped writing, where the last word of the
                        conversation is theirs, where it arrived now and not with an import of old ones, and where the
                        connection's member has the feature on. The reading is limited as the conversation is. A text or a chat
                        at a number no assistant answers by itself is read as well, where its writer is known from a booking
                        (READS; apps/3541686.assistant.js, drafting): what they may be told goes by the same three steps
       a guest's        is read the same way, and answered in public where it stands: so it is told what the listing says of itself to anyone, the review and
       review           the skills, and nothing of the stay (askForReview). What it wrote is a draft to copy, and never sent from here
       what it missed   what came as the server stopped, while its connection was down or before reading was turned on: a loop of
                        Mench's own looks for it (missed), and it is read as any other
       where it stands  on the list @ConversationAside (listed.js), from the reading to the conversation's first intent,
                        written by a member who reads it, for how it stands (STANDS: it waits for a person, a person sent it
                        as it is or changed, Genie AI sent it, or it was set aside), its number the message. The newest stands. Only links written
                        by who reads the conversation count: nobody else's intent is taken for a reading
       whether it was   said by whoever reads the conversation, in Genie Scorecard: the reading on the list @GenieDraftWasGood or
       right            @GenieDraftWasNotGood. The newest word stands (judge)
       sent by itself   only where whoever runs the space switched that on (@GenieAutoReply says it of the space, or of one
                        thing a guest may want there, its value how sure Genie AI must be), where a skill or the facts answered, nothing is
                        left for a person, and it is at least that sure. It goes out as a person's answer does, through
                        the PMS (apps/3541686.messaging.js genieSend), and is written by the version that wrote it. With
                        no such link nothing is sent by itself: every reading waits for a person
       done             never set here. Only a person says a conversation is done (apps/3541686.js) */
'use strict';
const mench = require('../interactions');
const { may, within, through, wrote, among, no, noKey } = require('../rights'), WRITES = 'MayAnswerGuests', inSpaces = require('../spaces');      // (who writes to guests sends what Genie AI wrote, and sets it aside)
const TEACHES = 'MayTeachGenie', SENDS = 'MayLetGenieSend';      // the two key actions of Genie AI that can be given to somebody who runs no space: in the spaces they are in (rights.js)
const often = require('../often'), together = require('../together'), zones = require('../zones');
const listOrder = require('../listorder');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const skill = require('../skills').reads({ KeepToTheLawOfAHome: { needs: 'rules' },
  AnswerAGuestFromOneSkill: { needs: 'facts, asked, skills', may: 'space, a placeholder', lists: { turns: 'gap?, guest?, who?, time?, words', 'wants?': 'number, name, says?, skill?' }, holds: ['"intent"', '"skill"', '"confidence"', '"reply"', '"person"'], both: true },
  AnswerEverythingAGuestAsks: { needs: 'facts, asked, skills', may: 'space, a placeholder', lists: { turns: 'gap?, guest?, who?, time?, words', 'asks?': 'number, says, skill?', 'wants?': 'number, name, says?, skill?' }, holds: ['"asks"', '"skill"', '"confidence"', '"reply"', '"person"', '"task"'], both: true },
  AnswerAGuestReview: { needs: 'listing, facts, asked, skills', may: 'space, guest, where', holds: ['"intent"', '"skill"', '"confidence"', '"reply"', '"person"'], both: true },
  TellGenieAboutAStay: { needs: 'property, facts of the property, stay, facts of the stay, no booking, far off', may: 'over, today', lists: { 'wrote?': 'when?, words' } },
  ShowGenieASkill: { needs: 'name, when, how', may: 'for this property' }
});                                                            // what a model is told, as Mench has it
const crypto = require('crypto');
const { inert, REF_LINE, appliesTo, LISTING_HANDLE } = require('./7704290'), { spoken, hush } = require('./3541686');
const { rank, near } = require('./7723776.context'), { fit } = require('./7723776.conversation'), { keysOf } = require('./7697939');      // the one rule of what a model is told
const { INCLUDE, LISTED_INTENT: LISTED, NEXT, REPLY } = require('../ids');      // what is said of a space, an intent on a list, and what a reading leads to
const Wants = require('./7704294.wants');                      // what guests want, which skill answers each, and the facts
const Asks = require('./7704294.asks');                        // everything a guest asks for in one message, found before it is answered
const Rules = require('./7704294.rules');                      // the rules that beat every skill
const Learns = require('./7704294.learns');                    // what it learns from the answers a person wrote, and which topics ask to go out alone

const N = Number;
const FIRST = { app: 'GenieAI', asked: 'GenieAsked', intent: 'GenieIntent', skill: 'GenieSkillUsed', sure: 'GenieConfidence', auto: 'GenieAutoReply', aside: 'ConversationAside', feature: 'GenieGuestReplies' };      // without these there is no Genie AI. With the rest not held yet, it works without what they say
const BORN = { ...FIRST, tells: 'GenieTells', good: 'GenieDraftWasGood', bad: 'GenieDraftWasNotGood', unheld: 'GenieDraftCannotBeHeld', cost: 'AICostUSD', known: 'GenieAnsweredFromFacts', person: 'GenieWaitsForAPerson', task: 'GenieAsksForATask', wrong: 'NeedsCare', brings: 'BringsAPerson' };
const { MENTION, INCLUDES_ANY: ONLY } = require('../ids');
// what a link of Genie AI's says, each an entity (named.js): how a reading stands, where one belongs, and who is told a custom field and of what it is one
const named = require('../named'), STANDS = named({ read: 'GenieWaitsForAPerson', sent: 'GenieAnswerSent', edited: 'GenieAnswerChanged', auto: 'GenieAnsweredItself', dismissed: 'GenieAnswerSetAside' }), WHERE = named({ chat: 'GenieChatTurn', thread: 'GenieGuestConversation', page: 'GenieGuestPage' });
const MOST = require('../numbers')({ skills: 'SkillsGenieWeighs', skill: 'CharactersOfASkillForGenie', short: 'CharactersOfASkillInShort', catalogue: 'CharactersOfAllSkills',
  all: 'CharactersOfAQuestionToGenie', talk: 'CharactersOfAConversationForGenie', turn: 'CharactersOfEachMessageGenieReads',
  ask: 'CharactersOfAGuestQuestion', facts: 'CharactersOfFactsForGenie', wrote: 'CharactersWrittenOfAStayForGenie', reply: 'CharactersInAnAnswerOfGenie',
  chats: 'ConversationsGenieShows' });      // in characters, but for skills and chats. (all: what one question holds, under what apps/3467924.js aside() sends of it; talk: a conversation, turn: one message of it)
const SURE = require('../numbers')({ usual: 'PercentSureToAnswerByItself', least: 'PercentSureAtTheLeast' });
const WAITS = require('../numbers')({ fresh: ['MinutesAGuestMessageIsNew', 60], quiet: ['QuietSecondsBeforeGenieReads', 1000], back: ['HoursGenieLooksBack', 3600], reviews: ['DaysAReviewIsRead', 86400], aside: ['HoursGenieStepsAside', 3600] });      // fresh, back, reviews: seconds. A message older than `fresh` as it is written came with an import, and is history; what was missed is looked for as far as `back`. A review reaches a PMS hours or days after it was written: it is read as long as it is no older than `reviews`. aside: how long it sends nothing by itself in a conversation whose guest asked for a person
const TEXTS = ['PMSTexts', 'PMSWhatsApp'], REVIEWS = 'GuestReviews', READS = new Set(['Conversations', ...TEXTS, REVIEWS]);      // the kinds of conversation it reads
const { genie: told } = require('./3900176'), TIERS = told.TIERS;      // who a field is told to (apps/3900176.js genieMay says what each covers)
const TELLS = named(told.AT), OF = named({ Listings: 'Listings', Reservations: 'Reservations' });
const AGAIN = require('../numbers')({ times: 'TimesGenieLooksAgain', wait: ['SecondsBeforeGenieLooksAgain', 1000] });                      // a message that came while the listings were still being read is looked at again

/* ---------- the rules: pure: no database ---------- */
const one = (v, most) => String(v ?? '').replace(/[​⁠]/g, '').replace(/\s+/g, ' ').trim().slice(0, most);
// The skills as they are told, numbered: those written for this property first, then the rest. Each is told whole while there
// is room (`room`, in characters), and by its name and its start after that: first the ones written for this property, then
// the ones that share words with what the guest wrote (`about`), as intents are chosen everywhere (apps/7723776.context.js, rank), then as they come.
// { text, byNumber: Map(n → skill), short: Set(the skills told by their start only) }
function catalogue(skills, listingId = 0, { room = MOST.catalogue, about = '' } = {}) {
  const mine = skills.filter(s => s.scope && !s.scope.every && appliesTo(s.scope, listingId)), rest = skills.filter(s => !mine.includes(s));
  const all = [...mine, ...rest].slice(0, MOST.skills), forms = new Map(), short = new Set();
  const nearest = new Map(rank(about, all.map((s, i) => ({ id: -i, title: s.name, text: [s.name, s.when, s.how].join('\n'), s }))).map(r => [r.doc.s, r.score]));
  for (const s of all) {
    const when = one(s.when, 600), how = String(s.how || '').replace(/[​⁠]/g, '').trim(), of = { name: one(s.name, 160) || '#' + s.hashtag, 'for this property': mine.includes(s) };
    if (how.length > MOST.skill) short.add(s);
    forms.set(s, { whole: skill('ShowGenieASkill', { ...of, when, how: how.slice(0, MOST.skill) }), brief: skill('ShowGenieASkill', { ...of, when: when.slice(0, MOST.short), how: when ? '' : one(how, MOST.short) }) });
  }
  // who is given the room first: the ones written for this property, then the nearest to what the guest wrote, then as they come
  const first = [...all].sort((a, b) => (mine.includes(b) - mine.includes(a)) || ((nearest.get(b) || 0) - (nearest.get(a) || 0)) || (all.indexOf(a) - all.indexOf(b)));
  const told = new Set(), brief = new Set();
  let size = 0;
  for (const s of first) { const len = forms.get(s).brief.length + 8; if (size + len > room) break; size += len; told.add(s); }      // by its start at least (8: its number and the line between); past the room, not told at all
  for (const s of first) { if (!told.has(s)) continue; const f = forms.get(s), more = f.whole.length - f.brief.length; if (size + more <= room) size += more; else { brief.add(s); short.add(s); } }
  const byNumber = new Map(), parts = [];
  for (const s of all) { if (!told.has(s)) continue; const n = byNumber.size + 1; byNumber.set(n, s); parts.push(n + '. ' + (brief.has(s) ? forms.get(s).brief : forms.get(s).whole)); }
  return { text: parts.join('\n\n'), byNumber, short };
}
// What is known, as lines: the property, then the stay, then what may not be told yet, and what was written about them for everyone (`wrote`: [{ when, words }]).
// Where there is not room for all of it (`room`), what was found to be needed comes first (`first`: the names, the most important first), then the stay, then what shares words with what the guest wrote (`asked`), then as it comes
const factLines = list => (list || []).map(([k, v]) => k + ': ' + v).join('\n');
function factsText(facts, { asked = '', wrote = [], first = [], room = MOST.facts } = {}) {
  const l = facts && facts.listing, s = facts && facts.stay, want = keysOf(asked), of = (list, place) => ((list || []).map(f => ({ f, at: near(want, f[0], f[1]) + (first.includes(f[0]) ? 1e9 - first.indexOf(f[0]) * 1e6 : place) })));
  const keep = new Set(); let left = room; for (const { f } of [...of(s && s.facts, 1e6), ...of(l && l.facts, 0)].map((x, i) => ({ ...x, i })).sort((a, b) => b.at - a.at || a.i - b.i)) { const size = String(f[0]).length + String(f[1]).length + 3; if (size <= left) { keep.add(f); left -= size; } }
  const kept = list => list && factLines(list.filter(f => keep.has(f)));
  return skill('TellGenieAboutAStay', { property: l && l.t, 'facts of the property': l && kept(l.facts), stay: !!s, 'facts of the stay': s && kept(s.facts), 'no booking': s && !s.booked,
    'far off': s && s.booked && s.phase === 'before', over: s && s.booked && s.phase === 'after', today: facts && facts.today, wrote });
}
// The conversation as any is told: its first message and the last ones whole as far as there is room, those between in short, and past that how many are left out
const talk = (turns, all = MOST.talk) => fit(turns.map(m => ({ ...m, words: String(m.text || '').trim().slice(0, MOST.turn), ideas: [] })), { all, short: MOST.short }).intents
  .map(m => ({ gap: m.gap || '', guest: m.way === 'in', who: m.way === 'in' && m.who ? one(m.who, 60) : '', time: m.time ? String(m.time).slice(0, 16).replace('T', ' ') : '', words: m.words }));
// What the AI is told it is and the rules it answers by, and what it is shown: { system, text }. `space`: its name; `facts`, what was written about
// them for everyone, the conversation, the message to answer, the skills, and the rules that beat every one of them. turns: [{ way: 'in' | 'out', who, text, time }]; `asks`: what they ask for, as it was found before
// (apps/7704294.asks.js), [{ number, says, skill: the number of the skill that answers it }], with `first`, the names of the facts that need; or, where nothing was found before, `wants`: what guests want,
// [{ number: its place in the tree, name, says, skill }]
const withRules = (rules, told) => (rules ? { ...told, system: told.system + '\n\n' + rules } : told);      // the rules that beat every skill are the last thing it is told (apps/7704294.rules.js)
// (`atOnce`: everything they ask for is answered at once. That is for whoever runs Mench to say yes to first, in Skills: until then a message is answered from one skill, and nothing is found before)
const atOnce = () => skill.has('AnswerEverythingAGuestAsks');
const askFor = ({ space = '', facts, wrote = [], turns = [], asked, skills, asks = null, first = [], wants = [], rules = '' }) => withRules(rules, skill.both(atOnce() ? 'AnswerEverythingAGuestAsks' : 'AnswerAGuestFromOneSkill', { space, 'a placeholder': '{{guest_first}}', facts: factsText(facts, { asked, wrote, ...(asks ? { first, room: Asks.MOST.facts } : {}) }),
  asked: String(asked || '').trim().slice(0, MOST.ask), skills, ...(atOnce() ? { asks: asks || [] } : {}), wants, turns: talk(turns, asks ? Asks.MOST.talk : MOST.talk) }));
// The same for a guest's review, which is answered in public: what the listing says of itself to anyone, the review with its score, who wrote it, and where. Nothing of the stay
const askForReview = ({ space = '', facts, asked, skills, guest = '', where = '', rules = '' }) => withRules(rules, skill.both('AnswerAGuestReview', { space, listing: facts.listing.t, facts: factLines(facts.listing.facts).slice(0, MOST.facts), asked, skills, guest: one(guest, 60), where: one(where, 80) }));
// The facts an answer stands on, by their entities: of what is known of the home and the stay, those it names (`on`); of what its skill says, those whose words stand in the reply. known: [[what, value, its
// entity]]; used: the skill's, [[its entity, value]] (apps/7704294.wants.js, filled)
const plain = v => one(v, 120).toLowerCase(), stands = (reply, v) => { const w = plain(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return !!w && new RegExp('(^|[^\\p{L}\\p{N}])' + w + '($|[^\\p{L}\\p{N}])', 'u').test(reply); };
function stoodOn({ reply, on = [], skill = null, asks = [{ skill }] }, known = []) {
  const words = String(reply || '').toLowerCase(), names = new Set(on);
  return [...new Set([...known.filter(([k, , id]) => id && names.has(plain(k))).map(f => N(f[2])), ...asks.flatMap(a => (a.skill && a.skill.used) || []).filter(([, v]) => stands(words, v)).map(([id]) => N(id))])].slice(0, 20);
}
const HIDDEN = /\[\s*(?:key|card|email|phone|masked)\s*\d{1,4}\s*\]/i;      // a stand-in of apps/5706500.js still in a text
/* What the AI answered, read: { intent, want (its place in the tree, or ''), skill (the one it named, or null: a reply with none is from the facts alone), confidence, reply, person, task }, or null where it cannot be read. Of several
   things asked for at once, `asks` has each, { says, want, skill, confidence }, and the rest says the first of them, as sure as the least sure. `asked`: what was found before they were answered, [{ says, want }]: one the answer says nothing of is left open */
function readAnswer(raw, byNumber, asked = []) {
  const j = Asks.objectOf(raw); if (!j) return null;
  const sure = v => Math.max(0, Math.min(100, Math.round(N(v)) || 0)), place = v => (/^\d+(\.\d+)*$/.test(one(v, 20)) ? one(v, 20) : ''), list = v => (Array.isArray(v) ? v : []), heard = new Set();
  let asks = (Array.isArray(j.asks) ? j.asks : [{ says: j.intent, want: j.want, skill: j.skill, confidence: j.confidence }]).slice(0, Asks.MOST.asks * 2).map(a => { const i = Math.round(N(a && a.number)) - 1, was = asked[i]; if (was) heard.add(i);
    return { says: was ? was.says : one(a && a.says, 200), want: was && was.want ? was.want.n : place(a && a.want), skill: byNumber.get(Math.round(N(a && a.skill))) || null, confidence: sure(a && a.confidence) }; });
  let reply = String(j.reply ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, MOST.reply);
  if (/\{\{[^}]*\}\}/.test(reply)) reply = '';                 // a placeholder left in is no answer to send
  asks = [...asks.filter(a => a.says || (!asked.length && (a.skill || reply))), ...asked.filter((a, i) => !heard.has(i)).map(a => ({ says: a.says, want: a.want ? a.want.n : '', skill: null, confidence: 0 }))]; if (!asks.length && reply) asks = [{ says: '', want: '', skill: null, confidence: 0 }];
  if (!asks.some(a => a.says) && !reply) return null;
  if (!reply) for (const a of asks) a.confidence = a.skill ? Math.min(a.confidence, 40) : 0;      // nothing to say: never sure
  const open = asked.filter((a, i) => !heard.has(i)).map(a => a.says); let person = one(j.person, 240) || (reply && open.length ? Sx('SayTheAnswerSaysNothingOfThis2qhi', "The answer says nothing of this: {}", one(open.join(' '), 200)) : '');
  // A stand-in a guardrail of the member's left in (apps/5706500.js: "[key 1]" where a password stood, which is never put back): the
  // answer lacks what it stands for, so it is a person's to finish and never goes by itself
  if (HIDDEN.test(reply)) { for (const a of asks) a.confidence = Math.min(a.confidence, SURE.least - 1); person = person || Sx('SayAValueYourGuardrailsHideFromTheModelIsMissin7zyd', "A value your guardrails hide from the {model} is missing from the answer: put it in before you send it"); }
  const law = list(j.law).map(t => one(t, 60).replace(/^#/, '').toLowerCase());      // the rules of the law it kept to, by their signs (KeepToTheLawOfAHome)
  const on = list(j.facts).slice(0, 40).map(t => plain(t)).filter(Boolean);      // the facts it says it stands on, by their names
  const rule = Math.round(N(j.rule)) || 0, task = one(j.task, 140);      // the number of the rule that beats every skill it comes under, and what somebody has to do so that they get what they ask for
  return { intent: asks[0].says, want: asks[0].want, skill: asks[0].skill, confidence: Math.min(...asks.map(a => a.confidence)), reply, person, ...(asks.length > 1 ? { asks } : {}), ...(task ? { task } : {}), ...(law.length ? { law } : {}), ...(on.length ? { on } : {}), ...(rule > 0 ? { rule } : {}) };
}
/* What the answer comes to by the rules, which a model does not settle, for each thing that was asked. `tree`: what guests want; `answers`: which skill answers each, there (Wants.answering). The want is the one the
   model named, else the one its skill was written for. An answer from a skill that answers something else, from one a fact is missing for, or from the facts alone where a skill is
   for it, is a person's to check */
function settled(found, tree, answers) {
  const each = (found.asks || [{ says: found.intent, want: found.want, skill: found.skill, confidence: found.confidence }]).map(a => {
    const w = tree.find(x => x.n === a.want) || null, s = a.skill, of = s && (s.wants || []).length ? s.wants : null, right = w && answers.get(w.id), out = { ...a, want: w || (of && tree.find(x => x.id === of[0])) || null, why: '' };
    const doubt = why => { out.confidence = Math.min(out.confidence, SURE.least - 1); out.why = out.why || why; };
    if (s && w && (right ? right.skill.id !== s.id : !!of)) doubt(Sx('SayThisWasAnsweredFromASkillThatIsForSomethingE3wj8', "This was answered from {a skill} that is for something else: check it"));
    if (!s && right && found.reply) doubt(Sx('SayASkillSaysHowThisIsAnsweredAndTheAnswerDoesN8xmr', "{A skill} says how this is answered, and the answer does not go by it: {}", one(right.skill.name, 120)));
    if (s && (s.missing || []).length) doubt(Sx('SayIsNotKnownForThisListing2n8a', "{} is not known for this {listing}", s.missing.join(', ')));
    return out; });
  return { ...found, want: each[0].want, skill: each[0].skill, confidence: Math.min(...each.map(a => a.confidence)), person: found.person || (each.find(a => a.why) || { why: '' }).why, ...(found.asks ? { asks: each.map(({ why, ...a }) => a) } : {}) };
}
// what a reading says where it has nothing to send
const noReply = r => r.person ? r.person : r.skill ? Sx('SayTheSkillFitsAndNothingSureEnoughCanBeSaidFro9f06', "The {skill} {} fits, and nothing sure enough can be said from it.", one(r.skill.name, 120)) : Sx('SayNoSkillOfTheSpaceAnswersThis0abw', "No {skill} of the {space} answers this.");
// the words of a reading's intent: what follows its title, without the lines that only reference
const replyOf = body => String(body || '').replace(/\r/g, '').split('\n').slice(1).filter(l => !REF_LINE.test(l)).join('\n').replace(/[​⁠]/g, '').replace(/\n{3,}/g, '\n\n').trim();
// may Genie AI send this reading by itself? Never where something is left for a person, somebody has to do something for it, or a rule that beats every skill bears on it. `auto`: as autoOf has it of its space: whatever it is about, or what
// this guest wants, and then everything they want in it
const sends = (r, auto) => { if (!auto || !r.reply || r.person || r.task || r.rule) return false; const from = a => { const topic = a.want && (auto.topics || []).find(t => t.id === N(a.want.id)); return Math.min(auto.on ? N(auto.sure) || SURE.usual : Infinity, topic ? topic.sure : Infinity); };
  return r.confidence >= Math.max(SURE.least, ...(r.asks || [r]).map(from)); };

const HOUR = require('../numbers')({ readings: 'GenieReadingsAnHour' });
/* ---------- Mench ---------- */
module.exports = ({ q, pool, pub, pms, portfolio, skills, inbox, messaging, ai, context, born, byWhom, comes = async () => [], wants = null, laws = null, rules = null, past = async () => new Map(), sent = async () => new Map(), learns = null, makes = null, tell = () => {}, mail = async () => '', offs = async () => () => false, chatAt = async () => '', to = async () => '', log = () => {}, moved = () => {}, now = () => Date.now(), later = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; }, cancel = t => clearTimeout(t), quiet = null }) => {
  const Say = pub.Say;
  wants = wants || Wants({ q, pub, born, skills, byWhom, log, tells: () => portfolio.genieTells() });
  rules = rules || Rules({ q, pub, born, byWhom, past });
  const read = often(Infinity, { now });                        // readings an hour for one member: a flood of messages does not run a key dry
  // the entities this app writes by, found by the handles they were born with, with the handle each has today
  const entities = () => made('the entities of Genie AI', async () => {
    const at = await born.idsOf(q, Object.values(BORN)), out = { ready: false };
    for (const [k, h] of Object.entries(BORN)) out[k] = N(at[h.toLowerCase()]) || 0;
    const rows = await mench.entities(q, { id: Object.keys(BORN).map(k => out[k]).filter(Boolean) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`);
    out.handle = k => (rows.find(r => N(r.id) === out[k]) || {}).handle || '';
    out.ready = Object.keys(FIRST).every(k => out[k]);
    return out;
  });
  const withHandle = async me => { const [u] = await mench.entities(q, { id: me.id }, `handle, coalesce(nullif(name, ''), handle) AS name`); return { ...me, handle: u ? u.handle : '', name: u ? u.name : '' }; };
  const person = me => { if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };

  /* What whoever runs the space wrote of this stay, of this property and of the multi-unit it is a unit of, where everyone may read it: a guest is told no
     more of them than that. What shares words with what they ask comes first: [{ when, words, law: the rules of the law these words are }]. (Not what they wrote of the space: that is for owners,
     or for whoever visits its site. What it has to say to guests are its skills) */
  async function wroteOf(me, p, facts, asked = '') {
    const of = [facts && facts.stay && facts.stay.id, facts && facts.listing && facts.listing.id, facts && facts.listing && facts.listing.pid].map(N).filter(Boolean), told = new Set(), out = []; let left = MOST.wrote;
    for (const u of await context.readEntities([...new Set(of)])) { if (left < 200) break;
      const got = await context.intentsOf(u, { me, them: { open: true }, by: p.runners, asked, room: left, told });
      for (const id of got.ids) told.add(id); for (const x of got.tops) left -= x.chars; out.push(...got.list.map(x => ({ when: x.when, words: x.words }))); }
    // and the law that holds where the home stands, so that no answer breaks a rule of it (apps/9347229.js)
    const law = laws && facts && facts.listing && portfolio.wholeOf ? await portfolio.wholeOf(me, facts.listing.id).then(homes => laws.toldFor(homes)).catch(e => { log('[genie] the law of a home was not read: ' + String(e && e.message).slice(0, 160)); return []; }) : []; if (law.length) out.push({ when: '', words: skill('KeepToTheLawOfAHome', { rules: law.map(r => '- #' + r.tag + ' ' + r.says).join('\n') }), law });
    return out;
  }
  // Each skill with everything it leads to, to the last intent, as any intent is told: of what this member reads, and written by whoever may write a skill of the space
  async function whole(me, p, list) {
    const d = list.length ? await context.down(list.map(s => s.id), { who: [N(me.id)] }) : { kids: new Map() }, own = new Set(list.map(s => s.id)); if (![...d.kids.values()].some(k => k.length)) return list;
    const words = await context.wordsOf(d, me, true), may = id => words.has(id) && !own.has(id) && [p.runners, p.conns].some(x => x.has(N(d.rows.get(id).creator)));
    return list.map(s => { const at = new Set(), lines = [], walk = (id, place) => (d.kids.get(id) || []).filter(k => may(k) && !at.has(k)).forEach((k, i) => { const n = place + (i + 1); at.add(k); lines.push(n + ' ' + words.get(k)); walk(k, n + '.'); }); walk(s.id, '');
      return lines.length ? { ...s, how: [s.how, ...lines].filter(Boolean).join('\n') } : s; });
  }

  // what guests want, which skill answers each in this home, and each skill it is told with every fact in its place
  async function inForce(me, p, facts) {
    const listingId = facts && facts.listing ? facts.listing.id : 0, tree = await wants.tree(p), mine = await wants.linked(p, [...(await skills.forSpace(p, p.listings || [])).filter(s => listingId ? appliesTo(s.scope, listingId) : s.scope.every), ...await comes(me, WRITES, p.id)], tree);      // (comes: and how whoever asks was told to answer guests, as somebody who holds the superpower for it: apps/10957.skills.js)
    const answers = Wants.answering(tree, mine, listingId ? { id: listingId, pid: facts.listing.pid } : null);
    return { listingId, tree, answers, all: await wants.inWords(p, await whole(me, p, Wants.told(mine, answers)), facts) };
  }
  /* For the assistant of a phone or WhatsApp number (apps/3541686.assistant.js), which answers as one space: the space as Genie AI has it, or null where no home of its is one Genie is on for; and what is
     told there of a home and a stay (`facts`, as portfolio.genieFacts gives them) with the rules that beat every skill and the skills in force, the nearest to what was asked first. `may`: whether whoever writes may be told a skill that says this */
  const place = async (me, space) => (await skills.spacesOf(me)).find(x => x.id === N(space)) || null;
  // what is known of a stay as its guest may be told it by now (the page of their stay, apps/7966811.js: gate), with what they can add to it (Upsells, apps/7970737.js): both handed over once they are there
  let adds = null, pages = null; const withAdds = x => { adds = x; }, withPages = x => { pages = x; }, gated = async facts => (pages && facts ? pages.gate(facts) : facts);
  const known$ = async (me, all) => { const facts = await gated(all), more = adds && facts && facts.stay ? await adds.lines(me, facts).catch(e => { log('[genie] what a guest can add to their stay was not read: ' + String(e && e.message).slice(0, 160)); return []; }) : []; return more.length ? { ...facts, stay: { ...facts.stay, facts: [...facts.stay.facts, ...more] } } : facts; };
  const factsFor = async (me, p, facts, asked = '') => factsText(await known$(me, facts), { asked, wrote: await wroteOf(me, p, facts, asked) });
  async function skillsFor(me, p, facts, asked, { room, may = () => true }) {
    const { listingId, all } = await inForce(me, p, await gated(facts)), told = all.filter(s => may([s.name, s.when, s.how].join('\n')));
    return { text: [Rules.told(await rules.of(p)), catalogue(told, listingId, { room, about: asked }).text].filter(Boolean).join('\n\n'), kept: all.length - told.length };
  }

  /* One reading. `me`: the member whose AI app is asked ({ id, handle }); `p`: the space (apps/7704290.js spacesOf);
     `facts`: portfolio.genieFacts; `turns`: the conversation before the message; `asked`: the message; `where`: a chat's key
     or a conversation's intent, as WHERE says it; `limits`: the lines that keep the reading to its readers; `may`: whether whoever asks may be told a skill that says this; `review`: { guest, where } where it is a review. { reading: { tag, id, by }, intent, want: { tag, name } | null, skill,
     confidence, reply, known: it is from the facts alone, person } or { none: why } where nobody reads for this member. */
  async function reading(site, me, { p, facts, turns, asked, where, limits, files = [], own = false, may = () => true, review = null }) {
    const U = await entities();
    if (!U.ready) return { none: 'ready' }; facts = await known$(me, facts);
    const force = await inForce(me, p, facts), { listingId, all: every } = force, { tree, answers } = review ? { tree: [], answers: new Map() } : force, all = every.filter(s => may([s.name, s.when, s.how].join('\n'))), held = await rules.of(p), beat = Rules.told(held), byFact = await factsKnown(), known = [...((facts && facts.listing && facts.listing.facts) || []), ...((!review && facts && facts.stay && facts.stay.facts) || [])];      // (a review wants nothing of the tree, and is told nothing of the stay)
    const words = String(asked || '').trim().slice(0, MOST.ask), about = [words, ...(turns || []).filter(t => t.way === 'in').slice(-3).map(t => t.text)].join(' '), language = (words.length >= 12 && await pub.tongue(q, words)) || 'en', names = [...new Set(known.map(f => String(f[0])))];
    // what they ask for, each thing by itself, found before any of it is answered (apps/7704294.asks.js). Where that is not answered, everything is told at once, and the answer finds it
    const first = review || !tree.length || !atOnce() || !Asks.ready() ? null : await asksOf(site, me, { own, limits, files, language, tree, names, ask: Asks.asking({ space: p.name, asked: words, turns: talk(turns || [], Asks.MOST.before), known: names, wants: tree.map(w => ({ number: w.n, name: one(w.name, 120), says: one(w.says, 240) })) }) });
    const listed = first ? first.asks : [], some = first ? Asks.chosen(all, listed, answers, [words, ...listed.map(a => a.says)].join(' ')) : all, of = (at, w) => (w && answers.has(w.id) ? at.get(N(answers.get(w.id).skill.id)) || '' : ''), numbers = byNumber => new Map([...byNumber].map(([n, s]) => [N(s.id), n]));
    const wanted = byNumber => { const at = numbers(byNumber); return first ? { first: first.facts, asks: listed.map((a, i) => ({ number: i + 1, says: a.says, skill: of(at, a.want) })) } : { wants: tree.map(w => ({ number: w.n, name: one(w.name, 120), says: one(w.says, 240), skill: of(at, w) })) }; };
    const wrote = review ? [] : await wroteOf(me, p, facts, about), asks = (text, by) => (review ? askForReview({ space: p.name, facts, asked: words, skills: text, rules: beat, ...review }) : askFor({ space: p.name, facts, wrote, turns, asked: words, skills: text, rules: beat, ...wanted(by) }));
    const lead = asks('', new Map()).text.length + beat.length + (first ? 0 : tree.length * 13);      // (13: the number of its skill, beside each)
    // every skill is told whole while the question holds them; past that, the ones nearest what the guest wrote are
    const cat = catalogue(some, listingId, { room: Math.max(4000, Math.min(MOST.catalogue, MOST.all - lead)), about });
    let found = null; const callers = review ? new Set() : await bringing();
    const usable = () => !!(found && found.reply && ([found, ...(found.asks || [])].some(a => a.skill) || U.known)), each = () => found.asks || [{ says: found.intent, want: found.want, skill: found.skill, confidence: found.confidence }];      // what has nothing to send is told in words, and never kept as an answer
    const made = await ai.feature(site, me, BORN.feature, { own, may: () => (first ? true : read(me.id, HOUR.readings)), ...asks(cat.text, cat.byNumber),
      limits, files, language,
      reshape: raw => { found = readAnswer(raw, cat.byNumber, listed); if (found) { const said = found.law || []; found = settled(found, tree, answers); found.law = wrote.flatMap(w => w.law || []).filter(r => said.includes(r.tag.toLowerCase()));
          found.facts = stoodOn(found, known).map(id => byFact.get(id)).filter(Boolean); found.rule = held[found.rule - 1] || null; if (found.rule) found.person = found.person || found.rule.says;
          found.calls = each().some(a => a.want && callers.has(N(a.want.id))); if (found.calls) found.person = found.person || Sx('SayTheyAskForAPersonTakeOver03ni', "They ask for a person: take over"); }
        // a skill it could read only the start of: its answer is for a person to check, never sure enough to go by itself
        if (found && each().some(a => a.skill && cat.short.has(a.skill))) { found.confidence = Math.min(found.confidence, SURE.least - 1); found.person = found.person || Sx('SayTheSkillWasReadByItsStartOnlyCheckTheAnswerA6ra8', "The {skill} was read by its start only: check the answer against it"); }
        return !found ? '' : usable() ? found.reply : noReply(found); },
      title: () => Sx('SayGenieAI9eco', "{Genie AI}: {}", one(each().map(a => a.says).join(' '), 140) || one(words, 100)),
      // what it was asked, then each thing that was asked for with what the guest wants by it and the skill that answers it or, where none does, that it is from what is known: in this order, by which they are read back (readingsOf)
      more: () => ['@' + U.handle('app') + ' ' + where, '@' + U.handle('asked') + ' ' + inert(one(words, MOST.ask)), ...each().flatMap(a => [...(a.says ? ['@' + U.handle('intent') + ' ' + inert(a.says)] : []), ...(a.want ? ['#' + a.want.tag] : []), ...(!usable() ? [] : a.skill ? ['@' + U.handle('skill') + ' ' + a.skill.hashtag] : a.confidence || !found.asks ? ['@' + U.handle('known')] : [])]), ...(first && first.tag ? ['+#' + first.tag] : []),
        ...found.law.map(r => '#' + r.tag), ...(found.rule ? ['#' + found.rule.tag] : []), '@' + U.handle('sure') + ' ' + (usable() ? found.confidence : 0), ...(usable() && found.person && U.person ? ['@' + U.handle('person') + ' ' + inert(found.person)] : []), ...(usable() && found.task && U.task ? ['@' + U.handle('task') + ' ' + inert(found.task)] : []),
        ...(usable() ? found.facts.map(f => '@' + f.handle) : []), ...(facts && facts.listing && facts.listing.h ? ['@' + facts.listing.h] : []), ...(facts && facts.stay && facts.stay.h ? ['@' + facts.stay.h] : [])] });
    if (!made) return { none: 'off' };
    const wantOf = w => (w ? { id: N(w.id), tag: w.tag, name: w.name } : null), skillOf = s => (usable() && s ? { tag: s.hashtag, name: s.name } : null);
    return { reading: { tag: made.hashtag, id: made.id, by: made.by, app: made.app, model: made.model }, intent: found.intent, want: wantOf(found.want), skill: skillOf(found.skill), known: (usable() && !found.skill) || undefined, confidence: usable() ? found.confidence : 0, asks: found.asks ? found.asks.map(a => ({ says: a.says, want: wantOf(a.want), skill: skillOf(a.skill), known: (usable() && !a.skill && a.confidence > 0) || undefined })) : undefined,
      reply: usable() ? found.reply : '', note: usable() ? '' : made.text, person: found.person, task: (usable() && found.task) || undefined, calls: found.calls || undefined, skills: all.length, law: lawIn(found.law), facts: usable() && found.facts.length ? found.facts : undefined, rule: found.rule ? { tag: found.rule.tag, says: found.rule.says } : undefined, cost: N(made.cost) + N(first && first.cost) || undefined };
  }
  /* The first of the two questions (apps/7704294.asks.js): what they ask for, { asks, facts, tag: the intent it is kept as, cost }, or null where nobody answered it, or it could not be read. It is the cheapest version of the member's AI model that is
     good enough (`light`), and counts as the one reading it is a part of */
  async function asksOf(site, me, { own, limits, files = [], language, tree, names, ask }) {
    let got = null; try { const made = await ai.feature(site, me, BORN.feature, { own, light: true, may: () => read(me.id, HOUR.readings), ...ask, limits, files, language, reshape: raw => { got = Asks.found(raw, tree, names); return got ? Asks.said(got) : ''; }, title: () => Sx('SayWhatAGuestAsksFor', "What {a guest} asks for") });
      return made && got ? { ...got, tag: made.hashtag, cost: made.cost } : null; }
    catch (e) { if (!(e instanceof Say)) throw e; log('[genie] what a guest asks for was not found first for member ' + me.id + ': ' + String(e.message).slice(0, 160)); return null; }
  }
  // every fact an answer may stand on: the fields Genie may tell a guest, those a skill works with, and the custom fields somebody chose to have told. Map(its entity → { handle, name })
  const factsKnown = () => made('the facts an answer of Genie AI may stand on', async () => {
    const U = await entities(), of = [...(portfolio.genieTells ? await portfolio.genieTells() : []), ...(wants.fields ? await wants.fields() : [])].map(x => N(x.id)); if (U.tells) of.push(...(await mench.links(q, { entity_type: INCLUDE, entity_in: U.tells, alone: true, num: mench.SOME }, 'DISTINCT l.num')).map(l => N(l.num)));
    return new Map((of.length ? await mench.entities(q, { id: [...new Set(of.filter(Boolean))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
  });
  const lawIn = list => (list.length ? list.map(({ tag, name, at }) => ({ tag, name, at })) : undefined);
  // Readings as they are kept, read back: Map(intent id → { tag, time, by, asked, intent, want, skill, known, confidence, reply, note: what it says where there is no reply, person: what is left for one, task: what somebody has to do for it, where,
  // calls: they ask for a person, asks: of several things asked for at once, each, [{ says, want, skill, known }], law: the rules of the law it kept to, facts: the facts it stands on, each { handle, name }, rule: the one that beats every skill it comes under })
  async function readingsOf(ids) {
    const U = await entities(), out = new Map();
    if (!ids.length || !U.ready) return out;
    for (const p of await mench.intents(q, { with: { u: 'entity_creator' }, id: ids, body: mench.SOME }, `p.id, p.hashtag, p.body, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`))
      out.set(N(p.id), { tag: p.hashtag, time: p.time, by: { handle: p.handle, name: p.name }, asked: '', intent: '', want: undefined, skill: null, confidence: 0, reply: replyOf(p.body), note: '', person: '', task: '', where: '', parts: [] });
    const fields = new Map([[U.asked, 'asked'], [U.intent, 'intent'], [U.skill, 'skill'], [U.sure, 'confidence'], [U.person, 'person'], [U.task, 'task'], [U.known, 'known'], [U.app, 'where']].filter(([id]) => id));
    for (const l of await mench.links(q, { intent_in: [...out.keys()], entity_in: [...fields.keys()], entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value, num', 'id')) {
      const r = out.get(N(l.intent_in)), k = fields.get(N(l.entity_in)), v = String(l.value ?? '').replace(/[​⁠]/g, ''); if (!r || !(v || k === 'known')) continue;
      if (k === 'intent' || k === 'skill' || k === 'known') r.parts.push({ k, v, num: N(l.num) }); else r[k] = k === 'confidence' ? Math.max(0, Math.min(100, N(v) || 0)) : v;
    }
    // the facts each stands on: what it references that is one, with nothing said of it
    const byFact = await factsKnown(); if (byFact.size) for (const l of await mench.links(q, { intent_in: [...out.keys()], entity_in: [...byFact.keys()], entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''` }, 'l.intent_in, l.entity_in', 'l.id')) { const r = out.get(N(l.intent_in)); (r.facts || (r.facts = [])).push(byFact.get(N(l.entity_in))); }
    // each skill by its name today
    const tags = [...new Set([...out.values()].flatMap(r => r.parts.filter(x => x.k === 'skill').map(x => x.v)))];
    const named = new Map((tags.length ? await mench.intents(q, { named: tags.map(t => t.toLowerCase()), body: mench.SOME }, 'hashtag, body') : []).map(s => [s.hashtag.toLowerCase(), one(String(s.body).split('\n')[0], 160)]));
    // a reading leads to each thing the guest wants, to the rules of the law it kept to, and to the rule that beats every skill it comes under
    const leads = await mench.links(q, { with: { p: 'intent_out' }, intent_in: [...out.keys()], entity_type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out, l.num, p.hashtag, p.body', 'l.id'), to = [...new Set(leads.map(l => N(l.intent_out)))], kept = laws ? await laws.rulesAmong(to) : new Map(), beats = await rules.among(to);
    for (const l of leads) { const r = out.get(N(l.intent_in)), rule = kept.get(N(l.intent_out)), beat = beats.get(N(l.intent_out)); if (rule) (r.law || (r.law = [])).push(rule); else if (beat) r.rule = beat; else r.parts.push({ k: 'want', v: { tag: l.hashtag, name: one(String(l.body || '').split('\n')[0], 160) }, num: N(l.num) }); }
    const callers = await bringing(); for (const l of leads) if (callers.has(N(l.intent_out))) out.get(N(l.intent_in)).calls = true;
    // each thing that was asked for begins with its sentence; what it wants and the skill that answers it follow in the words of the reading, and so in the numbers of its links
    for (const r of out.values()) {
      const asks = []; for (const x of r.parts.sort((a, b) => a.num - b.num)) { if (x.k === 'intent' || !asks.length) asks.push({ says: '', want: undefined, skill: null }); const a = asks[asks.length - 1]; if (x.k === 'intent') a.says = x.v; else if (x.k === 'want') a.want = a.want || x.v; else if (x.k === 'known') a.known = true; else a.skill = { tag: x.v, name: named.get(x.v.toLowerCase()) || '#' + x.v }; }
      delete r.parts; const [first] = asks; if (first) Object.assign(r, { intent: first.says, want: first.want, skill: first.skill, ...(first.known ? { known: true } : {}) }); if (asks.length > 1) r.asks = asks;
      if (!(asks.length ? asks : [r]).some(a => a.skill || a.known)) { r.note = r.reply; r.reply = ''; }
    }
    return out;
  }

  /* ---------- a space's switch: does Genie AI send by itself, and how sure must it be ----------
     Whatever a guest wants (@GenieAutoReply, said of the space), or one thing they may want alone, let out in Genie Scorecard: that want on the list @GenieAutoReply, for the space. Either says how sure.
     { on, sure, topics: [{ id: the want, sure }] } */
  async function autoOf(p) {
    const U = await entities();
    if (!U.auto || !p) return { on: false, sure: SURE.usual, topics: [] };
    const by = { if: await wrote('l', SENDS, p.runners, undefined, p.id) }, sureOf = l => { const v = String((l && l.value) || ''); return /^\d{2,3}$/.test(v) ? Math.max(SURE.least, Math.min(100, N(v))) : 0; };
    const [l] = await mench.links(q, { entity_type: INCLUDE, entity_in: U.auto, alone: true, entity_out: p.id, ...by }, 'l.value', 'l.id + 0 DESC', 1), sure = sureOf(l);
    const topics = (await mench.links(q, { entity_type: LISTED, entity_out: U.auto, entity_in: p.id, intent_in: mench.SOME, intent_out: mench.NONE, ...by }, 'DISTINCT ON (l.intent_in) l.intent_in, l.value', 'l.intent_in, l.id DESC')).map(x => ({ id: N(x.intent_in), sure: sureOf(x) })).filter(x => x.sure);
    return { on: !!sure, sure: sure || SURE.usual, topics };
  }
  async function setAuto(site, me, body = {}) {
    person(me);
    const U = await entities(), spaces = await skills.spacesOf(me), want = String(body.space || '').replace(/^@/, '').toLowerCase(), p = spaces.find(x => x.handle.toLowerCase() === want);
    if (!U.auto) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "{Genie AI} is not ready on this {site} yet"));
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (!within(me, SENDS, p)) throw new Say(no(p.name));
    const on = body.on === true, sure = Math.round(N(body.sure)) || SURE.usual, topic = String(body.topic || '').replace(/^#/, '').toLowerCase(), w = topic ? (await wants.tree(p)).find(x => x.tag.toLowerCase() === topic) : null;
    if (topic && !w) throw new Say(Sx('SayChooseWhatTheGuestWantsFromTheList', "Choose what the {guest} wants from the list"));
    if (on && (sure < SURE.least || sure > 100)) throw new Say(Sx('SayHowSureGenieAIMustBeIsANumberFromTo1006x7p', "How sure {Genie AI} must be is a number from {} to 100", SURE.least));
    if (on && body.confirmed !== true) throw new Say(Sx('SayHavingGenieAIAnswerGuestsByItselfHasToBeConf29bs', "Having {Genie AI} answer {guests} by itself has to be confirmed"));
    // (the switch is the link: switched off there is none, whoever switched it on)
    const is = w ? { entity_out: U.auto, entity_in: p.id, intent_in: N(w.id) } : { entity_in: U.auto, entity_out: p.id };
    await together(pool, async run => { const had = (await mench.links(run, w ? { entity_type: LISTED, ...is, intent_out: mench.NONE } : { entity_type: INCLUDE, ...is, alone: true }, 'l.id', 'l.id')).map(r => N(r.id)), last = on ? had.pop() : undefined;
      await mench.takeBack(run, site.id, me.id, had); if (on) await mench.write(run, site.id, me.id, w ? LISTED : INCLUDE, { ...is, value: String(sure), replaces: last }); });
    if (w) await learned().said(site, me, p, N(w.id), on);      // (it asks no more to go out alone, or goes on asking)
    log('[genie] member ' + me.id + ' switched answering by itself ' + (on ? 'on at ' + sure : 'off') + (w ? ' about #' + w.tag : '') + ' for space ' + p.id);
    return { ok: true, auto: await autoOf(p) };
  }

  /* ---------- what else it may tell: a PMS's custom fields, as whoever runs the space chose ----------
     Check-in and check-out instructions and house rules can be custom fields of a PMS, beside cleaning budgets and
     lockbox codes: which of them a guest is told is said field by field, by whoever runs the space: @GenieTells is
     said of the space (listed.js), its number the field; its value is who is told, and whether the field is one of a listing or of a
     reservation, each an entity. A field with no such link is told to nobody. The newest word of whoever runs the space stands. */
  async function tellsOf(p) {
    const U = await entities(), out = new Map();
    if (!U.tells || !p || !p.runners.size) return out;
    for (const l of await mench.links(q, { entity_type: INCLUDE, entity_in: U.tells, alone: true, entity_out: p.id, num: mench.SOME, if: await wrote('l', TEACHES, p.runners, undefined, p.id) }, 'DISTINCT ON (l.num) l.num AS field, l.value', 'l.num, l.id DESC')) {
      const tier = TELLS.of(l.value), of = OF.of(TELLS.rest(l.value));
      if (tier && of) out.set(N(l.field), { tier, of });
    }
    return out;
  }
  // what a space has Genie AI tell besides, as portfolio.genieFacts takes it: [{ id, name, tier, of }]
  const tellsFor = async p => (!p ? [] : made('what the space ' + p.id + ' has Genie AI tell besides, as ' + [...p.runners].sort((a, b) => a - b).join('+') + ' say', async () => {
    const t = await tellsOf(p), names = new Map((t.size ? await mench.entities(q, { id: [...t.keys()] }, `id, coalesce(nullif(name, ''), handle) AS name`) : []).map(r => [N(r.id), r.name]));
    return [...t].map(([id, v]) => ({ id, name: names.get(id) || '', tier: v.tier, of: v.of })).filter(x => x.name);
  }));
  // the custom fields of the space's connections, as the member's are listed (apps/3900164.js customFields): [{ id, handle, name, of, values }]
  async function customOf(site, me, p) {
    const all = await pms.customFields(site, me, '').catch(e => { if (e instanceof Say) return null; throw e; });
    if (!all || !Array.isArray(all.kinds)) return [];
    const mine = new Set((await mench.entities(q, { id: [...p.conns] }, 'handle')).map(r => String(r.handle).toLowerCase())), out = [];
    for (const k of all.kinds) for (const u of k.entities || []) {
      const here = (u.fields || []).filter(f => mine.has(String(f.connection || '').toLowerCase()));
      if (here.length && u.entity && (k.of === 'Listings' || k.of === 'Reservations')) out.push({ id: N(u.entity.id), handle: u.entity.handle, name: u.entity.name || u.entity.handle, of: k.of, values: here.reduce((sum, f) => sum + (N(f.values) || 0), 0) });
    }
    return out;
  }
  const spaceOf = async (me, handle) => { const want = String(handle || '').replace(/^@/, '').toLowerCase(); return (await skills.spacesOf(me)).find(x => x.handle.toLowerCase() === want) || null; };
  // GET /api/genieai/tells?space=: each custom field of the space's connections with who is told it; for whoever runs the space, all of them
  async function tells(site, me, query = {}) {
    if (!me) return { signin: true };
    const p = await spaceOf(me, query.space);
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const sets = within(me, TEACHES, p), chosen = await tellsOf(p), fields = sets ? await customOf(site, me, p) : [];
    const rows = sets ? fields.map(f => ({ handle: f.handle, name: f.name, of: f.of, values: f.values, tier: (chosen.get(f.id) || {}).tier || 'off' }))
      : (await tellsFor(p)).map(f => ({ name: f.name, of: f.of, tier: f.tier }));
    // what it tells of itself, in every space: the fields Mench lists, under the entity that says who is told
    const list = await portfolio.genieTells(), at = await born.idsOf(q, Object.values(told.AT)), names = new Map((await mench.entities(q, { id: Object.values(at) }, 'id, handle')).map(r => [N(r.id), r.handle]));
    const always = told.TIERS.map(tier => ({ tier, handle: names.get(N(at[told.AT[tier].toLowerCase()])) || '', fields: list.filter(x => x.tier === tier).map(x => x.name) }));
    return { ok: true, can: sets, rules: (await rules.of(p)).map(({ tag, says, own }) => ({ tag, says, own })), ready: !!(await entities()).tells, always, near: told.near, sets: may(me, 'MayPlaceEntities'), fields: rows.sort((a, b) => (a.of === 'Listings' ? 0 : 1) - (b.of === 'Listings' ? 0 : 1) || listOrder.names(a.name, b.name)) };
  }
  // POST { do: 'tell', space, field: its entity's handle, tier: anyone | confirmed | near | off, confirmed }
  async function setTell(site, me, body = {}) {
    person(me);
    const U = await entities(), p = await spaceOf(me, body.space), tier = String(body.tier || ''), want = String(body.field || '').replace(/^@/, '').toLowerCase();
    if (!U.tells) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "{Genie AI} is not ready on this {site} yet"));
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (!within(me, TEACHES, p)) throw new Say(no(p.name));
    if (tier !== 'off' && !TIERS.includes(tier)) throw new Say(Sx('SayChooseWhoIsTold', "Choose who is told"));
    const f = (await customOf(site, me, p)).find(x => x.handle.toLowerCase() === want);
    if (!f) throw new Say(Sx('SayChooseACustomFieldOfThisSpacesConnections6jmh', "Choose {a custom field} of this {space}'s {connections}"));
    if (tier === 'anyone' && body.confirmed !== true) throw new Say(Sx('SayTellingAFieldToAnyoneWhoAsksHasToBeConfirmed', "Telling a field to anyone who asks has to be confirmed"));
    await together(pool, async run => { const had = (await mench.links(run, { entity_type: INCLUDE, entity_in: U.tells, alone: true, entity_out: p.id, num: f.id }, 'l.id', 'l.id')).map(r => N(r.id)), last = tier === 'off' ? undefined : had.pop();
      await mench.takeBack(run, site.id, me.id, had); if (tier !== 'off') await mench.write(run, site.id, me.id, INCLUDE, { entity_in: U.tells, entity_out: p.id, num: f.id, value: TELLS.say(tier, OF[f.of]), replaces: last }); });
    log('[genie] member ' + me.id + ' has @' + f.handle + ' told to ' + (tier === 'off' ? 'nobody' : tier) + ' in space ' + p.id);
    return { ok: true, field: f.handle, tier };
  }

  /* ---------- the chat ---------- */
  // the turns of the member's chats: every reading kept to them that says it is one, oldest first
  async function chatRows(me, key = '') {
    const U = await entities();
    if (!U.ready) return [];
    return q(`SELECT l.intent_in AS id, l.value FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_type = $2 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND ${key ? 'l.value = $4' : WHERE.at('l.value', 'chat')}
        AND EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = l.intent_in AND o.entity_type = $3 AND o.entity_in = $${key ? 5 : 4} AND o.entity_out IS NULL AND o.intent_out IS NULL)
      ORDER BY l.intent_in DESC LIMIT ${key ? 60 : 600}`, key ? [U.app, MENTION, ONLY, WHERE.say('chat', key), me.id] : [U.app, MENTION, ONLY, me.id]);
  }
  const keyOf = v => ((WHERE.of(v) === 'chat' && /^@\S+ ([a-f0-9]{12})$/.exec(String(v))) || [])[1] || '';
  // what a turn's intent names besides: the property and the stay it was asked about (handles)
  async function contextOf(intentId) {
    const rows = await mench.links(q, { with: { u: 'entity_in' }, intent_in: intentId, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE, 'u.handle': { match: '^S[0-9a-f]{14}$' } }, 'u.handle, u.name', 'l.id');
    return { listing: (rows.find(r => r.name === 'Listing') || {}).handle || '', stay: (rows.find(r => r.name === 'Reservation') || {}).handle || '' };
  }
  // GET /api/genieai: the spaces, the chosen one's properties, who reads for the member, the switch, their chats, one chat opened, and what waits for a person
  async function page(me, query = {}) {
    if (!me) return { signin: true };
    const U = await entities();
    if (!U.ready) return { ok: true, ready: false };
    const spaces = await skills.spacesOf(me), want = String(query.space || '').replace(/^@/, '').toLowerCase(), p = spaces.find(x => x.handle.toLowerCase() === want) || spaces[0] || null;
    const by = await ai.featureBy(me, BORN.feature, true), out = { ok: true, ready: true, reader: by, spaces: spaces.map(x => ({ handle: x.handle, name: x.name, cover: x.cover, runs: x.runs })), space: p ? p.handle : '' };
    if (!p) return { ...out, listings: [], chats: [], waiting: [], auto: { on: false, sure: SURE.usual }, can: {} };
    const rows = await chatRows(me), byKey = new Map();
    for (const r of rows) { const k = keyOf(r.value); if (!k) continue; const c = byKey.get(k) || { key: k, first: N(r.id), last: N(r.id), turns: 0 }; c.first = Math.min(c.first, N(r.id)); c.last = Math.max(c.last, N(r.id)); c.turns++; byKey.set(k, c); }
    const chats = [...byKey.values()].sort((a, b) => b.last - a.last).slice(0, MOST.chats), firsts = await readingsOf(chats.map(c => c.first));
    const open = keyOf(WHERE.say('chat', String(query.chat || ''))), turnIds = open ? rows.filter(r => keyOf(r.value) === open).map(r => N(r.id)).sort((a, b) => a - b) : [];
    const turns = turnIds.length ? await readingsOf(turnIds) : new Map(), ctx = turnIds.length ? await contextOf(turnIds[0]) : null;
    return { ...out, loading: p.listings === null || undefined, listings: (p.listings || []).map(l => ({ h: l.h, t: l.t, parent: l.parent || undefined, multi: l.multi || undefined, address: l.address || undefined })),
      auto: await autoOf(p), can: { set: within(me, SENDS, p), answer: within(me, WRITES, p), teach: within(me, TEACHES, p) || may(me, 'MayWriteSkills') }, skills: (await skills.forSpace(p, p.listings || [])).length,
      chats: chats.map(c => { const f = firsts.get(c.first); return { key: c.key, title: f ? one(f.asked, 90) : '', time: f ? f.time : null, turns: c.turns }; }).filter(c => c.title),
      chat: open && turnIds.length ? { key: open, ...ctx, turns: turnIds.map(id => turns.get(id)).filter(Boolean).map(({ where, ...t }) => t) } : undefined,
      waiting: await waitingFor(me, p), learned: await learned().waiting(me, p) };
  }
  // the stays of a property the chat can be about
  async function stays(me, query = {}) {
    if (!me) return { signin: true };
    const list = await portfolio.genieStays(me, String(query.listing || ''));
    return { ok: true, loading: list === null || undefined, stays: list || [] };
  }
  // What Genie AI would be told of a property and a stay, for the member to see before they ask: the same lines, by the
  // same tiers (apps/3900176.js genieTold), of what they themselves read. GET /api/genieai/facts?listing=&stay=
  async function known(me, query = {}) {
    if (!me) return { signin: true };
    const lh = String(query.listing || '').replace(/^@/, ''), sh = String(query.stay || '').replace(/^@/, '');
    const p = lh ? (await skills.spacesOf(me)).find(x => (x.listings || []).some(l => l.h === lh)) : null;
    if (!p) throw new Say(Sx('SayChooseAListingGenieIsOnFor7rcj', "Choose {a listing} {Genie} is on for"));
    const facts = await portfolio.genieFacts(me, { listing: lh, reservation: sh, tells: await tellsFor(p) });
    if (facts === null) return { ok: true, loading: true };
    return { ok: true, text: await factsFor(me, p, facts), stay: facts.stay ? { booked: facts.stay.booked, phase: facts.stay.phase } : undefined };
  }
  // POST { do: 'ask', space, listing, stay, chat, text }: one turn of a chat, read as a guest's message would be
  const KEY = /^[a-f0-9]{12}$/;
  async function ask(site, me0, body = {}) {
    person(me0);
    const me = await withHandle(me0), text = String(body.text || '').replace(/\r\n?/g, '\n').trim();
    if (text.length < 2) throw new Say(Sx('SayWriteWhatTheGuestAsks', "Write what the {guest} asks"));
    if (text.length > MOST.ask) throw new Say(Sx('SayAMessageIsCharactersAtMost94g8', "{A message} is {} characters at most", MOST.ask.toLocaleString('en-US')));
    const spaces = await skills.spacesOf(me), want = String(body.space || '').replace(/^@/, '').toLowerCase(), p = spaces.find(x => x.handle.toLowerCase() === want);
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (!(await ai.featureBy(me, BORN.feature, true))) throw new Say(Sx('SayGenieAIAnswersWithYourOwnAIModelConnectOneFi1n1m', "{Genie AI} answers with your own {AI model}: connect one first. If you turned {Genie Guest Replies} off in {AI Settings}, turn it back on"));
    const lh = String(body.listing || '').replace(/^@/, ''), sh = String(body.stay || '').replace(/^@/, '');
    if (lh && !(p.listings || []).some(l => l.h === lh)) throw new Say(Sx('SayChooseAListingGenieIsOnForIn0s24', "Choose {a listing} {Genie} is on for in {}", p.name));
    const facts = lh || sh ? await portfolio.genieFacts(me, { listing: lh, reservation: sh, tells: await tellsFor(p) }) : { listing: null, stay: null };
    if (facts === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment"));
    if (sh && !facts.stay) throw new Say(Sx('SayThatStayIsNotOneOfThisListings7hxg', "That stay is not one of this {listing}'s"));
    const key = KEY.test(String(body.chat || '')) ? String(body.chat) : crypto.randomBytes(6).toString('hex');
    const before = KEY.test(String(body.chat || '')) ? [...(await readingsOf((await chatRows(me, key)).map(r => N(r.id)))).entries()].sort((a, b) => a[0] - b[0]).map(x => x[1]) : [];
    const turns = before.flatMap(t => [{ way: 'in', text: t.asked }, ...(t.reply ? [{ way: 'out', text: t.reply }] : [])]);      // where there was no reply, nothing was said to the guest
    const r = await reading(site, me, { p, facts, turns, asked: text, where: WHERE.say('chat', key), limits: [';@' + me.handle], own: true });
    if (r.none) throw new Say(Sx('SayGenieAIAnswersWithYourOwnAIModelConnectOneFi1n1m', "{Genie AI} answers with your own {AI model}: connect one first. If you turned {Genie Guest Replies} off in {AI Settings}, turn it back on"));
    return { ok: true, chat: key, turn: { tag: r.reading.tag, time: new Date(now()).toISOString(), by: r.reading.by, asked: text, intent: r.intent, want: r.want || undefined, asks: r.asks, skill: r.skill, known: r.known, confidence: r.confidence, reply: r.reply, note: r.note, person: r.reply ? r.person : '', task: r.task, law: r.law, facts: r.facts, rule: r.rule }, skills: r.skills };
  }

  /* POST /api/genieai/guest: what a guest wrote in an app of somebody else's, asked through the API (apps/3901682.js) as whoever its key belongs to, with the AI model of theirs: { text, space, listing, reservation, home, stay, before, chat }. A home and a stay
     Mench holds are found by their handle, by what the listing is called and by the confirmation code, and told as any guest's are; `home` and `stay` are what the app itself knows of them, in its own words, a fact a line, for those Mench does not hold. `before`: what
     was said until now, a line each, and > before a line of the guest's. It gives what the guest wants, the answer, how sure it is, and the work it makes. Nothing is sent to anybody, and what was asked is kept as any reading is, for its member alone */
  async function guest(site, me0, body = {}) {
    if (!me0 || me0.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); const me = await withHandle(me0), words = (v, most) => String(v ?? '').replace(/\r\n?/g, '\n').trim().slice(0, most), text = words(body.text, MOST.ask + 1), bare = v => String(v ?? '').replace(/^@/, '').trim().toLowerCase();
    if (text.length < 2) throw new Say(Sx('SayWriteWhatTheGuestAsks', "Write what the {guest} asks")); if (text.length > MOST.ask) throw new Say(Sx('SayAMessageIsCharactersAtMost94g8', "{A message} is {} characters at most", MOST.ask.toLocaleString('en-US')));
    const spaces = await skills.spacesOf(me), p = body.space ? spaces.find(x => x.handle.toLowerCase() === bare(body.space)) : spaces[0]; if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (!(await ai.featureBy(me, BORN.feature, true))) throw new Say(Sx('SayGenieAIAnswersWithYourOwnAIModelConnectOneFi1n1m', "{Genie AI} answers with your own {AI model}: connect one first. If you turned {Genie Guest Replies} off in {AI Settings}, turn it back on"));
    const l = body.listing ? (p.listings || []).find(x => [x.h, x.t].some(v => bare(v) === bare(body.listing))) : null; if (body.listing && !l) throw new Say(Sx('SayChooseAListingGenieIsOnForIn0s24', "Choose {a listing} {Genie} is on for in {}", p.name));
    const code = bare(body.reservation), found$ = code ? (/^s[0-9a-f]{14}$/.test(code) ? [{ h: 'S' + code.slice(1) }] : await portfolio.staysBy(me, { codes: [code], conns: p.conns })) : [], s = (found$ || [])[0]; if (code && found$ && !s) throw new Say(Sx('SayNoReservationThatIsNotOverHasTheCode42ea', "No {reservation} that is not over has the code {}", String(body.reservation).slice(0, 40)));
    let facts = found$ === null ? null : l || s ? await portfolio.genieFacts(me, { listing: l ? l.h : '', reservation: s ? s.h : '', tells: await tellsFor(p) }) : { listing: null, stay: null }; if (facts === null) throw new Say(Sx('SayYourListingsAreStillBeingReadTryAgainInAMome5uq7', "Your {listings} are still being read. Try again in a moment")); if (s && !facts.stay) throw new Say(Sx('SayThatStayIsNotOneOfThisListings7hxg', "That stay is not one of this {listing}'s"));
    // what the app says of them stands beside what Mench holds, and is told whatever the day: it decided what its guest may know
    const said = (v, was) => { const own = words(v, MOST.facts).split('\n').map(x => x.trim()).filter(Boolean).map(x => { const i = x.indexOf(': '); return i > 0 && i < 80 ? [x.slice(0, i), x.slice(i + 2).trim()] : [Sx('SayAsTheAppHasIt', "As the {app} has it"), x]; }); return !own.length ? was : { ...(was || { t: '', booked: true, phase: 'near' }), facts: [...((was || {}).facts || []), ...own] }; }; facts = { ...facts, listing: said(body.home, facts.listing), stay: said(body.stay, facts.stay) };
    const earlier = words(body.before, MOST.talk).split('\n').map(line => ({ way: /^\s*>/.test(line) ? 'in' : 'out', text: line.replace(/^\s*>\s*/, '').trim() })).filter(x => x.text).slice(-60);
    const key = KEY.test(String(body.chat || '')) ? String(body.chat) : crypto.randomBytes(6).toString('hex'), kept = body.chat === key && !earlier.length ? [...(await readingsOf((await chatRows(me, key)).map(r => N(r.id)))).entries()].sort((a, b) => a[0] - b[0]).map(x => x[1]) : [];
    const r = await reading(site, me, { p, facts, turns: [...earlier, ...kept.flatMap(k => [{ way: 'in', text: k.asked }, ...(k.reply ? [{ way: 'out', text: k.reply }] : [])])], asked: text, where: WHERE.say('chat', key), limits: [';@' + me.handle], own: true }); if (r.none) throw new Say(Sx('SayGenieAIDidNotAnswerLookAtTheAIModelItUsesInA4740', "{Genie AI} did not answer. Look at the {AI model} it uses in {AI Settings}"));
    // the work it makes: what is wrong in their stay, and what only a person can settle
    const asks = r.asks || [{ says: r.intent || '', want: r.want, skill: r.skill }], wrong = await wrongAmong(asks.map(a => a.want && a.want.id)), home = (facts.listing || {}).t || undefined;
    return { ok: true, chat: key, reading: r.reading.tag, asks: asks.map(a => a.says).filter(Boolean).join(' '), want: r.want ? { tag: r.want.tag, name: r.want.name } : null, requests: r.asks ? asks.map(a => ({ says: a.says, want: a.want ? { tag: a.want.tag, name: a.want.name } : null, skill: a.skill })) : undefined, reply: r.reply, confidence: r.confidence, skill: r.skill, facts: r.facts ? r.facts.map(f => f.name) : undefined, note: r.reply ? undefined : r.note || undefined,
      tasks: [...(r.task ? [{ title: r.task, because: asks.map(a => a.says).filter(Boolean).join(' '), home }] : []), ...asks.filter(a => a.want && wrong.has(a.want.id) && !r.task).map(a => ({ title: a.says || a.want.name, because: a.want.name, home })), ...(r.person ? [{ title: r.person, because: Sx('SayOnlyAPersonCanSettleIt', "Only a person can settle it"), home }] : [])] };
  }

  /* ---------- a guest who asks for a person ----------
     What a guest wants that references @BringsAPerson is never answered by Genie AI alone: a person takes over. Whoever may answer guests in that space is told at once, by day or by night, on the phone or computer they chose, and by email
     where they chose none; not who is off that day (apps/11662710.js), unless everybody is. In that conversation it sends nothing by itself for @HoursGenieStepsAside hours, whatever the guest writes next. Whoever wants to be told by text or
     in Slack as well makes an alert of it (apps/11267321.js) */
  const bringing = () => made('what a guest wants that brings a person', async () => { const U = await entities(); return new Set(U.brings ? (await mench.links(q, { entity_type: MENTION, entity_in: U.brings, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: `coalesce(l.value, '') = ''` }, 'l.intent_in')).map(l => N(l.intent_in)) : []); });
  const steppedAside = async head => { const U = await entities(), wants = [...await bringing()]; return wants.length > 0 && (await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: U.aside, intent_out: head, 'c.time': { over: new Date(now() - WAITS.aside * 1000) }, if: `EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = l.intent_in AND w.entity_type = ${NEXT} AND w.intent_out = ANY(:wants::bigint[]))`, given: { wants } }, '1', '', 1)).length > 0; };
  // about: { head, tag: the conversation, home: what the listing is called, asked }
  async function bring(site, p, { head, tag, home, asked }) {
    const all = [...new Set([...p.runners, ...await among(WRITES, [...(p.people || [])], p.id)].map(N))], away = await offs().catch(() => () => false), day = zones.dayIn((await zones.now(q)).of(p.id), now()), there = all.filter(id => !away(id, day)), to = await chatAt(tag);
    const title = Sx('SayAGuestAsksForAPerson', "{A guest} asks for a person"), body = (home ? home + ': ' : '') + hush(one(asked, 160)); let n = 0;
    for (const id of there.length ? there : all) { const on = N(await Promise.resolve(tell(id, { title, body, to, tag: 'person' + head })).catch(() => 0)); if (on || !(await Promise.resolve(mail(id, { title, body, to, site })).catch(() => 'no'))) n++; }
    log('[genie] a guest of space ' + p.id + ' asks for a person: ' + n + ' of ' + all.length + ' were told'); return n;
  }
  // which of these wants say that something in the home is wrong: those that reference @NeedsCare. Set(ids)
  const wrongAmong = async ids => { const U = await entities(), of = [...new Set(ids.map(N).filter(Boolean))]; return new Set(U.wrong && of.length ? (await mench.links(q, { entity_type: MENTION, entity_in: U.wrong, intent_in: of, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in', 'l.id')).map(l => N(l.intent_in)) : []); };

  /* ---------- what somebody has to do for it ----------
     An answer can say what has to be done so that the guest gets what they ask for (@GenieAsksForATask). Once a person says yes, with the answer or by itself, a task is made of it: about the home and the stay, in the space that looks after
     them, answering the guest's message (apps/3897375.said.js); or, where something in the home is wrong, as a report of that home. Which task it became is said by a link: the reading on that list, with the task */
  async function tasksOf(ids) { const U = await entities(), out = new Map(); if (U.task && ids.length) for (const l of await mench.links(q, { with: { p: 'intent_out' }, entity_type: LISTED, entity_out: U.task, intent_in: ids, intent_out: mench.SOME }, 'l.intent_in, l.num, p.hashtag', 'l.id')) out.set(N(l.intent_in), l.hashtag); return out; }
  // x: { id, k: the reading, message: the id of what the guest wrote, where that is an intent of its own }. { tag: the task, had }
  async function makeTask(site, me, { id, k, message = 0 }) {
    const U = await entities(), had = (await tasksOf([id])).get(id); if (had) return { tag: had, had: true }; if (!k.task || !U.task || !makes) throw new Say(Sx('SayNothingHasToBeDoneForThisAnswer', "Nothing has to be done for this answer"));
    const at = await contextOf(id), [m] = message ? await mench.intents(q, { id: message }, 'hashtag') : [], tags = (k.asks || [k]).map(a => a.want && a.want.tag.toLowerCase()).filter(Boolean), broken = at.listing && tags.length ? (await wrongAmong((await mench.intents(q, { named: tags }, 'id')).map(p => p.id))).size : 0;
    const of = { tag: m ? m.hashtag : '', words: k.asked, about: [at.listing, at.stay].filter(Boolean), kept: [] }, told = broken ? await makes(site, me, of, { title: k.task, fix: true }).catch(e => { if (!(e instanceof Say)) throw e; return null; }) : null;      // (nobody takes reports of that home: then it is a task as any other)
    const done = told || await makes(site, me, of, { title: k.task }), [t] = await mench.intents(q, { named: done.hashtag }, 'id');
    if (t) await mench.write(q, site.id, me.id, LISTED, { entity_out: U.task, intent_in: id, intent_out: N(t.id) }); log('[genie] member ' + me.id + ' had #' + done.hashtag + ' made of the answer #' + k.tag); return { tag: done.hashtag };
  }
  // ...beside an answer that went out already: where the task cannot be made, that is said, and the answer is sent all the same
  const alongWith = async (site, me, body, x) => (body.task === true && x.k.task ? { task: await makeTask(site, me, x).catch(e => { if (!(e instanceof Say)) throw e; return { why: e.message }; }) } : {});

  /* ---------- a guest's message, as a connection writes it ---------- */
  // who may say where a reading stands: who reads the conversation's connection (apps/3541686.js writersOf)
  // whose skills answer what comes in by a connection: the space it was made for, else the first of theirs that has it. A reading is counted, and goes by itself, there
  const ownOf = (spaces, c) => (c && (spaces.find(x => x.id === N(c.company) && x.conns.has(N(c.id))) || spaces.find(x => x.conns.has(N(c.id))))) || null;
  const writersOf = (me, p, source) => [...new Set([me.id, ...(source ? [N(source.creator)] : []), ...(p ? [...p.people, ...p.runners] : [])].filter(Boolean))];
  const stand = async (site, by, readingId, head, state, message) => mench.write(q, site.id, by, LISTED, { entity_out: (await entities()).aside, entity_in: STANDS.id(state), intent_in: readingId, intent_out: head, num: message });
  const OURS = () => `l.entity_in = ANY('{${STANDS.keys().map(k => STANDS.id(k)).join(',')}}'::bigint[])`;
  // where the conversations stand: Map(first intent → { reading, state, message }), the newest word of who may say
  async function standing(heads, who) {
    const U = await entities(), out = new Map();
    if (!heads.length || !U.aside) return out;
    for (const l of await mench.links(q, { entity_type: LISTED, entity_out: U.aside, intent_out: heads, if: OURS(), entity_creator: who }, 'DISTINCT ON (l.intent_out) l.intent_out, l.intent_in, l.entity_in AS stands, l.num', 'l.intent_out, l.id DESC')) {
      const state = STANDS.of('@' + N(l.stands)); if (state) out.set(N(l.intent_out), { reading: N(l.intent_in), state, message: N(l.num) });
    }
    return out;
  }
  const waitingTimers = new Map();
  // the import's word of a message from a guest (apps/3900164.pmsimport.js onInbound): { conn, site, born, head, intent, at, newest }
  function heard(e) {
    if (!e || !READS.has(e.born) || !e.head || !e.intent) return;      // (whether it is the last word is asked as it is read: a line of its service's log may stand after it)
    if (N(e.at) * 1000 < now() - (e.born === REVIEWS ? WAITS.reviews : WAITS.fresh) * 1000) return;            // brought in with older ones: history, not a message to answer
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
  }, tries ? AGAIN.wait : quiet ?? WAITS.quiet);
  // one conversation is read once at a time, by whichever came to it first: its newest message, or the look for what was missed
  const busy = new Set();
  async function consider(e) {
    const key = N(e.head); if (busy.has(key)) return 'busy';
    busy.add(key); try { return await look(e); } finally { busy.delete(key); }
  }
  async function look(e) {
    const r = await pms.reach(N(e.conn));
    if (!r || !r.conn) return 'gone';
    const me = await withHandle({ id: N(r.conn.creator) }), site = r.own || { id: N(e.site) };
    if (!me.handle || !(await ai.featureBy(me, BORN.feature))) return 'off';
    const [head] = await mench.intents(q, { id: N(e.head), body: mench.SOME }, 'hashtag');
    if (!head) return 'gone';
    const ix = await inbox.index(me).catch(() => null);
    if (ix && ix.waiting) return 'reading';                       // which properties Genie is on for is still being read after a start
    const th = await inbox.thread(site, me, head.hashtag);
    if (!th || !th.ok || !READS.has(th.kind) || th.done) return 'not listed';      // (a conversation about a property Genie is not on for is not listed at all)
    const said = spoken(th);
    if (!said.length || said[said.length - 1].way !== 'in') return 'answered';
    let from = said.length - 1; while (from > 0 && said[from - 1].way === 'in') from--;
    const asked = said.slice(from).map(m => String(m.text || '').trim()).filter(Boolean).join('\n'), last = said[said.length - 1];
    const [lastIntent] = await mench.intents(q, { named: last.tag }, 'id');
    if (!asked || !lastIntent) return 'empty';
    // a number says nothing of a booking: who writes to it is worked out as its assistant does, and where one answers there nothing is drafted
    const text = TEXTS.includes(th.kind) ? await messaging.drafting(me, head.hashtag, th.items) : null; if (text && text.none) return text.none;
    const spaces = await skills.spacesOf(me), p = text ? spaces.find(x => x.id === text.space) : ownOf(spaces, r.conn);
    if (!p) return 'no space';
    const who = writersOf(me, p, { creator: r.conn.creator }), was = (await standing([N(e.head)], who)).get(N(e.head));
    if (was && was.message === N(lastIntent.id)) return 'read before';
    const review = th.kind === REVIEWS, about = th.about || [], of = kind => about.find(a => a.kind === kind) || {}, lh = of('Listing').handle || '', sh = review ? '' : of('Reservation').handle || '';
    const also = text || review ? [] : await tellsFor(p);
    const facts = text ? text.facts : await portfolio.genieFacts(me, { listing: sh ? '' : lh, reservation: sh, tells: also }).then(f => f && !f.listing && lh ? portfolio.genieFacts(me, { listing: lh, reservation: sh, tells: also }) : f);
    if (!facts) return 'reading';                                 // the listings are still being read after a start: the next message is read
    if (!facts.listing) return 'no property';                     // Genie AI answers about a property it is on for, and this one is not known
    if (!facts.listing.live) return 'not on';
    const limits = (await mench.links(q, { with: { u: 'entity_in' }, intent_in: N(e.head), entity_type: ONLY, entity_out: mench.NONE, intent_out: mench.NONE }, 'u.handle', 'l.id')).map(x => ';@' + x.handle);
    if (!limits.length) return 'open';                            // a conversation is never read into an intent anyone could open
    const turns = said.slice(0, from).map(m => ({ way: m.way === 'in' ? 'in' : 'out', who: m.way === 'in' ? m.who : '', text: m.text, time: m.time }));
    let got; try { got = await reading(site, me, { p, facts, turns, asked, where: WHERE.say('thread', N(e.head)), limits, files: [...(await sent(said.slice(from).map(m => N(m.no)))).values()].flat(), may: text ? text.may : undefined, review: review ? { guest: LISTING_HANDLE.test(of('Guest').name) ? '' : of('Guest').name, where: th.title } : null }); }
    catch (err) { if (!(err instanceof Say)) throw err; log('[genie] a guest\'s message was not read for member ' + me.id + ': ' + String(err.message).slice(0, 160)); return 'refused'; }
    if (got.none) return got.none;
    await stand(site, me.id, got.reading.id, N(e.head), 'read', N(lastIntent.id));
    log('[genie] read a guest\'s ' + (review ? 'review' : text ? 'text' : 'message') + ' of connection ' + r.conn.id + ' as #' + got.reading.tag + ': ' + (got.reply ? (got.skill ? 'a skill' : review ? 'it was' : 'the facts') + ' answered, ' + got.confidence + ' sure' : 'nothing answers it'));
    if (got.calls) await bring(site, p, { head: N(e.head), tag: head.hashtag, home: facts.listing.t, asked }).catch(err => log('[genie] nobody was told that a guest asks for a person: ' + String(err && err.message).slice(0, 160)));
    // sent by itself, where whoever runs the space said so and it is sure enough: a message through a PMS alone, for what answers a number by itself is its own assistant
    const auto = text || review || got.calls || await steppedAside(N(e.head)) ? null : await autoOf(p);
    if (sends(got, auto)) {
      const [by] = await mench.entities(q, { handle: got.reading.by.handle }, 'id');
      // asked again now, since the answer took its time: a listing turned off meanwhile takes its guests with it
      const now$ = by ? await portfolio.genieFacts(me, { listing: facts.stay ? '' : facts.listing.h, reservation: facts.stay ? facts.stay.h : '' }) : null;
      const done = by && !(now$ && now$.listing && now$.listing.live) ? { ok: false, why: Sx('SayGenieIsNoLongerOnForThisListing', "{Genie} is no longer on for this {listing}") } : by ? await messaging.genieSend(me, head.hashtag, { text: got.reply, by: N(by.id), who: Sx('SayGenieAI0iz1', "{Genie AI} ({})", got.reading.model) }) : { ok: false, why: Sx('SayItsWriterWasNotFound0yd8', "its writer was not found") };
      if (done.ok) await stand(site, me.id, got.reading.id, N(e.head), 'auto', N(lastIntent.id));
      else log('[genie] #' + got.reading.tag + ' was not sent by itself: ' + String(done.why).slice(0, 160));
    }
    moved();
    return 'read';
  }
  // the newest message of a conversation that somebody wrote: a line of its service's log after it changes nothing (apps/3541686.js, settle)
  const saidOf = r => (r.spoke && r.spoke.no) || r.tail;
  /* A message is read as a connection writes it. One that came just before the server stopped, while its connection was down, or before reading was turned on, was read by nobody. So the
     conversations of everyone who has reading on are looked at again, by a loop of Mench's own (server.js, JobGenieCatchUp): where the last word is the guest's, no older than `back`, and Genie AI has
     not read it, it reads it now. Not before the message had time to be read as it came, which another server may be about to do. Each connection is read with the key of whoever made it, one conversation
     after another. What came of it, in words, or '' */
  const mayBeOnItsWay = () => (quiet ?? WAITS.quiet) + AGAIN.times * AGAIN.wait + 60000, TURN = 300000, answered = new Map();      // TURN: how long one look goes on. What is left then is read at the next. answered: the reviews found to have their answer, which are not opened again
  // (whose word is the last of a review is not among what the list knows of it)
  const missedAt = (r, own) => READS.has(r.kind) && own.has(r.source) && !r.done && !r.snoozed && !r.gone && !!r.spoke && (r.kind === REVIEWS ? answered.get(r.intent) !== r.tail : r.spoke.way === 'in')
    && r.spoke.at * 1000 >= now() - (r.kind === REVIEWS ? WAITS.reviews : WAITS.back) * 1000 && r.spoke.at * 1000 <= now() - mayBeOnItsWay();
  async function missed(site) {
    let got = 0; const U = await entities(), until = now() + TURN; if (!U.ready) return '';
    for (const id of await ai.featureOnFor(BORN.feature)) {
      const me = await withHandle({ id }); if (!me.handle || !(await ai.featureBy(me, BORN.feature))) continue;
      const ix = await inbox.index(me).catch(() => null); if (!ix || !ix.rows || ix.waiting) continue;      // which properties Genie is on for is still being read after a start: the next turn looks
      const own = new Set(ix.sources.filter(s => N(s.creator) === me.id).map(s => N(s.id))), late = ix.rows.filter(r => missedAt(r, own));
      const at = await standing(late.map(r => r.intent), [...new Set([me.id, ...ix.sources.map(s => N(s.creator))])]);
      for (const r of late) {
        if (now() > until) break;
        const s = at.get(r.intent); if ((s && s.message === saidOf(r)) || waitingTimers.has(r.intent)) continue;      // read already, or about to be (one that somebody else dealt with is met as it is looked at)
        const why = await consider({ conn: r.source, site: site.id, born: r.kind, head: r.intent, intent: saidOf(r), at: r.spoke.at }).catch(e => { log('[genie] a missed message of connection ' + r.source + ' was not read: ' + String(e && e.message).slice(0, 200)); return ''; });
        if (why === 'read') got++;
        if (why === 'answered' && r.kind === REVIEWS) { if (answered.size > 5000) answered.clear(); answered.set(r.intent, r.tail); }
        if (why === 'off' || why === 'refused') break;             // turned off meanwhile, or the member's key answers no more: nothing else is asked of it now
      }
    }
    return got === 1 ? Sx('Say1MessageThatNobodyHadReadWasRead3chr', "1 {message} that nobody had read was read") : got ? Sx('SayMessagesThatNobodyHadReadWereRead101i', "{} {messages} that nobody had read were read", got) : '';
  }
  // What waits for a person in a space: the questions guests asked on the page of their stay (apps/7966811.js), and the answers to conversations
  const waitingFor = async (me, p) => [...(pages ? await pages.waiting(me, p).catch(e => { log('[genie] what was asked on the pages of space ' + p.id + ' was not read: ' + String(e && e.message).slice(0, 160)); return []; }) : []), ...(await waitingIn(me, p))];
  // ...the readings that stand as read, whose message is still the newest of its conversation
  async function waitingIn(me, p) {
    const ix = await inbox.index(me).catch(() => null);
    if (!ix || !ix.rows) return [];
    const mine = new Set(ix.sources.filter(s => p.conns.has(N(s.id))).map(s => N(s.id))), open = ix.rows.filter(r => READS.has(r.kind) && !r.done && !r.snoozed && mine.has(r.source));
    if (!open.length) return [];
    const who = writersOf(me, p, null).concat(ix.sources.map(s => N(s.creator)));
    const at = await standing(open.map(r => r.intent), [...new Set(who)]), live = open.filter(r => { const s = at.get(r.intent); return s && s.state === 'read' && s.message === saidOf(r); }).slice(0, 60);
    if (!live.length) return [];
    const kept = await readingsOf(live.map(r => at.get(r.intent).reading)), heads = new Map((await mench.intents(q, { id: live.map(r => r.intent) }, 'id, hashtag, body')).map(x => [N(x.id), x]));
    return live.map(r => { const k = kept.get(at.get(r.intent).reading), h = heads.get(r.intent), l = r.listing ? (ix.listings || new Map()).get(r.listing) : null;
      return k && h ? { reading: k.tag, thread: h.hashtag, title: one(String(h.body || '').split('\n')[0], 120), listing: l ? l.name : '', time: r.last ? new Date(r.last * 1000).toISOString() : null, asked: k.asked, intent: k.intent, want: k.want, asks: k.asks, skill: k.skill, known: k.known, confidence: k.confidence, reply: k.reply, note: k.note, person: k.person, task: k.task || undefined, calls: k.calls, law: k.law, facts: k.facts, rule: k.rule, by: k.by, text: TEXTS.includes(r.kind) || undefined, review: r.kind === REVIEWS || undefined } : null; }).filter(Boolean);
  }
  // a reading the member may act on: the reading, its conversation and where it stands. `any`: one that a newer one took the place of, too
  async function mine(me, tag, any = false) {
    const [intent] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '').slice(0, 60), body: mench.SOME }, 'id');
    const k = intent ? (await readingsOf([N(intent.id)])).get(N(intent.id)) : null, m = k && WHERE.of(k.where) === 'thread' ? /^@\S+ (\d+)$/.exec(k.where) : null;
    if (!m) throw new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of {Genie AI}'s that waits for you"));
    const [head] = await mench.intents(q, { id: N(m[1]) }, 'hashtag');
    const f = head ? await inbox.found(me, head.hashtag) : null;
    if (!f) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here"));
    const spaces = await skills.spacesOf(me), p = ownOf(spaces, f.source);
    const st = (await standing([N(m[1])], writersOf(me, p, f.source))).get(N(m[1]));
    if (!st || (st.reading !== N(intent.id) && !any)) throw new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of {Genie AI}'s that waits for you"));
    return { k, head: N(m[1]), tag: head.hashtag, st, f, id: N(intent.id) };
  }
  // POST { do: 'send', reading, text }: a person sends Genie AI's answer, as it is or changed, as their own; { do: 'dismiss', reading }
  async function act(site, me, body = {}) {
    person(me);
    const what = String(body.do || '');
    if (what === 'ask') return ask(site, me, body);
    if (what === 'auto') return setAuto(site, me, body);
    if (what === 'tell') return setTell(site, me, body);
    if (what === 'answers') return wants.put(site, me, body);
    if (what === 'fact') return wants.fact(site, me, body);
    if (what === 'leave') return wants.leave(site, me, body);
    if (what === 'learned' || what === 'alone') return learned().answer(site, me, body).then(r => { moved(); return r; });
    if (what === 'good' || what === 'bad') return judge(site, me, body, what);
    if (what === 'task') { const x = await mine(me, body.reading, true); if (!through(me, WRITES, x.f.source, await inSpaces.of(me))) throw new (pub.Refuse || Say)(noKey()); return { ok: true, task: await makeTask(site, me, { id: x.id, k: x.k, message: x.st.message }) }; }
    if (what !== 'send' && what !== 'dismiss') throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    if (pages) { const [i] = await mench.intents(q, { named: String(body.reading || '').replace(/^#/, '').slice(0, 60), body: mench.SOME }, 'id'), k = i ? (await readingsOf([N(i.id)])).get(N(i.id)) : null, done = k && await pages.act(site, me, what, k, N(i.id), body.text); if (done) return what === 'send' ? { ...done, ...(await alongWith(site, me, body, { id: N(i.id), k })) } : done; }      // asked on the page of a stay
    const x = await mine(me, body.reading); if (!through(me, WRITES, x.f.source, await inSpaces.of(me))) throw new (pub.Refuse || Say)(noKey());
    if (x.st.state !== 'read') throw new Say(x.st.state === 'dismissed' ? Sx('SayThatAnswerWasSetAsideAlready', "That answer was set aside already") : Sx('SayThatAnswerWasSentAlready', "That answer was sent already"));
    if (what === 'dismiss') { await stand(site, me.id, x.id, x.head, 'dismissed', x.st.message); moved(); return { ok: true, state: 'dismissed' }; }
    if (x.f.row.kind === REVIEWS) throw new Say(Sx('SayAReviewIsAnsweredWhereItStandsCopyTheAnswerA3z8z', "{A review} is answered where it stands: copy the answer and publish it there"));
    if (saidOf(x.f.row) !== x.st.message) throw new Say(Sx('SayTheConversationHasMovedOnSinceGenieAIReadItO0rne', "The {conversation} has moved on since {Genie AI} read it. Open it to answer"));
    const text = String(body.text || x.k.reply || '').trim();
    if (!x.k.reply && !String(body.text || '').trim()) throw new Say(Sx('SayGenieAIHasNoAnswerToThisWriteItYourself6cik', "{Genie AI} has no answer to this: write it yourself"));
    if (!text) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
    const done = await messaging.send(site, me, { thread: x.tag, text });
    const as = text === x.k.reply ? 'sent' : 'edited';
    await stand(site, me.id, x.id, x.head, as, x.st.message);
    moved();
    log('[genie] member ' + me.id + ' sent the answer of #' + x.k.tag + (as === 'sent' ? ' as Genie AI wrote it' : ', changed'));
    return { ok: true, state: 'sent', via: done.via, ...(await alongWith(site, me, body, { id: x.id, k: x.k, message: x.st.message })) };
  }
  // { do: 'good' | 'bad', reading }: somebody who reads the conversation says whether what Genie AI wrote was right, whoever sent it and even where nobody did. The newest word stands, and before what an AI model made of it (apps/7704294.holds.js)
  async function judge(site, me, body, what) {
    const U = await entities(), x = await mine(me, body.reading, true); if (!U.good || !U.bad) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "{Genie AI} is not ready on this {site} yet"));
    if (!x.k.reply) throw new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of {Genie AI}'s that waits for you"));
    await together(pool, async run => { const had = await mench.links(run, { entity_type: LISTED, entity_out: [U.good, U.bad], intent_in: x.id, intent_out: mench.NONE }, 'l.id, l.entity_creator AS creator', 'l.id'), models = new Set((had.length ? await ai.modelsAmong([...new Set(had.map(r => N(r.creator)))]) : []).map(m => N(m.id)));
      await mench.takeBack(run, site.id, me.id, had.filter(r => !models.has(N(r.creator))).map(r => N(r.id))); await mench.write(run, site.id, me.id, LISTED, { entity_out: U[what], intent_in: x.id }); });
    moved(); return { ok: true, said: what };
  }
  /* What Genie AI read of guests' messages in the spaces of a member, for the apps that look back on it (Home File, Genie Scorecard): a line for each reading, the newest first, of the conversations about a listing Genie is on for:
     { id, tag, time, head: its conversation, message, home: the listing it is about, and `listing` its name, states: how it stood, the newest first, each { state, at, by }, asked, intent, want, skill, confidence, reply, by, `space`, said: what
     somebody said of it, 'good', 'bad' or '', held: what an AI model said of it by what the team answered, 'good', 'bad', 'none' where that cannot be told, or '' (apps/7704294.holds.js), and why, and cost: what it took in US dollars, or null where the price of its
     model is not known }. Only what was said by who may say it counts (writersOf). null while the conversations are still being read */
  async function lookBack(me, { days = 90, most = 3000 } = {}) {
    const U = await entities(), ix = me ? await inbox.index(me).catch(() => null) : null; if (!ix || !ix.rows || ix.waiting) return ix && ix.waiting ? null : []; if (!U.ready || !U.aside) return [];
    const spaces = await skills.spacesOf(me), at = new Map(ix.rows.filter(r => r.kind === 'Conversations').map(r => [N(r.intent), r])), who = [...new Set([...spaces.flatMap(p => writersOf(me, p, null)), ...ix.sources.map(s => N(s.creator)), me.id])], out = new Map();
    for (const l of await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, entity_out: U.aside, if: OURS(), 'c.time': { over: new Date(now() - days * 864e5) }, entity_creator: who, intent_in: mench.SOME }, 'l.intent_in, l.intent_out, l.entity_in AS stands, l.num, l.entity_creator AS creator, c.time', 'l.id DESC', most)) {
      const row = at.get(N(l.intent_out)), state = STANDS.of('@' + N(l.stands)), id = N(l.intent_in); if (!row || !state) continue;
      const p = ownOf(spaces, ix.sources.find(s => N(s.id) === N(row.source))); if (!p) continue;
      (out.get(id) || out.set(id, { id, head: N(l.intent_out), message: N(l.num), home: N(row.listing) || 0, listing: ((ix.listings || new Map()).get(row.listing) || {}).name || '', space: p.id, states: [] }).get(id)).states.push({ state, at: l.time, by: N(l.creator) });
    }
    const ids = [...out.keys()], kept = await readingsOf(ids), said = new Map(), held = new Map(), cost = new Map(); if (!ids.length) return [];
    if (U.good && U.bad) { const rows = await mench.links(q, { entity_type: LISTED, entity_out: [U.good, U.bad, U.unheld].filter(Boolean), intent_in: ids, intent_out: mench.NONE }, 'l.intent_in, l.entity_out, l.entity_creator AS creator, l.value', 'l.id'), by = new Set(who.map(N)), others = [...new Set(rows.map(l => N(l.creator)).filter(id => !by.has(id)))], models = new Set((others.length ? await ai.modelsAmong(others) : []).map(m => N(m.id)));
      for (const l of rows) { const is = N(l.entity_out) === U.good ? 'good' : N(l.entity_out) === U.bad ? 'bad' : 'none'; if (by.has(N(l.creator))) { if (is !== 'none') said.set(N(l.intent_in), is); } else if (models.has(N(l.creator))) held.set(N(l.intent_in), { is, why: one(l.value, 200) }); } }
    // (what one took is both questions: the reading, and what it replies to, where that says what it took)
    if (U.cost) { const of = new Map((await mench.links(q, { entity_type: REPLY, intent_in: ids, intent_out: mench.SOME, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, l.intent_out')).map(l => [N(l.intent_out), N(l.intent_in)]));
      for (const l of await mench.links(q, { entity_in: U.cost, intent_in: [...ids, ...of.keys()], entity_out: mench.NONE, intent_out: mench.NONE, value: { match: '^[0-9]+([.][0-9]+)?$' } }, 'l.intent_in, l.value')) { const id = of.get(N(l.intent_in)) || N(l.intent_in); cost.set(id, (cost.get(id) || 0) + N(l.value)); } }
    return [...out.values()].filter(x => kept.has(x.id)).map(x => ({ ...kept.get(x.id), ...x, said: said.get(x.id) || '', held: (held.get(x.id) || {}).is || '', why: (held.get(x.id) || {}).why || '', cost: cost.get(x.id) ?? null })).sort((a, b) => b.id - a.id);
  }
  // the number beside it in a menu: Genie AI's answers that wait for the member, in every space of theirs
  async function count(me) {
    if (!me) return 0;
    const seen = new Set();
    let own = 0; for (const p of await skills.spacesOf(me)) { for (const w of await waitingFor(me, p)) seen.add(w.reading); const l = await learned().waiting(me, p); own += l.skills.length + l.outs.length; }
    return seen.size + own;
  }
  // what Genie AI made of a conversation, for Messages: its newest reading and where it stands, or null
  async function ofThread(me, tag) {
    const f = me ? await inbox.found(me, String(tag || '').replace(/^#/, '')).catch(() => null) : null;
    if (!f || !READS.has(f.row.kind)) return null;
    // most conversations were never read by Genie AI: that is asked first, and nothing else is read for them
    const U = await entities();
    if (!U.aside || !(await mench.links(q, { entity_type: LISTED, entity_out: U.aside, intent_out: f.row.intent, if: OURS() }, '1', '', 1)).length) return null;
    const spaces = await skills.spacesOf(me), p = ownOf(spaces, f.source);
    const st = (await standing([f.row.intent], writersOf(me, p, f.source))).get(f.row.intent);
    if (!st) return null;
    const k = (await readingsOf([st.reading])).get(st.reading), made = k && k.task ? (await tasksOf([st.reading])).get(st.reading) : undefined;
    return k ? { made, reading: k.tag, state: st.state === 'edited' ? 'sent' : st.state, current: st.message === saidOf(f.row), review: f.row.kind === REVIEWS || undefined, intent: k.intent, want: k.want, asks: k.asks, skill: k.skill, known: k.known, confidence: k.confidence, reply: k.reply, note: k.note, person: k.person, task: k.task || undefined, law: k.law, facts: k.facts, rule: k.rule } : null;
  }

  // what it learned, and the topics that ask to go out alone (apps/7704294.learns.js)
  const learned = () => learns || (learns = Learns({ q, pool, pub, born, skills, wants, inbox, ai, tell, page: to, log, now, genie: { lookBack, autoOf, setAuto, person, entities, withHandle, feature: BORN.feature } }));
  const readBy = me => ai.featureBy(me, BORN.feature, true);      // whose AI model reads for a member, and whether they turned that on
  return { page, stays, known, tells, learn: site => learned().run(site), behind: (site, me, x) => learned().behind(site, me, x), act, ask, guest, setAuto, setTell, tellsFor, autoOf, readBy, count, heard, consider, missed, ofThread, lookBack, STANDS, waitingFor, withPages, withAdds, standing, stand, reading, readingsOf, entities, wants, place, factsFor, skillsFor };
};
require('../numbers').live(module.exports, { BORN, STANDS, WHERE, TELLS, OF, MOST, SURE, get FRESH() { return WAITS.fresh; }, READS, catalogue, factsText, askFor, askForReview, readAnswer, settled, stoodOn, replyOf, sends });
