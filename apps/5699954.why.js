// @ts-check
// App 5699954 on mench.com: AI Actions (@PMSActions). Why a member declined what an AI model proposed, and the rule that is made of it. What Mench is, in full: https://mench.com/about
'use strict';
/* A No by itself is told to every AI model whoever said it asks (5699954.declined.js). They can say why as well, in a word or two, and for whom that holds: for every AI model they ask, for who proposed it alone, or for a project they run.
   What they say stands with their word on that proposal (5699954.kept.js), and becomes a rule (apps/10430366.js), an intent like any other: whoever wrote it reads it, changes it and takes it away again.

     We never offer towels for sale                     the reason, in their own words
                                                        and, since a reason says little without it, what was declined
     Said when this was declined: Order 12 towels
                                                        it is a rule, and whom it is for: who proposed it. With no such line it is for every AI model its writer asks
     @Rules
     @Claude
     ;@Shervin                                          whoever wrote it reads it. For a project, its name stands here and a line above: then it holds for everybody there, and they read it

   The link that says how the proposal stands leads to the rule, so a second reason changes that one and makes no other. */
const mench = require('../interactions'), spaces = require('../spaces'), born = require('../born'), { REPLY } = require('../ids');
const Sx = require('../say');
const { quiet, leads } = /** @type {any} */ (require('./3541686.remember')), { BORN } = /** @type {any} */ (require('./10430366'));
const N = Number, EVERY = '*', MOST = require('../numbers')({ words: 'CharactersToldOfARule' }), low = (/** @type {any} */ h) => String(h ?? '').replace(/^@/, '').trim().toLowerCase();

/** The rule. Pure @param {{ words: string, said: string, rules: string, of?: string, who: string }} x words: the reason; said: what was declined, in a line; rules, of, who: the handles of Rules, of whom it is for (none: every AI model), and of whoever may read it */
const ruleText = ({ words, said, rules, of = '', who }) => [words.trim(), '', said, '', '@' + rules, ...(of ? ['@' + of] : []), ';@' + who].join('\n');

/* acts  5699954.js    sets()  every AI model and agent, with the numbers it writes as    spokenBy(ids)  which agent wrote an answer    may(me)  whether they may write a rule for one    opens(me)  in SQL, whether the member may open the intent `p`    guard  who may not be named (social.guard) */
module.exports = (/** @type {any} */ { q, pool, pub, Say, acts, sets, spokenBy, may, opens, guard = async () => {} }) => {
  /** Whom a reason may hold for: every AI model they ask, who proposed it, then the projects this member runs, those the proposal is about first @param {any} me @param {any} p @returns {Promise<{ handle: string, name: string, every?: boolean, space?: boolean }[]>} */
  async function whom(me, p) {
    const agent = (await spokenBy([p.answer])).get(p.answer), its = agent || ((await sets()).find((/** @type {any} */ s) => s.ids.map(N).includes(N(p.by))) || {}).app, map = await spaces.now();
    const asked = (await mench.links(q, { intent_in: p.answer, entity_type: REPLY, intent_out: mench.SOME }, 'l.intent_out AS id')).map(r => N(r.id)), named = (await mench.links(q, { intent_in: [p.answer, ...asked], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.entity_in AS id')).map(r => N(r.id));
    const near = new Set(named.filter(id => map.byId.has(id))), its$ = spaces.find(map, p.with && p.with.space); if (its$) near.add(N(its$.id));
    const runs = (await spaces.told(me)).filter(t => t.runs && !(/** @type {any} */ (map.byId.get(t.id))).archived), at = (/** @type {any} */ t) => (near.has(t.id) ? 0 : 1);
    return [...(await may(me) ? [{ handle: EVERY, name: Sx('SayEveryAIModelYouAsk7a2h', "Every {AI model} you ask"), every: true }, ...(its ? [{ handle: its.handle, name: its.name || its.handle }] : [])] : []), ...[...runs].sort((a, b) => at(a) - at(b)).map(t => ({ handle: t.handle, name: t.name, space: true }))];
  }
  /** GET /api/pms/why: what was declined, whom a reason may hold for, and the reason there is already @param {any} me @param {any} w */
  async function form(me, w) { const p = await acts.no(me, w); return { ok: true, says: p.says, words: p.said, for: await whom(me, p), most: MOST.words }; }
  /** POST /api/pms/why { intent, n, words, for }: { ok, said, rule: its hashtag, for: its name }. With nobody in `for` it stays a word on that proposal alone @param {any} site @param {any} me @param {any} w */
  async function keep(site, me, w) {
    const p = await acts.no(me, w), words = pub.clean(String(w.words || '')).trim(); if (!words) throw new Say(Sx('SayWriteWhy', "Write why"));
    if (words.length > MOST.words) throw new Say(Sx('SayThatIsTooLongCharactersAtMost2jtm', "That is too long: {} characters at most", MOST.words.toLocaleString('en-US')));
    const of = w.for ? (await whom(me, p)).find(x => low(x.handle) === low(w.for)) : null; if (w.for && !of) throw new Say(Sx('SayChooseWhoProposedItOrASpaceYouRun7k41', "Choose who proposed it, or {a space} you run"));
    const [rules] = of ? await mench.entities(q, { id: N(await born.idOf(q, BORN)) || 0 }, 'id, handle') : []; if (of && !rules) throw new Say(Sx('SayThatIsNotThereYetTryAgainInAMoment6unp', "That is not there yet. Try again in a moment"));
    const text = of ? ruleText({ words: quiet(words, (await leads(q, pub, words, opens(me))).keeps), said: quiet(Sx('SaySaidWhenThisWasDeclined1vj7', "Said when this was declined: {}", p.says), new Set()), rules: rules.handle, of: of.every ? '' : of.handle, who: of.space ? of.handle : me.handle }) : '';
    const [had] = of && p.rule ? await mench.intents(q, { id: p.rule }, 'p.id, p.entity_creator AS creator') : [], edit = had && N(had.creator) === N(me.id) ? String(had.id) : ''; if (text) await guard(me, text, edit || null);
    const done = await pub.publishTogether(pool, async (/** @type {any} */ write, /** @type {Mench.Query} */ run) => { const r = text ? await write({ site, me, text, language: 'en', closed: true, ...(edit ? { edit } : {}) }) : null; await p.because(words, r ? N(r.id) : 0, run); return r || {}; });
    return { ok: true, said: words, rule: done.hashtag, for: of ? of.name : undefined };
  }
  return { form, keep };
};
Object.assign(module.exports, { ruleText });
