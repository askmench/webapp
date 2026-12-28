// App 7704294 on mench.com: Genie AI (@GenieAI).
/* Genie AI: "We need another app called Genie AI, and that Genie AI basically would be a portal, similar to how you see an
   entity interface for ChatGPT or Claude ... Genie AI would be giving information on the properties and the reservations to the
   guest and assisting them with their reservation as a hospitality assistant ... Every time an inbound message comes, we want
   to scan that to see what the intent is and if we can match it to one of the skills ... If it does, then we map that,
   suggest that, and go through the responding process if we have high confidence. If we don't, then we leave it as pending
   for a human to review."

   One reading does all of it. A guest's message is read once by the AI app its member chose for the AI feature
   @GenieGuestReplies (apps/3895805.js), with that member's own key: Mench pays for no AI. What it is told is the context of the
   message by the one rule (context.js): the property and the stay, as far as a guest may read them. That is what a listing says to anyone, a
   booked guest's own booking, and what lets someone in only near the stay (portfolio.js genieFacts), and what whoever runs the space wrote
   about them for everyone. Then the conversation, as any is told (conversation.js), what guests want, as a numbered tree (apps/7704294.wants.js), and
   the space's skills in force for that property (apps/7704290.js), numbered, each with all it leads to and every fact in its place: of those that
   answer one want, the nearest alone. Never another guest's conversation. It answers with the guest's intent, which want of the tree that is, the one
   skill that answers it or none, the reply written from that skill and the facts alone, and how sure it is. Where no skill answers, the reply is written from the
   facts alone where they answer, and only the rest is a person's. Nothing here has a table of its own:

       the reading      an intent by the version that read, kept as every use of an AI is (ai.js aside), with what it took.
                        Its words are the reply. It leads to what the guest wants, where the tree has it, and references
                        @GenieAsked with the message read, @GenieIntent with the intent in a sentence, @GenieSkillUsed with the skill's hashtag or, where the facts
                        alone answered, @GenieAnsweredFromFacts, @GenieConfidence with the number, @GenieWaitsForAPerson with what is left for one, the property
                        and the stay, and @GenieAI with where it belongs (WHERE): a chat and its key, or a guest's conversation and its intent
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
                        written by a member who reads it, for how it stands (STANDS: it waits for a person, a person sent it, as
                        it was or changed, Genie AI sent it, or it was set aside), its number the message. The newest stands. Only links
                        written by who reads the conversation count: nobody else's intent is taken for a reading
       was it good      sent as it was written, it was. One the team wrote past, with words of their own, says nothing until somebody
                        says so beside what they wrote (@GenieDraftWasGood, @GenieDraftWasNotGood). record counts them: once enough
                        were good, whoever runs the space is asked, once, whether it may send by itself
       sent by itself   only where whoever runs the space switched that on (@GenieAutoReply says it of the space, its
                        value how sure Genie AI must be), where a skill or the facts answered, nothing is
                        left for a person, and it is at least that sure. It goes out as a person's answer does, through
                        the PMS (apps/3541686.messaging.js genieSend), and is written by the version that wrote it. With
                        no such link nothing is sent by itself: every reading waits for a person
       done             never set here. Only a person says a conversation is done (apps/3541686.js) */
'use strict';
const mench = require('../ledger');
const { may } = require('../rights');
const often = require('../often'), together = require('../together'), Spaces = require('../spaces');
const ledgerOrder = require('../ledgerorder');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const skill = require('../skills').reads({
  AnswerAGuestFromOneSkill: { needs: 'facts, asked, skills', may: 'space, a placeholder', lists: { turns: 'gap?, guest?, who?, time?, words', 'wants?': 'number, name, says?, skill?' }, holds: ['"intent"', '"skill"', '"confidence"', '"reply"', '"person"'], both: true },
  AnswerAGuestReview: { needs: 'listing, facts, asked, skills', may: 'space, guest, where', holds: ['"intent"', '"skill"', '"confidence"', '"reply"', '"person"'], both: true },
  TellGenieAboutAStay: { needs: 'property, facts of the property, stay, facts of the stay, no booking, far off', may: 'over, today', lists: { 'wrote?': 'when?, words' } },
  ShowGenieASkill: { needs: 'name, when, how', may: 'for this property' }
});                                                            // what a model is told, as the ledger has it
const crypto = require('crypto');
const lang = require('../lang');                               // which language a text is in, told with no service asked
const { inert, REF_LINE, appliesTo } = require('./7704290'), { spoken } = require('./3541686');
const { rank, near } = require('../context'), { fit } = require('../conversation'), { keysOf } = require('../naming');      // the one rule of what a model is told
const { INCLUDE, LISTED_INTENT: LISTED, NEXT } = require('../ids');      // what is said of a space, an intent on a list, and what a reading leads to
const Wants = require('./7704294.wants');                      // what guests want, which skill answers each, and the facts

const N = Number;
const BORN = { app: 'GenieAI', asked: 'GenieAsked', intent: 'GenieIntent', skill: 'GenieSkillUsed', sure: 'GenieConfidence', auto: 'GenieAutoReply', aside: 'ConversationAside', feature: 'GenieGuestReplies', tells: 'GenieTells', known: 'GenieAnsweredFromFacts', person: 'GenieWaitsForAPerson',
  good: 'GenieDraftWasGood', bad: 'GenieDraftWasNotGood', asks: 'GenieAsksToSend' }, LATER = ['tells', 'known', 'person', 'good', 'bad', 'asks'];      // (what came later: the app works on a ledger that does not hold these yet)
const { MENTION, INCLUDES_ANY: ONLY } = require('../ids');
// what a link of Genie AI's says, each an entity (named.js): how a reading stands, where one belongs, and who is told a custom field and of what it is one
const named = require('../named'), STANDS = named({ read: 'GenieWaitsForAPerson', sent: 'GenieAnswerSent', edited: 'GenieAnswerChanged', auto: 'GenieAnsweredItself', dismissed: 'GenieAnswerSetAside' }), WHERE = named({ chat: 'GenieChatTurn', thread: 'GenieGuestConversation', page: 'GenieGuestPage' });
const MOST = require('../numbers')({ skills: 'SkillsGenieWeighs', skill: 'CharactersOfASkillForGenie', short: 'CharactersOfASkillInShort', catalogue: 'CharactersOfAllSkills',
  all: 'CharactersOfAQuestionToGenie', talk: 'CharactersOfAConversationForGenie', turn: 'CharactersOfEachMessageGenieReads',
  ask: 'CharactersOfAGuestQuestion', facts: 'CharactersOfFactsForGenie', wrote: 'CharactersWrittenOfAStayForGenie', reply: 'CharactersInAnAnswerOfGenie',
  chats: 'ConversationsGenieShows' });      // in characters, but for skills and chats. (all: what one question holds, under what ai.js aside() sends of it; talk: a conversation, turn: one message of it)
const SURE = require('../numbers')({ usual: 'PercentSureToAnswerByItself', least: 'PercentSureAtTheLeast' });
const WAITS = require('../numbers')({ fresh: ['MinutesAGuestMessageIsNew', 60], quiet: ['QuietSecondsBeforeGenieReads', 1000], back: ['HoursGenieLooksBack', 3600], reviews: ['DaysAReviewIsRead', 86400] });      // fresh, back, reviews: seconds. A message older than `fresh` as it is written came with an import, and is history; what was missed is looked for as far as `back`. A review reaches a PMS hours or days after it was written: it is read as long as it is no older than `reviews`
const GOOD = require('../numbers')({ enough: 'GoodDraftsBeforeGenieAsks', days: 'DaysGenieDraftsCount' });      // when whoever runs a space is asked whether it may send by itself, and which drafts count
const TEXTS = ['PMSTexts', 'PMSWhatsApp'], REVIEWS = 'GuestReviews', READS = new Set(['Conversations', ...TEXTS, REVIEWS]);      // the kinds of conversation it reads
const { genie: told } = require('../portfolio'), TIERS = told.TIERS;      // who a field is told to (portfolio.js genieMay says what each covers)
const TELLS = named(told.AT), OF = named({ Listings: 'Listings', Reservations: 'Reservations' });
const AGAIN = require('../numbers')({ times: 'TimesGenieLooksAgain', wait: ['SecondsBeforeGenieLooksAgain', 1000] });                      // a message that came while the listings were still being read is looked at again

/* ---------- the rules: pure, no ledger ---------- */
const one = (v, most) => String(v ?? '').replace(/[​⁠]/g, '').replace(/\s+/g, ' ').trim().slice(0, most);
// The skills as they are told, numbered: those written for this property first, then the rest. Each is told whole while there
// is room (`room`, in characters), and by its name and its start after that: first the ones written for this property, then
// the ones that share words with what the guest wrote (`about`), as intents are chosen everywhere (context.js, rank), then as they come.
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
// Where there is not room for all of it, the stay comes first, then what shares words with what the guest wrote (`asked`), then as it comes
const factLines = list => (list || []).map(([k, v]) => k + ': ' + v).join('\n');
function factsText(facts, { asked = '', wrote = [] } = {}) {
  const l = facts && facts.listing, s = facts && facts.stay, want = keysOf(asked), of = (list, first) => ((list || []).map(f => ({ f, at: near(want, f[0], f[1]) + first })));
  const keep = new Set(); let left = MOST.facts; for (const { f } of [...of(s && s.facts, 1e6), ...of(l && l.facts, 0)].map((x, i) => ({ ...x, i })).sort((a, b) => b.at - a.at || a.i - b.i)) { const size = String(f[0]).length + String(f[1]).length + 3; if (size <= left) { keep.add(f); left -= size; } }
  const kept = list => list && factLines(list.filter(f => keep.has(f)));
  return skill('TellGenieAboutAStay', { property: l && l.t, 'facts of the property': l && kept(l.facts), stay: !!s, 'facts of the stay': s && kept(s.facts), 'no booking': s && !s.booked,
    'far off': s && s.booked && s.phase === 'before', over: s && s.booked && s.phase === 'after', today: facts && facts.today, wrote });
}
// The conversation as any is told: its first message and the last ones whole as far as there is room, those between in short, and past that how many are left out
const talk = turns => fit(turns.map(m => ({ ...m, words: String(m.text || '').trim().slice(0, MOST.turn), ideas: [] })), { all: MOST.talk, short: MOST.short }).intents;
// What the AI is told it is and the rules it answers by, and what it is shown: { system, text }. `space`: its name; `facts`, what was written about
// them for everyone, the conversation, the message to answer, the skills. turns: [{ way: 'in' | 'out', who, text, time }]; `wants`: what guests want,
// [{ number: its place in the tree, name, says, skill: the number of the skill that answers it }]
const askFor = ({ space = '', facts, wrote = [], turns = [], asked, skills, wants = [] }) => skill.both('AnswerAGuestFromOneSkill', { space, 'a placeholder': '{{guest_first}}', facts: factsText(facts, { asked, wrote }), asked: String(asked || '').trim().slice(0, MOST.ask), skills, wants,
  turns: talk(turns).map(m => ({ gap: m.gap || '', guest: m.way === 'in', who: m.way === 'in' && m.who ? one(m.who, 60) : '', time: m.time ? String(m.time).slice(0, 16).replace('T', ' ') : '', words: m.words })) });
// The same for a guest's review, which is answered in public: what the listing says of itself to anyone, the review with its score, who wrote it, and where. Nothing of the stay
const askForReview = ({ space = '', facts, asked, skills, guest = '', where = '' }) => skill.both('AnswerAGuestReview', { space, listing: facts.listing.t, facts: factLines(facts.listing.facts).slice(0, MOST.facts), asked, skills, guest: one(guest, 60), where: one(where, 80) });
const HIDDEN = /\[\s*(?:key|card|email|phone|masked)\s*\d{1,4}\s*\]/i;      // a stand-in of guard.js still in a text
// What the AI answered, read: { intent, want (its place in the tree, or ''), skill (the one it named, or null: a reply with none is from the facts alone), confidence, reply, person }, or null where it cannot be read
function readAnswer(raw, byNumber) {
  const words = String(raw || '').replace(/\r/g, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = words.indexOf('{'), b = words.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  let j = null; try { j = JSON.parse(words.slice(a, b + 1)); } catch (e) { return null; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  const intent = one(j.intent, 200), skill = byNumber.get(Math.round(N(j.skill))) || null;
  let reply = String(j.reply ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, MOST.reply);
  if (/\{\{[^}]*\}\}/.test(reply)) reply = '';                 // a placeholder left in is no answer to send
  let confidence = Math.max(0, Math.min(100, Math.round(N(j.confidence)) || 0));
  if (!reply) confidence = skill ? Math.min(confidence, 40) : 0;      // nothing to say: never sure
  if (!intent && !reply) return null;
  let person = one(j.person, 240);
  // A stand-in a guardrail of the member's left in (guard.js: "[key 1]" where a password stood, which is never put back): the
  // answer lacks what it stands for, so it is a person's to finish and never goes by itself
  if (HIDDEN.test(reply)) { confidence = Math.min(confidence, SURE.least - 1); person = person || Sx('SayAValueYourGuardrailsHideFromTheModelIsMissin7zyd', "A value your guardrails hide from the {model} is missing from the answer: put it in before you send it"); }
  return { intent, want: /^\d+(\.\d+)*$/.test(one(j.want, 20)) ? one(j.want, 20) : '', skill, confidence, reply, person };
}
/* What the answer comes to by the rules, which a model does not settle. `tree`: what guests want; `answers`: which skill answers each, there (Wants.answering). The want is the one the
   model named, else the one its skill was written for. An answer from a skill that answers something else, from one a fact is missing for, or from the facts alone where a skill is
   for it, is a person's to check */
function settled(found, tree, answers) {
  const w = tree.find(x => x.n === found.want) || null, s = found.skill, of = s && (s.wants || []).length ? s.wants : null, right = w && answers.get(w.id), least = SURE.least - 1;
  const out = { ...found, want: w || (of && tree.find(x => x.id === of[0])) || null }, doubt = why => { out.confidence = Math.min(out.confidence, least); out.person = out.person || why; };
  if (s && w && (right ? right.skill.id !== s.id : !!of)) doubt(Sx('SayThisWasAnsweredFromASkillThatIsForSomethingE3wj8', "This was answered from {a skill} that is for something else: check it"));
  if (!s && right && found.reply) doubt(Sx('SayASkillSaysHowThisIsAnsweredAndTheAnswerDoesN8xmr', "{A skill} says how this is answered, and the answer does not go by it: {}", one(right.skill.name, 120)));
  if (s && (s.missing || []).length) doubt(Sx('SayIsNotKnownForThisListing2n8a', "{} is not known for this {listing}", s.missing.join(', ')));
  return out;
}
// what a reading says where it has nothing to send
const noReply = r => r.person ? r.person : r.skill ? Sx('SayTheSkillFitsAndNothingSureEnoughCanBeSaidFro9f06', "The {skill} {} fits, and nothing sure enough can be said from it.", one(r.skill.name, 120)) : Sx('SayNoSkillOfTheSpaceAnswersThis0abw', "No {skill} of the {space} answers this.");
// the words of a reading's intent: what follows its title, without the lines that only reference
const replyOf = body => String(body || '').replace(/\r/g, '').split('\n').slice(1).filter(l => !REF_LINE.test(l)).join('\n').replace(/[​⁠]/g, '').replace(/\n{3,}/g, '\n\n').trim();
// may Genie AI send this reading by itself? `auto`: { on, sure } of its space
const sends = (r, auto) => !!auto && auto.on && !!r.reply && !r.person && r.confidence >= Math.max(SURE.least, N(auto.sure) || SURE.usual);

const HOUR = require('../numbers')({ readings: 'GenieReadingsAnHour' });
/* ---------- the ledger ---------- */
module.exports = ({ q, pool, pub, pms, portfolio, skills, inbox, messaging, ai, context, born, byWhom, limits: LIMITS = [], wants = null, errands = null, log = () => {}, moved = () => {}, now = () => Date.now(), later = (fn, ms) => { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; }, cancel = t => clearTimeout(t), quiet = null }) => {
  const Say = pub.Say;
  wants = wants || Wants({ q, pub, born, skills, limits: LIMITS, byWhom, log, tells: () => portfolio.genieTells() });
  const read = often(Infinity, { now });                        // readings an hour for one member: a flood of messages does not run a key dry
  // the entities this app writes by, found by the handles they were born with, with the handle each has today
  const entities = () => made('the entities of Genie AI', async () => {
    const at = await born.idsOf(q, Object.values(BORN)), out = { ready: false };
    for (const [k, h] of Object.entries(BORN)) out[k] = N(at[h.toLowerCase()]) || 0;
    const rows = await mench.entities(q, { id: Object.keys(BORN).map(k => out[k]).filter(Boolean) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`);
    out.handle = k => (rows.find(r => N(r.id) === out[k]) || {}).handle || '';
    out.ready = Object.keys(BORN).every(k => out[k] || LATER.includes(k));
    return out;
  });
  const withHandle = async me => { const [u] = await mench.entities(q, { id: me.id }, `handle, coalesce(nullif(name, ''), handle) AS name`); return { ...me, handle: u ? u.handle : '', name: u ? u.name : '' }; };
  const person = me => { if (!me) throw new Say(Sx('SaySignInFirst', "Sign in first")); if (me.viaKey || me.viaLoop) throw new Say(Sx('SayOnlyAPersonSignedInOnTheSiteDoesThat', "Only a person signed in on the {site} does that")); };

  /* What whoever runs the space wrote of this stay, of this property and of the multi-unit it is a unit of, where everyone may read it: a guest is told no
     more of them than that. What shares words with what they ask comes first: [{ when, words }]. (Not what they wrote of the space: that is for owners,
     or for whoever visits its site. What it has to say to guests are its skills) */
  async function wroteOf(me, p, facts, asked = '') {
    const of = [facts && facts.stay && facts.stay.id, facts && facts.listing && facts.listing.id, facts && facts.listing && facts.listing.pid].map(N).filter(Boolean), told = new Set(), out = []; let left = MOST.wrote;
    for (const u of await context.readEntities([...new Set(of)])) { if (left < 200) break;
      const got = await context.intentsOf(u, { me, them: { open: true }, by: p.runners, asked, room: left, told });
      for (const id of got.ids) told.add(id); for (const x of got.tops) left -= x.chars; out.push(...got.list.map(x => ({ when: x.when, words: x.words }))); }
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
  async function inForce(me, p, facts, may = null) {
    const listingId = facts && facts.listing ? facts.listing.id : 0, tree = await wants.tree(p), mine = await wants.linked(p, (await skills.forSpace(p, p.listings || [])).filter(s => listingId ? appliesTo(s.scope, listingId) : s.scope.every), tree);
    const answers = Wants.answering(tree, mine, listingId ? { id: listingId, pid: facts.listing.pid } : null);
    const all = await wants.inWords(p, await whole(me, p, Wants.told(mine, answers)), facts);
    return { listingId, tree, answers, all: may ? all.filter(s => may([s.name, s.when, s.how].join('\n'))) : all };
  }
  /* For the assistant of a phone or WhatsApp number (apps/3541686.assistant.js), which answers as one space: the space as Genie AI has it, or null where no home of its is one Genie is on for; and what is
     told there of a home and a stay (`facts`, as portfolio.genieFacts gives them) with the skills in force, the nearest to what was asked first. `may`: whether whoever writes may be told a skill that says this */
  const place = async (me, space) => (await skills.spacesOf(me)).find(x => x.id === N(space)) || null;
  const factsFor = async (me, p, facts, asked = '') => factsText(facts, { asked, wrote: await wroteOf(me, p, facts, asked) });
  async function skillsFor(me, p, facts, asked, { room, may = () => true }) {
    const { listingId, all } = await inForce(me, p, facts), told = all.filter(s => may([s.name, s.when, s.how].join('\n')));
    return { text: catalogue(told, listingId, { room, about: asked }).text, kept: all.length - told.length };
  }

  /* One reading. `me`: the member whose AI app is asked ({ id, handle }); `p`: the space (apps/7704290.js spacesOf);
     `facts`: portfolio.genieFacts; `turns`: the conversation before the message; `asked`: the message; `where`: a chat's key
     or a conversation's intent, as WHERE says it; `limits`: the lines that keep the reading to its readers; `may`: whether whoever writes may be told a skill that says this; `review`: { guest, where } where it is a review. { reading: { tag, id, by }, intent, want: { tag, name } | null, skill,
     confidence, reply, known: it is from the facts alone, person } or { none: why } where nobody reads for this member. */
  async function reading(site, me, { p, facts, turns, asked, where, limits, own = false, may = null, review = null }) {
    const U = await entities();
    if (!U.ready) return { none: 'ready' };
    const force = await inForce(me, p, facts, may), { listingId, all } = force, { tree, answers } = review ? { tree: [], answers: new Map() } : force;      // (a review wants nothing of the tree)
    const wanted = byNumber => { const at = new Map([...byNumber].map(([n, s]) => [N(s.id), n])); return tree.map(w => ({ number: w.n, name: one(w.name, 120), says: one(w.says, 240), skill: answers.has(w.id) ? at.get(N(answers.get(w.id).skill.id)) || '' : '' })); };
    const words = String(asked || '').trim().slice(0, MOST.ask), about = [words, ...(turns || []).filter(t => t.way === 'in').slice(-3).map(t => t.text)].join(' ');
    const wrote = review ? [] : await wroteOf(me, p, facts, about), asks = (text, by) => review ? askForReview({ space: p.name, facts, asked: words, skills: text, ...review }) : askFor({ space: p.name, facts, wrote, turns, asked: words, skills: text, wants: wanted(by) });
    const lead = asks('', new Map()).text.length + tree.length * 13;      // (13: the number of its skill, beside each)
    // every skill is told whole while the question holds them; past that, the ones nearest what the guest wrote are
    const cat = catalogue(all, listingId, { room: Math.max(4000, Math.min(MOST.catalogue, MOST.all - lead)), about });
    let found = null;
    const usable = () => !!(found && found.reply && (found.skill || U.known));      // what has nothing to send is told in words, and never kept as an answer
    const made = await ai.feature(site, me, BORN.feature, { own, may: () => read(me.id, HOUR.readings), ...asks(cat.text, cat.byNumber),
      limits, language: (words.length >= 12 && lang.detect(words)) || 'en',
      reshape: raw => { found = readAnswer(raw, cat.byNumber); if (found) found = settled(found, tree, answers);
        // a skill it could read only the start of: its answer is for a person to check, never sure enough to go by itself
        if (found && found.skill && cat.short.has(found.skill)) { found.confidence = Math.min(found.confidence, SURE.least - 1); found.person = found.person || Sx('SayTheSkillWasReadByItsStartOnlyCheckTheAnswerA6ra8', "The {skill} was read by its start only: check the answer against it"); }
        return !found ? '' : usable() ? found.reply : noReply(found); },
      title: () => Sx('SayGenieAI9eco', "{Genie AI}: {}", found.intent || one(words, 100)),
      more: () => ['@' + U.handle('app') + ' ' + where, '@' + U.handle('asked') + ' ' + inert(one(words, MOST.ask)), ...(found.intent ? ['@' + U.handle('intent') + ' ' + inert(found.intent)] : []), ...(found.want ? ['#' + found.want.tag] : []),
        ...(!usable() ? [] : found.skill ? ['@' + U.handle('skill') + ' ' + found.skill.hashtag] : ['@' + U.handle('known')]), '@' + U.handle('sure') + ' ' + (usable() ? found.confidence : 0), ...(usable() && found.person && U.person ? ['@' + U.handle('person') + ' ' + inert(found.person)] : []),
        ...(facts && facts.listing ? ['@' + facts.listing.h] : []), ...(facts && facts.stay && facts.stay.h ? ['@' + facts.stay.h] : [])] });
    if (!made) return { none: 'off' };
    return { reading: { tag: made.hashtag, id: made.id, by: made.by, app: made.app, model: made.model }, intent: found.intent, want: found.want ? { tag: found.want.tag, name: found.want.name } : null, skill: usable() && found.skill ? { tag: found.skill.hashtag, name: found.skill.name } : null, known: (usable() && !found.skill) || undefined, confidence: usable() ? found.confidence : 0,
      reply: usable() ? found.reply : '', note: usable() ? '' : made.text, person: found.person, skills: all.length };
  }
  // Readings as they are kept, read back: Map(intent id → { tag, time, by, asked, intent, want, skill, known, confidence, reply, note: what it says where there is no reply, person: what is left for one, where })
  async function readingsOf(ids) {
    const U = await entities(), out = new Map();
    if (!ids.length || !U.ready) return out;
    for (const p of await mench.intents(q, { with: { u: 'creator' }, id: ids, body: mench.SOME }, `p.id, p.hashtag, p.body, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name`))
      out.set(N(p.id), { tag: p.hashtag, time: p.time, by: { handle: p.handle, name: p.name }, asked: '', intent: '', skill: '', confidence: 0, reply: replyOf(p.body), note: '', person: '', where: '' });
    const fields = new Map([[U.asked, 'asked'], [U.intent, 'intent'], [U.skill, 'skill'], [U.sure, 'confidence'], [U.person, 'person'], [U.known, 'known'], [U.app, 'where']]);
    for (const l of await mench.links(q, { intent_in: [...out.keys()], entity_in: [...fields.keys()], type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, entity_in, value', 'id')) {
      const r = out.get(N(l.intent_in)), k = fields.get(N(l.entity_in)), v = String(l.value ?? '').replace(/[​⁠]/g, '');
      if (r && (v || k === 'known')) r[k] = k === 'confidence' ? Math.max(0, Math.min(100, N(v) || 0)) : k === 'known' || v;
    }
    for (const r of out.values()) if (!r.skill && !r.known) { r.note = r.reply; r.reply = ''; }
    // each skill by its name today
    const tags = [...new Set([...out.values()].map(r => r.skill).filter(Boolean))];
    const named = new Map((tags.length ? await mench.intents(q, { named: tags.map(t => t.toLowerCase()), body: mench.SOME }, 'hashtag, body') : []).map(s => [s.hashtag.toLowerCase(), one(String(s.body).split('\n')[0], 160)]));
    for (const r of out.values()) r.skill = r.skill ? { tag: r.skill, name: named.get(r.skill.toLowerCase()) || '#' + r.skill } : null;
    // what the guest wants, which a reading leads to
    for (const l of await mench.links(q, { with: { p: 'intent_out' }, intent_in: [...out.keys()], type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'l.intent_in, p.hashtag, p.body', 'l.id')) out.get(N(l.intent_in)).want = { tag: l.hashtag, name: one(String(l.body || '').split('\n')[0], 160) };
    return out;
  }

  /* ---------- a space's switch: does Genie AI send by itself, and how sure must it be ---------- */
  async function autoOf(p) {
    const U = await entities();
    if (!U.auto || !p) return { on: false, sure: SURE.usual };
    const [l] = await mench.links(q, { type: INCLUDE, entity_in: U.auto, alone: true, entity_out: p.id, creator: [...p.runners] }, 'l.value', 'l.id + 0 DESC', 1);
    const v = l ? String(l.value || '') : '', sure = /^\d{2,3}$/.test(v) ? Math.max(SURE.least, Math.min(100, N(v))) : 0;
    return { on: !!sure, sure: sure || SURE.usual };
  }
  async function setAuto(site, me, body = {}) {
    person(me);
    const U = await entities(), spaces = await skills.spacesOf(me), want = String(body.space || '').replace(/^@/, '').toLowerCase(), p = spaces.find(x => x.handle.toLowerCase() === want);
    if (!U.auto) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "{Genie AI} is not ready on this {site} yet"));
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (!p.runs) throw new Say(Sx('SayOnlyWhoeverRunsDecidesWhetherGenieAIAnswersB458h', "Only whoever runs {} decides whether {Genie AI} answers by itself", p.name));
    const on = body.on === true, sure = Math.round(N(body.sure)) || SURE.usual;
    if (on && (sure < SURE.least || sure > 100)) throw new Say(Sx('SayHowSureGenieAIMustBeIsANumberFromTo1006x7p', "How sure {Genie AI} must be is a number from {} to 100", SURE.least));
    if (on && body.confirmed !== true) throw new Say(Sx('SayHavingGenieAIAnswerGuestsByItselfHasToBeConf29bs', "Having {Genie AI} answer {guests} by itself has to be confirmed"));
    // (the switch is the link: switched off there is none, whoever switched it on)
    await together(pool, async run => { const had = (await mench.links(run, { type: INCLUDE, entity_in: U.auto, alone: true, entity_out: p.id }, 'l.id', 'l.id')).map(r => N(r.id)), last = on ? had.pop() : undefined;
      await mench.takeBack(run, site.id, me.id, had); if (on) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: U.auto, entity_out: p.id, value: String(sure), voids: last }); });
    log('[genie] member ' + me.id + ' switched answering by itself ' + (on ? 'on at ' + sure : 'off') + ' for space ' + p.id);
    return { ok: true, auto: await autoOf(p) };
  }

  /* ---------- what else it may tell: a PMS's custom fields, as whoever runs the space chose ----------
     Check-in and check-out instructions and house rules can be custom fields of a PMS, beside cleaning budgets and
     lockbox codes: which of them a guest is told is said field by field, by whoever runs the space: @GenieTells is
     said of the space (listed.js), its number the field; its value is who is told, and whether the field is one of a listing or of a
     reservation, each an entity. A field with no such link is told to nobody. The newest word of whoever runs the space stands. */
  const toldKept = new Map();                                   // space → { at, list }: read for every message, so kept half a minute
  async function tellsOf(p) {
    const U = await entities(), out = new Map();
    if (!U.tells || !p || !p.runners.size) return out;
    for (const l of await mench.links(q, { type: INCLUDE, entity_in: U.tells, alone: true, entity_out: p.id, creator: [...p.runners], num: mench.SOME }, 'DISTINCT ON (l.num) l.num AS field, l.value', 'l.num, l.id DESC')) {
      const tier = TELLS.of(l.value), of = OF.of(TELLS.rest(l.value));
      if (tier && of) out.set(N(l.field), { tier, of });
    }
    return out;
  }
  // what a space has Genie AI tell besides, as portfolio.genieFacts takes it: [{ id, name, tier, of }]
  async function tellsFor(p) {
    if (!p) return [];
    const had = toldKept.get(p.id);
    if (had && now() - had.at < 30000) return had.list;
    const t = await tellsOf(p), names = new Map((t.size ? await mench.entities(q, { id: [...t.keys()] }, `id, coalesce(nullif(name, ''), handle) AS name`) : []).map(r => [N(r.id), r.name]));
    const list = [...t].map(([id, v]) => ({ id, name: names.get(id) || '', tier: v.tier, of: v.of })).filter(x => x.name);
    if (toldKept.size > 200) toldKept.clear();
    toldKept.set(p.id, { at: now(), list });
    return list;
  }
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
    const chosen = await tellsOf(p), fields = p.runs ? await customOf(site, me, p) : [];
    const rows = p.runs ? fields.map(f => ({ handle: f.handle, name: f.name, of: f.of, values: f.values, tier: (chosen.get(f.id) || {}).tier || 'off' }))
      : (await tellsFor(p)).map(f => ({ name: f.name, of: f.of, tier: f.tier }));
    // what it tells of itself, in every space: the fields the ledger lists, under the entity that says who is told
    const list = await portfolio.genieTells(), at = await born.idsOf(q, Object.values(told.AT)), names = new Map((await mench.entities(q, { id: Object.values(at) }, 'id, handle')).map(r => [N(r.id), r.handle]));
    const always = told.TIERS.map(tier => ({ tier, handle: names.get(N(at[told.AT[tier].toLowerCase()])) || '', fields: list.filter(x => x.tier === tier).map(x => x.name) }));
    return { ok: true, can: !!p.runs, ready: !!(await entities()).tells, always, near: told.near, sets: may(me, 'MayPlaceEntities'), fields: rows.sort((a, b) => (a.of === 'Listings' ? 0 : 1) - (b.of === 'Listings' ? 0 : 1) || ledgerOrder.names(a.name, b.name)) };
  }
  // POST { do: 'tell', space, field: its entity's handle, tier: anyone | confirmed | near | off, confirmed }
  async function setTell(site, me, body = {}) {
    person(me);
    const U = await entities(), p = await spaceOf(me, body.space), tier = String(body.tier || ''), want = String(body.field || '').replace(/^@/, '').toLowerCase();
    if (!U.tells) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "{Genie AI} is not ready on this {site} yet"));
    if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    if (!p.runs) throw new Say(Sx('SayOnlyWhoeverRunsDecidesWhatGenieAITellsAGuest5i01', "Only whoever runs {} decides what {Genie AI} tells {a guest}", p.name));
    if (tier !== 'off' && !TIERS.includes(tier)) throw new Say(Sx('SayChooseWhoIsTold', "Choose who is told"));
    const f = (await customOf(site, me, p)).find(x => x.handle.toLowerCase() === want);
    if (!f) throw new Say(Sx('SayChooseACustomFieldOfThisSpacesConnections6jmh', "Choose {a custom field} of this {space}'s {connections}"));
    if (tier === 'anyone' && body.confirmed !== true) throw new Say(Sx('SayTellingAFieldToAnyoneWhoAsksHasToBeConfirmed', "Telling a field to anyone who asks has to be confirmed"));
    await together(pool, async run => { const had = (await mench.links(run, { type: INCLUDE, entity_in: U.tells, alone: true, entity_out: p.id, num: f.id }, 'l.id', 'l.id')).map(r => N(r.id)), last = tier === 'off' ? undefined : had.pop();
      await mench.takeBack(run, site.id, me.id, had); if (tier !== 'off') await mench.write(run, site.id, me.id, INCLUDE, { entity_in: U.tells, entity_out: p.id, num: f.id, value: TELLS.say(tier, OF[f.of]), voids: last }); });
    toldKept.delete(p.id);
    log('[genie] member ' + me.id + ' has @' + f.handle + ' told to ' + (tier === 'off' ? 'nobody' : tier) + ' in space ' + p.id);
    return { ok: true, field: f.handle, tier };
  }

  /* ---------- the chat ---------- */
  // the turns of the member's chats: every reading kept to them that says it is one, oldest first
  async function chatRows(me, key = '') {
    const U = await entities();
    if (!U.ready) return [];
    return q(`SELECT l.intent_in AS id, l.value FROM mench.links l WHERE l.entity_in = $1 AND l.type = $2 AND l.intent_in IS NOT NULL AND l.entity_out IS NULL AND l.intent_out IS NULL AND ${key ? 'l.value = $4' : WHERE.at('l.value', 'chat')}
        AND EXISTS (SELECT 1 FROM mench.links o WHERE o.intent_in = l.intent_in AND o.type = $3 AND o.entity_in = $${key ? 5 : 4} AND o.entity_out IS NULL AND o.intent_out IS NULL)
      ORDER BY l.intent_in DESC LIMIT ${key ? 60 : 600}`, key ? [U.app, MENTION, ONLY, WHERE.say('chat', key), me.id] : [U.app, MENTION, ONLY, me.id]);
  }
  const keyOf = v => ((WHERE.of(v) === 'chat' && /^@\S+ ([a-f0-9]{12})$/.exec(String(v))) || [])[1] || '';
  // what a turn's intent names besides: the property and the stay it was asked about (handles)
  async function contextOf(intentId) {
    const rows = await mench.links(q, { with: { u: 'entity_in' }, intent_in: intentId, type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE, 'u.handle': { match: '^S[0-9a-f]{14}$' } }, 'u.handle, u.name', 'l.id');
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
    const turns = turnIds.length ? await readingsOf(turnIds) : new Map(), ctx = turnIds.length ? await contextOf(turnIds[0]) : null, auto = await autoOf(p);
    return { ...out, loading: p.listings === null || undefined, listings: (p.listings || []).map(l => ({ h: l.h, t: l.t, parent: l.parent || undefined, multi: l.multi || undefined, address: l.address || undefined })),
      auto, pages: pages ? await pages.isOn(p) : undefined, record: p.runs && !auto.on ? await record(me, p) : undefined, can: { set: p.runs }, skills: (await skills.forSpace(p, p.listings || [])).length,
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
    const p = lh ? (await skills.spacesOf(me)).find(x => (x.listings || []).some(l => l.h === lh)) : null;
    if (!p) throw new Say(Sx('SayChooseAListingGenieIsOnFor7rcj', "Choose {a listing} {Genie} is on for"));
    const facts = await portfolio.genieFacts(me, { listing: lh, reservation: sh, tells: await tellsFor(p) });
    if (facts === null) return { ok: true, loading: true };
    return { ok: true, text: factsText(facts, { wrote: await wroteOf(me, p, facts) }), stay: facts.stay ? { booked: facts.stay.booked, phase: facts.stay.phase } : undefined };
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
    return { ok: true, chat: key, turn: { tag: r.reading.tag, time: new Date(now()).toISOString(), by: r.reading.by, asked: text, intent: r.intent, want: r.want || undefined, skill: r.skill, known: r.known, confidence: r.confidence, reply: r.reply, note: r.note, person: r.reply ? r.person : '' }, skills: r.skills };
  }

  /* ---------- a guest's message, as a connection writes it ---------- */
  // who may say where a reading stands: who reads the conversation's connection (apps/3541686.js writersOf)
  const writersOf = (me, p, source) => [...new Set([me.id, ...(source ? [N(source.creator)] : []), ...(p ? [...p.people, ...p.runners] : [])].filter(Boolean))];
  const stand = async (site, by, readingId, head, state, message) => mench.write(q, site.id, by, LISTED, { entity_out: (await entities()).aside, entity_in: STANDS.id(state), intent_in: readingId, intent_out: head, num: message });
  const OURS = () => `l.entity_in = ANY('{${STANDS.keys().map(k => STANDS.id(k)).join(',')}}'::bigint[])`;
  // where the conversations stand: Map(first intent → { reading, state, message }), the newest word of who may say
  async function standing(heads, who) {
    const U = await entities(), out = new Map();
    if (!heads.length || !U.aside) return out;
    for (const l of await mench.links(q, { type: LISTED, entity_out: U.aside, intent_out: heads, if: OURS(), creator: who }, 'DISTINCT ON (l.intent_out) l.intent_out, l.intent_in, l.entity_in AS stands, l.num', 'l.intent_out, l.id DESC')) {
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
    inbox.forget(me);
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
    const spaces = await skills.spacesOf(me), p = text ? spaces.find(x => x.id === text.space) : spaces.find(x => x.id === N(r.conn.company) && x.conns.has(N(r.conn.id))) || spaces.find(x => x.conns.has(N(r.conn.id)));
    if (!p) return 'no space';
    const who = writersOf(me, p, { creator: r.conn.creator }), was = (await standing([N(e.head)], who)).get(N(e.head));
    if (was && was.message === N(lastIntent.id)) return 'read before';
    const review = th.kind === REVIEWS, about = th.about || [], of = kind => about.find(a => a.kind === kind) || {}, lh = of('Listing').handle || '', sh = review ? '' : of('Reservation').handle || '';
    const also = text || review ? [] : await tellsFor(p);
    const facts = text ? text.facts : await portfolio.genieFacts(me, { listing: sh ? '' : lh, reservation: sh, tells: also }).then(f => f && !f.listing && lh ? portfolio.genieFacts(me, { listing: lh, reservation: sh, tells: also }) : f);
    if (!facts) return 'reading';                                 // the listings are still being read after a start: the next message is read
    if (!facts.listing) return 'no property';                     // Genie AI answers about a property it is on for, and this one is not known
    if (!facts.listing.live) return 'not on';
    const limits = (await mench.links(q, { with: { u: 'entity_in' }, intent_in: N(e.head), type: ONLY, entity_out: mench.NONE, intent_out: mench.NONE }, 'u.handle', 'l.id')).map(x => ';@' + x.handle);
    if (!limits.length) return 'open';                            // a conversation is never read into an intent anyone could open
    const turns = said.slice(0, from).map(m => ({ way: m.way === 'in' ? 'in' : 'out', who: m.way === 'in' ? m.who : '', text: m.text, time: m.time }));
    let got; try { got = await reading(site, me, { p, facts, turns, asked, where: WHERE.say('thread', N(e.head)), limits, may: text ? text.may : null, review: review ? { guest: /^S[0-9a-f]{14}$/.test(of('Guest').name) ? '' : of('Guest').name, where: th.title } : null }); }
    catch (err) { if (!(err instanceof Say)) throw err; log('[genie] a guest\'s message was not read for member ' + me.id + ': ' + String(err.message).slice(0, 160)); return 'refused'; }
    if (got.none) return got.none;
    await stand(site, me.id, got.reading.id, N(e.head), 'read', N(lastIntent.id));
    log('[genie] read a guest\'s ' + (review ? 'review' : text ? 'text' : 'message') + ' of connection ' + r.conn.id + ' as #' + got.reading.tag + ': ' + (got.reply ? (got.skill ? 'a skill' : review ? 'it was' : 'the facts') + ' answered, ' + got.confidence + ' sure' : 'nothing answers it'));
    // sent by itself, where whoever runs the space said so and it is sure enough: a message through a PMS alone, for what answers a number by itself is its own assistant
    const auto = text || review ? null : await autoOf(p);
    if (sends(got, auto)) {
      const [by] = await mench.entities(q, { handle: got.reading.by.handle }, 'id');
      // asked again now, since the answer took its time: a listing turned off meanwhile takes its guests with it
      const now$ = by ? await portfolio.genieFacts(me, { listing: facts.stay ? '' : facts.listing.h, reservation: facts.stay ? facts.stay.h : '' }) : null;
      const done = by && !(now$ && now$.listing && now$.listing.live) ? { ok: false, why: Sx('SayGenieIsNoLongerOnForThisListing', "{Genie} is no longer on for this {listing}") } : by ? await messaging.genieSend(me, head.hashtag, { text: got.reply, by: N(by.id), who: Sx('SayGenieAI0iz1', "{Genie AI} ({})", got.reading.model) }) : { ok: false, why: Sx('SayItsWriterWasNotFound0yd8', "its writer was not found") };
      if (done.ok) await stand(site, me.id, got.reading.id, N(e.head), 'auto', N(lastIntent.id));
      else log('[genie] #' + got.reading.tag + ' was not sent by itself: ' + String(done.why).slice(0, 160));
    }
    inbox.forget(); moved();
    return 'read';
  }
  // the newest message of a conversation that somebody wrote: a line of its service's log after it changes nothing (apps/3541686.js, settle)
  const saidOf = r => (r.said && r.said.no) || r.tail;
  // the conversations of a space this member reads, of the kinds it reads; and whose word on one counts
  const rowsOf = (ix, p) => { const mine = new Set(ix.sources.filter(s => p.conns.has(N(s.id))).map(s => N(s.id))); return ix.rows.filter(r => READS.has(r.kind) && mine.has(r.source)); };
  const wordOf = (me, p, ix) => [...new Set(writersOf(me, p, null).concat(ix.sources.map(s => N(s.creator))))];
  // What waits for a person in a space: the questions guests asked on their own pages (apps/7966811.js, handed over once it is there), and the answers to conversations
  let pages = null; const withPages = x => { pages = x; };
  const waitingFor = async (me, p) => [...(pages ? await pages.waiting(me, p).catch(e => { log('[genie] what was asked on the pages of space ' + p.id + ' was not read: ' + String(e && e.message).slice(0, 160)); return []; }) : []), ...(await waitingIn(me, p))];
  // ...the readings that stand as read, whose message is still the last word of its conversation
  async function waitingIn(me, p) {
    const ix = await inbox.index(me).catch(() => null);
    if (!ix || !ix.rows) return [];
    const open = rowsOf(ix, p).filter(r => !r.done && !r.snoozed);
    if (!open.length) return [];
    const at = await standing(open.map(r => r.intent), wordOf(me, p, ix)), live = open.filter(r => { const s = at.get(r.intent); return s && s.state === 'read' && s.message === saidOf(r); }).slice(0, 60);
    if (!live.length) return [];
    const kept = await readingsOf(live.map(r => at.get(r.intent).reading)), heads = new Map((await mench.intents(q, { id: live.map(r => r.intent) }, 'id, hashtag, body')).map(x => [N(x.id), x]));
    return live.map(r => { const k = kept.get(at.get(r.intent).reading), h = heads.get(r.intent), l = r.listing ? (ix.listings || new Map()).get(r.listing) : null;
      return k && h ? { reading: k.tag, thread: h.hashtag, title: one(String(h.body || '').split('\n')[0], 120), listing: l ? l.name : '', time: r.last ? new Date(r.last * 1000).toISOString() : null, asked: k.asked, intent: k.intent, want: k.want, skill: k.skill, known: k.known, confidence: k.confidence, reply: k.reply, note: k.note, person: k.person, by: k.by, text: TEXTS.includes(r.kind) || undefined, review: r.kind === REVIEWS || undefined } : null; }).filter(Boolean);
  }

  /* ---------- what it missed ----------
     A message is read as a connection writes it. One that came just before the server stopped, while its connection was down, or before reading was turned on, was read by nobody. So the
     conversations of everyone who has reading on are looked at again, by a loop of Mench's own (server.js, JobGenieCatchUp): where the last word is the guest's, no older than `back`, and Genie AI has
     not read it, it reads it now. Not before the message had time to be read as it came, which another server may be about to do. Each connection is read with the key of whoever made it, one conversation
     after another. Then whoever runs a space whose drafts were good often enough is asked. What came of it, in words, or '' */
  const mayBeOnItsWay = () => (quiet ?? WAITS.quiet) + AGAIN.times * AGAIN.wait + 60000, TURN = 300000, answered = new Map();      // TURN: how long one look goes on. What is left then is read at the next. answered: the reviews found to have their answer, which are not opened again
  // (whose word is the last of a review is not among what the list knows of it)
  async function missed(site) {
    let got = 0, asked = 0; const U = await entities(), until = now() + TURN; if (!U.ready) return '';
    for (const id of await ai.featureOnFor(BORN.feature)) {
      const me = await withHandle({ id }); if (!me.handle || !(await ai.featureBy(me, BORN.feature))) continue;
      const ix = await inbox.index(me).catch(() => null); if (!ix || !ix.rows || ix.waiting) continue;      // which properties Genie is on for is still being read after a start: the next turn looks
      const own = new Set(ix.sources.filter(s => N(s.creator) === me.id).map(s => N(s.id))), late = ix.rows.filter(r => READS.has(r.kind) && own.has(r.source) && !r.done && !r.snoozed && !r.gone && r.said && (r.kind === REVIEWS ? answered.get(r.intent) !== r.tail : r.said.way === 'in') && r.said.at * 1000 >= now() - (r.kind === REVIEWS ? WAITS.reviews : WAITS.back) * 1000 && r.said.at * 1000 <= now() - mayBeOnItsWay());
      const at = await standing(late.map(r => r.intent), [...new Set([me.id, ...ix.sources.map(s => N(s.creator))])]);
      for (const r of late) {
        if (now() > until) break;
        const s = at.get(r.intent); if ((s && s.message === saidOf(r)) || waitingTimers.has(r.intent)) continue;      // read already, or about to be (one that somebody else dealt with is met as it is looked at)
        const why = await consider({ conn: r.source, site: site.id, born: r.kind, head: r.intent, intent: saidOf(r), at: r.said.at }).catch(e => { log('[genie] a missed message of connection ' + r.source + ' was not read: ' + String(e && e.message).slice(0, 200)); return ''; });
        if (why === 'read') got++;
        if (why === 'answered' && r.kind === REVIEWS) { if (answered.size > 5000) answered.clear(); answered.set(r.intent, r.tail); }
        if (why === 'off' || why === 'refused') break;             // turned off meanwhile, or the member's key answers no more: nothing else is asked of it now
      }
      for (const p of await skills.spacesOf(me)) if (p.runs && await askToSend(me, p).catch(e => { log('[genie] whoever runs space ' + p.id + ' was not asked: ' + String(e && e.message).slice(0, 160)); return false; })) asked++;
    }
    return [got === 1 ? Sx('Say1MessageThatNobodyHadReadWasRead3chr', "1 {message} that nobody had read was read") : got ? Sx('SayMessagesThatNobodyHadReadWereRead101i', "{} {messages} that nobody had read were read", got) : '', asked ? Sx('SaySomebodyWasAskedWhetherGenieMaySendByItself225s', "somebody was asked whether {Genie} may send by itself") : ''].filter(Boolean).join('; ');
  }

  /* ---------- were its drafts good ----------
     What became of its drafts in a space's conversations, the last `days`, the newest first: [{ id, how, message, row, k: the reading }]. `how`: good (sent as it wrote it, or said to be good), changed (before it
     was sent), aside (set aside, or said not to be good), or, where `past` asks for those, past: the last word is another one now, and nobody said how the draft was. null while the conversations are being read */
  const recordKept = new Map(), LOOKED = 400;
  async function drafts(me, p, past = false) {
    const U = await entities(), ix = await inbox.index(me).catch(() => null), out = []; if (!U.aside || !ix || !ix.rows || ix.waiting) return null;
    const since = now() / 1000 - GOOD.days * 86400, rows = new Map(rowsOf(ix, p).filter(r => r.last >= since && r.kind !== REVIEWS).map(r => [r.intent, r])); if (!rows.size) return out;      // (a review is never sent from here)
    const who = wordOf(me, p, ix), last = new Map(), said = new Map();      // each reading → how it stands: the newest word on it; and what somebody said of it
    for (const l of await mench.links(q, { type: LISTED, entity_out: U.aside, intent_out: [...rows.keys()], if: OURS(), creator: who }, 'l.id, l.intent_in, l.intent_out, l.entity_in AS stands, l.num', 'l.id')) { const state = STANDS.of('@' + N(l.stands)); if (state) last.set(N(l.intent_in), { state, message: N(l.num), row: rows.get(N(l.intent_out)) }); }
    if (last.size && U.good && U.bad) for (const l of await mench.links(q, { type: LISTED, entity_out: [U.good, U.bad], intent_in: [...last.keys()], intent_out: mench.NONE, creator: who }, 'l.intent_in, l.entity_out', 'l.id')) said.set(N(l.intent_in), N(l.entity_out) === U.good ? 'good' : 'aside');
    const howOf = (id, x) => said.get(id) || { sent: 'good', edited: 'changed', dismissed: 'aside' }[x.state] || (past && x.state === 'read' && saidOf(x.row) > x.message ? 'past' : ''), all = [...last].map(([id, x]) => ({ id, how: howOf(id, x), ...x })).filter(x => x.how && (!past || x.how === 'past')).sort((a, b) => b.message - a.message).slice(0, LOOKED);
    const kept = await readingsOf(all.map(x => x.id)); return all.map(x => ({ ...x, k: kept.get(x.id) })).filter(x => x.k && x.k.reply);      // (one with no answer could not have been sent)
  }
  // { good, changed, aside, need: how many good ones it takes until somebody is asked, skills: what stands behind the ones that were not good, [{ tag, name, n }], the most first }
  async function record(me, p) {
    const had = recordKept.get(p.id); if (had && now() - had.at < 60000) return had.out;
    const all = await drafts(me, p), out = { good: 0, changed: 0, aside: 0, need: GOOD.enough, skills: [] }; if (!all) return out;
    const behind = new Map(); for (const x of all) { out[x.how]++; if (x.how === 'changed' || x.how === 'aside') { const key = x.k.skill ? x.k.skill.tag : '', b = behind.get(key) || { tag: key, name: x.k.skill ? x.k.skill.name : '', n: 0 }; b.n++; behind.set(key, b); } }
    out.skills = [...behind.values()].sort((a, b) => b.n - a.n || ledgerOrder.names(a.name, b.name)).slice(0, 5);
    if (recordKept.size > 200) recordKept.clear(); recordKept.set(p.id, { at: now(), out }); return out;
  }
  // The drafts the team wrote past, the newest first, each beside what they wrote: whoever reads them says which were as good. GET /api/genieai/past?space=
  async function past(site, me, query = {}) {
    if (!me) return { signin: true };
    const p = await spaceOf(me, query.space); if (!p) throw new Say(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const all = (await drafts(me, p, true)) || [], SHOWN = 12, heads = new Map((all.length ? await mench.intents(q, { id: all.slice(0, SHOWN).map(x => x.row.intent) }, 'id, hashtag, body') : []).map(x => [N(x.id), x])), out = [];
    for (const x of all.slice(0, SHOWN)) {
      const h = heads.get(x.row.intent), th = h ? await inbox.thread(site, me, h.hashtag).catch(() => null) : null; if (!th || !th.ok) continue;
      const items = spoken(th), at = items.findIndex(m => N(m.no) === x.message), rest = at < 0 ? [] : items.slice(at + 1), end = rest.findIndex(m => m.way === 'in'), ours = (end < 0 ? rest : rest.slice(0, end)).map(m => String(m.text || '').trim()).filter(Boolean).join('\n\n');
      if (ours) out.push({ reading: x.k.tag, thread: h.hashtag, title: one(String(h.body || '').split('\n')[0], 120), asked: x.k.asked, intent: x.k.intent, want: x.k.want, skill: x.k.skill, known: x.k.known, confidence: x.k.confidence, reply: x.k.reply, person: x.k.person, ours: ours.slice(0, 2000) });
    }
    return { ok: true, past: out, more: Math.max(0, all.length - SHOWN) };
  }
  // whom a question about a space is for: who runs it itself, else who runs it by a space above it
  const askedOf = async p => { const run = [...Spaces.runners(await Spaces.now(), p.id, false)]; return run.length ? run : [...p.runners]; };
  // Enough were good: whoever runs the space is asked by a task, once, whether it may send by itself. Nothing is switched on by the asking
  async function askToSend(me, p) {
    const U = await entities(); if (!U.asks || !errands || (await autoOf(p)).on) return false;
    if ((await mench.links(q, { entity_in: U.asks, type: MENTION, value: p.handle, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, '1', '', 1)).length) return false;
    const r = await record(me, p); if (r.good < r.need) return false;
    return !!(await errands.ask(U.asks, { handle: p.handle }, { to: await askedOf(p), title: Sx('SayDecideWhetherGenieAIMayAnswerGuestsByItselfI5ela', "Decide whether {Genie AI} may answer {guests} by itself in {}", p.name),
      says: [Sx('SayOfItsAnswersWereGoodSentAsItWroteThemOrSaidT66to', "{} of its answers were good: sent as it wrote them, or said to be good. Changed before they were sent: {}. Set aside, or said not to be good: {}.", r.good, r.changed, r.aside),
        Sx('SayToSwitchItOnOpenGenieAIThenHowItWorksThenSen66fl', "To switch it on, open {Genie AI}, then How It Works, then Sending by itself. It then answers only where {a skill}, or what is known of the {listing} and the stay, answers the {guest}, nothing is left for a person, and it is as sure as you say there. Everything else still waits for you."),
        Sx('SayDoNothingAndItGoesOnWritingAnswersForYouToSe6bne', "Do nothing, and it goes on writing answers for you to send. You are not asked again.")] }));
  }
  // a reading the member may act on: the reading, its conversation and where it stands. `any`: one that a newer one took the place of, too
  async function mine(me, tag, any = false) {
    const [intent] = await mench.intents(q, { named: String(tag || '').replace(/^#/, '').slice(0, 60), body: mench.SOME }, 'id');
    const k = intent ? (await readingsOf([N(intent.id)])).get(N(intent.id)) : null, m = k && WHERE.of(k.where) === 'thread' ? /^@\S+ (\d+)$/.exec(k.where) : null;
    if (!m) throw new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of {Genie AI}'s that waits for you"));
    const [head] = await mench.intents(q, { id: N(m[1]) }, 'hashtag');
    inbox.forget(me);
    const f = head ? await inbox.found(me, head.hashtag) : null;
    if (!f) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here"));
    const spaces = await skills.spacesOf(me), p = spaces.find(x => x.conns.has(N(f.source.id))) || null;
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
    if (what === 'good' || what === 'bad') return judge(site, me, body, what);
    if (what !== 'send' && what !== 'dismiss') throw new Say(Sx('SayThatIsNotSomethingThisAppDoes', "That is not something this {app} does"));
    if (pages) { const [i] = await mench.intents(q, { named: String(body.reading || '').replace(/^#/, '').slice(0, 60), body: mench.SOME }, 'id'), k = i ? (await readingsOf([N(i.id)])).get(N(i.id)) : null, done = k && await pages.act(site, me, what, k, N(i.id), body.text); if (done) return done; }      // asked on the page of a guest
    const x = await mine(me, body.reading);
    if (x.st.state !== 'read') throw new Say(x.st.state === 'dismissed' ? Sx('SayThatAnswerWasSetAsideAlready', "That answer was set aside already") : Sx('SayThatAnswerWasSentAlready', "That answer was sent already"));
    if (what === 'dismiss') { await stand(site, me.id, x.id, x.head, 'dismissed', x.st.message); inbox.forget(me); recordKept.clear(); moved(); return { ok: true, state: 'dismissed' }; }
    if (x.f.row.kind === REVIEWS) throw new Say(Sx('SayAReviewIsAnsweredWhereItStandsCopyTheAnswerA3z8z', "{A review} is answered where it stands: copy the answer and publish it there"));
    if (saidOf(x.f.row) !== x.st.message) throw new Say(Sx('SayTheConversationHasMovedOnSinceGenieAIReadItO0rne', "The {conversation} has moved on since {Genie AI} read it. Open it to answer"));
    const text = String(body.text || x.k.reply || '').trim();
    if (!x.k.reply && !String(body.text || '').trim()) throw new Say(Sx('SayGenieAIHasNoAnswerToThisWriteItYourself6cik', "{Genie AI} has no answer to this: write it yourself"));
    if (!text) throw new Say(Sx('SayWriteSomethingFirst', "Write something first"));
    const done = await messaging.send(site, me, { thread: x.tag, text });
    const as = text === x.k.reply ? 'sent' : 'edited';          // (one with no answer to change was written by a person: it counts for nothing)
    await stand(site, me.id, x.id, x.head, as, x.st.message);
    inbox.forget(me); recordKept.clear(); moved();
    log('[genie] member ' + me.id + ' sent the answer of #' + x.k.tag + (as === 'sent' ? ' as Genie AI wrote it' : ', changed'));
    return { ok: true, state: 'sent', via: done.via };
  }
  // { do: 'good' | 'bad', reading }: a person who reads the conversation says whether a draft the team wrote past was as good as what they wrote
  async function judge(site, me, body, what) {
    const U = await entities(), x = await mine(me, body.reading, true); if (!U.good || !U.bad) throw new Say(Sx('SayGenieAIIsNotReadyOnThisSiteYet5p52', "{Genie AI} is not ready on this {site} yet"));
    if (!x.k.reply) throw new Say(Sx('SayThatIsNotAnAnswerOfGenieAIsThatWaitsForYou69rn', "That is not an answer of {Genie AI}'s that waits for you"));
    await together(pool, async run => { await mench.takeBack(run, site.id, me.id, (await mench.links(run, { type: LISTED, entity_out: [U.good, U.bad], intent_in: x.id, intent_out: mench.NONE }, 'l.id', 'l.id')).map(r => N(r.id))); await mench.write(run, site.id, me.id, LISTED, { entity_out: U[what], intent_in: x.id }); });
    recordKept.clear(); moved(); return { ok: true, said: what };
  }
  // the number beside it in a menu: Genie AI's answers that wait for the member, in every space of theirs
  async function count(me) {
    if (!me) return 0;
    const seen = new Set();
    for (const p of await skills.spacesOf(me)) for (const w of await waitingFor(me, p)) seen.add(w.reading);
    return seen.size;
  }
  // what Genie AI made of a conversation, for Messages: its newest reading and where it stands, or null
  async function ofThread(me, tag) {
    const f = me ? await inbox.found(me, String(tag || '').replace(/^#/, '')).catch(() => null) : null;
    if (!f || !READS.has(f.row.kind)) return null;
    // most conversations were never read by Genie AI: that is asked first, and nothing else is read for them
    const U = await entities();
    if (!U.aside || !(await mench.links(q, { type: LISTED, entity_out: U.aside, intent_out: f.row.intent, if: OURS() }, '1', '', 1)).length) return null;
    const spaces = await skills.spacesOf(me), p = spaces.find(x => x.conns.has(N(f.source.id))) || null;
    const st = (await standing([f.row.intent], writersOf(me, p, f.source))).get(f.row.intent);
    if (!st) return null;
    const k = (await readingsOf([st.reading])).get(st.reading);
    return k ? { reading: k.tag, state: st.state === 'edited' ? 'sent' : st.state, current: st.message === saidOf(f.row), review: f.row.kind === REVIEWS || undefined, intent: k.intent, want: k.want, skill: k.skill, known: k.known, confidence: k.confidence, reply: k.reply, note: k.note, person: k.person } : null;
  }

  return { page, stays, known, tells, act, ask, setAuto, setTell, tellsFor, autoOf, count, heard, consider, missed, record, past, ofThread, waitingFor, withPages, standing, stand, reading, readingsOf, entities, wants, place, factsFor, skillsFor };
};
require('../numbers').live(module.exports, { BORN, STANDS, WHERE, TELLS, OF, MOST, SURE, get FRESH() { return WAITS.fresh; }, READS, GOOD, catalogue, factsText, askFor, askForReview, readAnswer, settled, replyOf, sends });
