// Skills (apps/7704290.js): "every skill is basically an intent that's referencing a skill ... a foundational truth for the
// scope of that skill, depending on how it's been constrained ... all the intents that reference the entity skill are going to
// be a skill." Run: node apps/7704290.test.js
const assert = require('assert');
const make = require('./7704290');
const { parse, compose, inert, inForce, scopeOf, appliesTo, REF_LINE, MOST } = make;
const { fits, writes } = require('../tools/standin'), { LISTED_INTENT } = require('../ids');
let passed = 0; const waiting = [];
const t = (name, fn) => waiting.push(Promise.resolve().then(fn).then(() => passed++, e => { console.error('FAILED: ' + name + '\n  ' + (e.stack || e.message)); process.exitCode = 1; }));

/* ---------- the rules ---------- */
t('a skill is read from its intent: the name, when it applies up to the first empty line, then what to say or do', () => {
  assert.deepStrictEqual(parse('Late checkout\nA guest asks to leave later\nthan the checkout time.\n\nCheckout is at 11 am.\n\nUntil 1 pm it is free.\n@Skill\n@S0123456789abcd\n;@SuperhostManagement'),
    { name: 'Late checkout', when: 'A guest asks to leave later than the checkout time.', how: 'Checkout is at 11 am.\n\nUntil 1 pm it is free.' });
});
t('a saved reply a connection brought in reads as a skill as it was written: its lines of references are not its words', () => {
  const intent = 'TV Issues\n;@GuestyCanada\n@Skills\n@SavedReplies 6541473233773557211\n@PMSReplyFolder Vancouver Rentals\n@PMSReplyType Guest\n@PMSLanguage en\n@PMSRecordPrint 2669061858081784156\n\nHi {{guest_first}}\nPlease unplug it and plug it back after 30 seconds.';
  assert.deepStrictEqual(parse(intent), { name: 'TV Issues', when: '', how: 'Hi {{guest_first}}\nPlease unplug it and plug it back after 30 seconds.' });
});
t('an intent with no empty line says when it applies and nothing more; one that is only a name is only that', () => {
  assert.deepStrictEqual(parse('Pets\nNo pets in any property.\n@Skill'), { name: 'Pets', when: 'No pets in any property.', how: '' });
  assert.deepStrictEqual(parse('Pets\n@Skill'), { name: 'Pets', when: '', how: '' });
  assert.deepStrictEqual(parse(''), { name: '', when: '', how: '' });
  assert.deepStrictEqual(parse('\n\n  Quiet hours  \n\nFrom 10 pm to 8 am.\n#OtherSkill\n'), { name: 'Quiet hours', when: '', how: 'From 10 pm to 8 am.' });
});
t('what a line of references is: an entity with what follows it, or an intent it leads to, with any mark before it', () => {
  for (const l of ['@Skill', ';@SuperhostManagement', '@PMSReplyFolder Vancouver Rentals', '  _@Shervin', '#OtherSkill', '+#Head', '@S0123456789abcd']) assert.ok(REF_LINE.test(l), l);
  for (const l of ['Hi @​bob, welcome', 'Email us at host@example.com', 'Use #1 on the keypad', '@​bob is the cleaner', '# a heading']) assert.ok(!REF_LINE.test(l), l);
});
t('a skill written here: its words made inert, then the kind, each property and the space it is kept to', () => {
  const text = compose({ name: ' Late  checkout ', when: 'A guest asks\nto leave later, see @bob', how: 'Offer 1 pm.\n\n\n\n#free until then\n   \n;@Everyone gets it', kind: 'Skill', listings: ['S0123456789abcd', 'Sfedcba9876543210'.slice(0, 15)], space: 'SuperhostManagement' });
  assert.strictEqual(text, 'Late checkout\nA guest asks to leave later, see @​bob\n\nOffer 1 pm.\n\n#​free until then\n\n;@​Everyone gets it\n@Skill\n@S0123456789abcd\n@Sfedcba98765432\n;@SuperhostManagement');
  // and it reads back as what was written, with the stand-in spaces taken out
  assert.deepStrictEqual(parse(text), { name: 'Late checkout', when: 'A guest asks to leave later, see @bob', how: 'Offer 1 pm.\n\n#free until then\n\n;@Everyone gets it' });
  assert.strictEqual(compose({ name: 'Pets', when: '', how: 'None.', kind: 'Skill', space: 'P' }), 'Pets\n\nNone.\n@Skill\n;@P');
  assert.strictEqual(inert('a@b #c @ d'), 'a@​b #​c @ d');
  // a fact a skill works with stays a reference, but where the line would be read as nothing but one; and what the skill answers is said under it
  assert.strictEqual(compose({ name: 'Laundry', when: '', how: 'A load is @LaundryPrice, says @Ana.\n@LaundryPrice a load', kind: 'Skills', space: 'Superhost', want: 'DoTheLaundry', facts: new Set(['laundryprice']) }), 'Laundry\n\nA load is @LaundryPrice, says @​Ana.\n@​LaundryPrice a load\n@Skills\n;@Superhost\n+#DoTheLaundry');
});

const P = { id: 500, runners: new Set([1, 7]), conns: new Set([10, 11]) };
t('in force for a space: written by whoever runs it, naming it or naming no space', () => {
  assert.strictEqual(inForce({ creator: 7, spaces: [500], limits: [500] }, P), '');
  assert.strictEqual(inForce({ creator: 1, spaces: [], limits: [] }, P), '', 'unconstrained: every space its writer runs');
  assert.strictEqual(inForce({ creator: 1, spaces: [], limits: [1] }, P), '', 'kept to its writer alone is still theirs');
  assert.strictEqual(inForce({ creator: 1, spaces: [500, 600], limits: [] }, P), '', 'naming two spaces is a skill of both');
});
t('not in force: another space\'s, kept to someone else, or not written by whoever runs it', () => {
  assert.strictEqual(inForce({ creator: 7, spaces: [600], limits: [600] }, P), 'other');
  assert.strictEqual(inForce({ creator: 7, spaces: [], limits: [42] }, P), 'other', 'kept to a person or a group that is no space');
  assert.strictEqual(inForce({ creator: 99, spaces: [500], limits: [500] }, P), 'writer', 'a member who does not run it');
  // written for the space while its writer ran it: the space's, after they have left; written since, or for no space: not
  const left = { ...P, wrote: (who, at) => who === 99 && at < 1000 };
  assert.deepStrictEqual([inForce({ creator: 99, version: 900, spaces: [500], limits: [500] }, left), inForce({ creator: 99, version: 1100, spaces: [500], limits: [500] }, left), inForce({ creator: 99, version: 900, spaces: [], limits: [] }, left)], ['', 'writer', 'writer']);
  assert.strictEqual(inForce({ creator: 99, spaces: [], limits: [] }, P), 'writer', 'anyone\'s open intent');
});
t('whoever runs a space changes a skill of it, and it stands by them; and their no takes one out of use, until it is changed', () => {
  assert.deepStrictEqual([{ by: 7 }, { by: 99 }, { by: 98 }].map(x => inForce({ creator: 99, version: 900, spaces: [500], limits: [500], ...x }, P)), ['', 'writer', 'writer']);
  assert.strictEqual(inForce({ creator: 99, by: 7, version: 900, spaces: [], limits: [] }, P), 'writer', 'one that is kept to no space is its writer\'s');
  const no = (version, by = 7) => inForce({ creator: 1, version: 900, spaces: [500], limits: [500], answers: [{ id: 1000, space: 500, yes: false, version, by }] }, P); assert.deepStrictEqual([no(900), no(800), no(900, 99)], ['declined', '', '']);
});
t('one that somebody else wrote is in force once whoever runs the space said yes to it, as it stood then', () => {
  const s = { creator: 99, version: 900, spaces: [500], limits: [500] }, said = (yes, more) => inForce({ ...s, answers: [{ id: 1000, space: 500, yes, version: 900, by: 7, ...more }] }, P);
  assert.deepStrictEqual([said(true), said(false)], ['', 'declined']);
  assert.deepStrictEqual([said(true, { version: 800 }), said(true, { space: 600 }), said(true, { by: 99 })], ['writer', 'writer', 'writer'], 'not of words it had before, nor for another space, nor by somebody who does not run it');
  assert.strictEqual(inForce({ ...s, answers: [{ id: 1, space: 500, yes: true, version: 900, by: 7 }, { id: 2, space: 500, yes: false, version: 900, by: 1 }] }, P), 'declined', 'the last word counts');
});
t('what is only proposed waits for a yes whoever wrote it, whoever runs the space and the site itself among them', () => {
  const idea = (creator, yes) => inForce({ creator, version: 900, spaces: [500], limits: [], idea: true, answers: yes === undefined ? [] : [{ id: 1000, space: 500, yes, version: 900, by: 7 }] }, P);
  assert.deepStrictEqual([idea(1), idea(99), idea(1, true), idea(1, false), inForce({ creator: 1, spaces: [], limits: [], idea: true }, P), inForce({ creator: 1, spaces: [600], limits: [], idea: true }, P)], ['writer', 'writer', '', 'declined', 'writer', 'other']);
});
t('a saved reply is a skill of the spaces of the connection that brought it in, and of no other', () => {
  assert.strictEqual(inForce({ creator: 10, spaces: [], limits: [10] }, P), '');
  assert.strictEqual(inForce({ creator: 11, spaces: [], limits: [10] }, P), '', 'an earlier connection to the same account, taken up since');
  assert.strictEqual(inForce({ creator: 10, spaces: [], limits: [] }, P), 'other', 'a connection\'s intent kept to nobody is not what it brought in');
  assert.strictEqual(inForce({ creator: 20, spaces: [], limits: [20] }, P), 'writer', 'another space\'s connection runs nothing here');
});
t('what comes with Genie is in force in every space with listings, and what a connection brought in in its own, until whoever runs the space leaves it out; that stands whatever becomes of its words', () => {
  const set = { creator: 1, version: 30, spaces: [], limits: [], set: true }, reply = { creator: 10, version: 40, spaces: [], limits: [10] }, no = (s, more) => inForce({ ...s, answers: [{ id: 1000, space: 500, yes: false, version: s.version, by: 7, ...more }] }, P);
  assert.deepStrictEqual([inForce(set, P), inForce({ ...set, creator: 2738 }, P), inForce(set, { ...P, conns: new Set() })], ['', '', 'other'], 'whoever wrote it, but in no space without a connection');
  assert.deepStrictEqual([set, reply].map(s => [no(s), no(s, { version: 5 }), no(s, { space: 600 }), no(s, { by: 99 })]), [['declined', 'declined', '', ''], ['declined', 'declined', '', '']], 'not where another space, or somebody who does not run this one, left it out');
  assert.strictEqual(inForce({ ...set, answers: [{ id: 1, space: 500, yes: false, version: 30, by: 7 }, { id: 2, space: 500, yes: true, version: 30, by: 1 }] }, P), '', 'and put back');
});
const LISTINGS = [{ id: 1, pid: 0, h: 'Sa' }, { id: 2, pid: 9, h: 'Sb' }, { id: 3, pid: 9, h: 'Sc' }, { id: 9, pid: 0, h: 'Sm' }];
t('its scope: every property where it names none, the ones it names, and the units of a multi-unit it names', () => {
  assert.deepStrictEqual(scopeOf([], LISTINGS), { every: true, ids: [], off: 0 });
  assert.deepStrictEqual(scopeOf([1], LISTINGS), { every: false, ids: [1], off: 0 });
  assert.deepStrictEqual(scopeOf([9], LISTINGS), { every: false, ids: [2, 3, 9], off: 0 });
  assert.deepStrictEqual(scopeOf([1, 77], LISTINGS), { every: false, ids: [1], off: 1 }, 'one Genie is not on for');
  assert.ok(appliesTo(scopeOf([], LISTINGS), 3) && appliesTo(scopeOf([9], LISTINGS), 3) && !appliesTo(scopeOf([1], LISTINGS), 3) && !appliesTo(null, 3));
});

/* ---------- Mench, as a small stand-in ---------- */
class Say extends Error {}
const ME = { id: 1 }, HELPER = { id: 99 };
const BOT = 60, GUESTY = 51, SKILL = 7704290, OLD = 42496, SPACE = 500, OTHER = 600, CONN = 10, MENTION = 31835, ONLY = 27984, NEXT = 4228, PART = 801, FOLDER = 802, LANG = 803, LOOPS = 3895, PAYROLL = 777, RECRUITER = 778, MENCH = 2738, YES = 901, NO = 902, IDEA = 903, RULES = 950, KIND = 951, MONITOR = 952, SET = 903001;
// intents: id → { hashtag, body, creator }, links: [intent, type, entity, value] and [intent, NEXT, intent]
// `said`: what was said of an intent somebody else wrote, [intent, yes or no, by, the version it was said to]
function world({ loop = false, core = false, said = [], offers = false, old = false, crew = false, rules = false, set = false } = {}) {
  const intents = new Map(), links = [], leads = [], made = [], answers = said.map(([intent, yes, by, version = intent, space = SPACE], i) => ({ id: 2000 + i, type: LISTED_INTENT, intent_in: intent, entity_in: space, entity_out: yes ? YES : NO, num: version, creator: by }));
  const add = (id, hashtag, creator, body, refs = [], next = []) => { intents.set(id, { id, version: id, hashtag, body, creator, time: '2026-12-16T09:00:00Z' }); for (const [type, entity, value = null] of refs) links.push({ intent_in: id, type, entity_in: entity, value }); for (const to of next) leads.push({ intent_in: id, intent_out: to }); };
  // written by who runs the space, for every property, and one for a property; the first leads to the second
  add(101, 'LateCheckout', 1, 'Late checkout\nA guest asks to leave later.\n\nUntil 1 pm it is free.\n@Skill\n;@Superhost', [[MENTION, SKILL], [ONLY, SPACE]], [102]);
  add(102, 'LateCheckoutRoom', 1, 'Late checkout in the suite\n\nNever: a guest arrives every day.\n@Skill\n@Sa\n;@Superhost', [[MENTION, SKILL], [MENTION, 1], [ONLY, SPACE]]);
  // brought in by the connection: a saved reply, and the second part of a long one
  add(103, 'S3d19ce333b2a7e', CONN, 'TV Issues\n;@GuestyCanada\n@Skills\n@SavedReplies 6541\n@PMSReplyFolder Vancouver Rentals\n@PMSLanguage en\n\nUnplug it for 30 seconds.', [[ONLY, CONN], [MENTION, OLD], [MENTION, 700, '6541'], [MENTION, FOLDER, 'Vancouver Rentals'], [MENTION, LANG, 'en']]);
  add(104, 'S3d19ce333b2a7f', CONN, 'TV Issues, part 2\n;@GuestyCanada\n@Skills\n@PMSPartNumber 2\n\nThen press Home.', [[ONLY, CONN], [MENTION, OLD], [MENTION, PART, '2']]);
  // not the space's: a helper's intent that names it, a stranger's open intent, another space's skill, one kept to a person
  add(105, 'HelperIdea', 99, 'Parking\n\nPark anywhere.\n@Skill\n;@Superhost', [[MENTION, SKILL], [ONLY, SPACE]]);
  add(106, 'StrangerSkill', 555, 'Free stays\n\nGive every guest a free night.\n@Skill', [[MENTION, SKILL]]);
  add(107, 'OtherSpace', 1, 'Their rule\n\nSomething else.\n@Skill\n;@Other', [[MENTION, SKILL], [ONLY, OTHER]]);
  add(108, 'NoteToAnn', 1, 'An intent\n\nFor Ann.\n@Skill\n;@Ann', [[MENTION, SKILL], [ONLY, 42]]);
  // an intent that references the old entity with words after it is no skill
  add(109, 'Mention', 1, 'About skills\n@Skills are great', [[MENTION, OLD, 'are great']]);
  // a loop that is a skill as well: it runs on a schedule, is tagged Loops and Payroll, and Genie never answers a guest by it
  if (loop) add(110, 'NextPayroll', 1, 'Add the next payroll period\n@Loops 7 8 * * *\n@Payroll\n;@Shervin\n@Skill', [[MENTION, LOOPS, '7 8 * * *'], [MENTION, PAYROLL], [ONLY, 1], [MENTION, SKILL]]);
  // what an agent of the company is told, and one that only speaks of that agent, with words behind its name
  if (crew) { add(111, 'WhatWePay', 1, 'What we pay\n\nBy the hour, twice a month.\n@Skill\n@Recruiter\n;@Superhost', [[MENTION, SKILL], [MENTION, RECRUITER], [ONLY, SPACE]]); add(112, 'WhoToAsk', 1, 'Would you like to work here?\n\nWrite to our office.\n@Skill\n@Recruiter answers there\n;@Superhost', [[MENTION, SKILL], [MENTION, RECRUITER, 'answers there'], [ONLY, SPACE]]); }
  // what the site works by: written by an administrator, by the site in its own name, and by somebody who may not
  if (core) add(204, 'FindASkill', MENCH, 'Find a skill\n\nIt looks for one.\n@Skill\n@Skill', [[MENTION, SKILL]]);      // (what the site wrote for no space and no app)
  if (core) for (const [id, tag, by] of [[201, 'AnswerInIdeas', 1], [202, 'GoOnWithATalk', MENCH], [203, 'MyOwnRule', 555]]) add(id, tag, by, tag + '\nWhenever.\n\nSo.\n@Skill\n@MENCH', [[MENTION, SKILL], [MENTION, MENCH]]);
  // what an AI model wrote in answers: a skill for the space to its administrator, a loop to a member, one that names no space; and what somebody wrote for an app
  if (offers) {
    add(301, 'BotSkill', BOT, 'Pool towels\nA guest asks for towels\n\nIn the closet.\n@7704290\n@Superhost', [[MENTION, SKILL], [MENTION, SPACE]]);
    add(302, 'BotLoop', BOT, 'Sum up the week\nEvery Monday\n\nSay what came in, by day.\n@\u200bLoops 0 9 * * 1\n@777\n@7704290\n+#1\n@903', [[MENTION, SKILL], [MENTION, PAYROLL], [MENTION, 903]]);      // (and what the site says of an answer after its words)
    add(303, 'BotIdea', BOT, 'An idea\n\nFor nobody.\n@7704290', [[MENTION, SKILL]]);
    add(305, 'BotSpeaks', BOT, 'The line @Skill makes this a skill\n\nTake @7704290 out of it where that was not meant.\n+#1', [[MENTION, SKILL]]);
    add(304, 'ForGuesty', 99, 'Block a night\n\nBlock it in Guesty.\n@Skill\n@Guesty', [[MENTION, SKILL], [MENTION, GUESTY]]);
  }
  // a policy of the space for an app, which is a rule that app decides by as well; the rule that holds for everybody, which says nothing of being a skill; one that only speaks of the app; and what anybody wrote as a rule
  if (rules) {
    add(401, 'PayAtOnce', 1, 'Guests pay at once\n\nAs soon as they book.\n@Skill\n@PayoutMonitor\n@PayoutRule\n;@Superhost', [[MENTION, SKILL], [MENTION, MONITOR], [MENTION, KIND], [ONLY, SPACE]]);
    add(402, 'WhenChannelsPay', 1, 'Channels pay after check-in\n\nThe day after.\n@PayoutRule', [[MENTION, KIND]]); add(404, 'PayMeFirst', 555, 'Pay me first\n\nBefore all.\n@PayoutRule', [[MENTION, KIND]]);
    add(403, 'LookAtPayouts', 1, 'Look at the payouts\n\nEvery day.\n@Skill\n@PayoutMonitor what came in\n;@Superhost', [[MENTION, SKILL], [MENTION, MONITOR, 'what came in'], [ONLY, SPACE]]);
  }  // what comes with Genie, and what somebody else says does
  if (set) { add(120, 'GetOnline', 1, 'Help with the wifi\nThe guest cannot connect.\n\nSend them the password.\n@Skill\n@GenieSkillSet\n@Guesty', [[MENTION, SKILL], [MENTION, SET], [MENTION, GUESTY]]);      // (it names an app it works with)
    add(122, 'AskForAPerson', 1, 'Bring in a person\n\nSay that somebody comes.\n@ProposedSkill\n@GenieSkillSet', [[MENTION, IDEA], [MENTION, SET]]);      // (it waits for the yes of whoever runs Mench)
    add(121, 'NotOurs', 555, 'Give it away\n\nAll free.\n@Skill\n@GenieSkillSet', [[MENTION, SKILL], [MENTION, SET]]); }
  if (old) add(111, 'Juggling', 555, 'Juggling\n@Skills', [[MENTION, OLD]]);      // (what somebody can do, on their profile)
  const askers = { 301: 1, 302: 99, 303: 1, 305: 1 };
  const entities = new Map([[BOT, { handle: 'Claude', name: 'Claude' }], [GUESTY, { handle: 'Guesty', name: 'Guesty', creator: 1 }], [903, { handle: 'AskedWithOwnKey', name: 'Asked with a key of one\'s own' }], [LOOPS, { handle: 'Loops', name: 'Loops', cover: 'far fa-arrows-rotate' }], [PAYROLL, { handle: 'Payroll', name: 'Payroll', cover: '' }], [1, { handle: 'Shervin', name: 'Shervin' }], [99, { handle: 'helper', name: 'Helper' }], [CONN, { handle: 'GuestyCanada', name: 'Guesty Canada' }], [SKILL, { handle: 'Skill', name: 'Skills', cover: 'far fa-book-sparkles', bio: 'A skill.' }]]);
  if (core || rules) entities.set(MENCH, { handle: 'MENCH', name: 'MENCH' }); entities.set(MONITOR, { handle: 'PayoutMonitor', name: 'Payout Monitor' });
  const q = async (sql, args) => {
    const interactions = writes(sql, args, c => { const id = 3000 + made.length; made.push(c); if (c.replaces) answers.splice(answers.findIndex(a => a.id === c.replaces), 1); if (c.type === LISTED_INTENT) answers.push({ id, ...c, creator: c.by }); return id; }); if (interactions) return interactions;
    if (/^(BEGIN|COMMIT|SELECT pg_advisory)/.test(sql)) return []; if (sql.includes('l.entity_type = ' + LISTED_INTENT)) return answers.filter(fits(sql, args));
    if (/FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) { const u = entities.get(Number(args[0])); return u ? [{ id: args[0], ...u, about: u.bio || '' }] : []; }
    if (/FROM mench\.active_intents p WHERE p\.id = ANY\(\$1::bigint\[\]\) AND p\.body IS NOT NULL AND EXISTS/.test(sql)) return [...intents.values()].filter(p => args[0].includes(p.id) && links.some(l => l.intent_in === p.id && args[1].includes(l.entity_in) && l.type === args[2] && (l.value === null || l.value === ''))).sort((a, b) => b.id - a.id);
    if (/SELECT l\.intent_in, p\.entity_creator AS creator FROM mench\.active_links l JOIN mench\.active_intents p ON p\.id = l\.intent_out/.test(sql)) return args[0].filter(id => askers[id]).map(id => ({ intent_in: id, creator: askers[id] }));
    if (/^SELECT entity_out, value /.test(sql)) return args[0] === RULES ? [MONITOR, 953].map(app => ({ entity_out: KIND, value: '@' + app })) : [];
    if (/^SELECT intent_in, entity_in, entity_type AS type /.test(sql)) return links.filter(fits(sql, args));      // (who an intent is kept to: limits.js)
    if (/^SELECT DISTINCT l\.entity_in AS id /.test(sql)) return [...new Set(links.filter(fits(sql, args)).filter(l => !l.value && l.entity_in).map(l => l.entity_in))].map(id => ({ id }));
    if (/^SELECT DISTINCT l\.intent_in AS id /.test(sql)) return [...new Set(links.filter(fits(sql, args)).filter(l => !l.value).map(l => l.intent_in))].map(id => ({ id }));
    if (/FROM mench\.active_intents p WHERE p\.id = ANY\(\$1::bigint\[\]\) AND p\.body IS NOT NULL ORDER/.test(sql)) return [...intents.values()].filter(p => args[0].includes(p.id)).sort((a, b) => b.id - a.id);
    if (/SELECT l\.intent_in, l\.entity_type AS type, l\.entity_in, l\.value FROM mench\.active_links l/.test(sql)) return links.filter(l => args[0].includes(l.intent_in));
    if (/SELECT entity_out AS id FROM mench\.active_links l WHERE l\.entity_in = \$1/.test(sql)) return args[0] !== 77 ? [] : args[1].filter(id => [1, 2, 3, 9].includes(id)).map(id => ({ id }));
    if (/FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return args[0].filter(id => entities.has(id)).map(id => ({ id, ...entities.get(id) }));
    if (/l\.entity_type = \d+ AND l\.intent_in = ANY\(\$1::bigint\[\]\) AND l\.intent_out = ANY/.test(sql)) return leads.filter(l => args[0].includes(l.intent_in) && args[0].includes(l.intent_out));
    if (/SELECT intent_in, entity_in, value FROM mench\.active_links l WHERE l\.intent_in = ANY/.test(sql)) return links.filter(l => args[0].includes(l.intent_in) && args[1].includes(l.entity_in) && l.value !== null);
    throw new Error('a query the stand-in does not know: ' + sql.slice(0, 90));
  };
  return { q, intents, made, answers };
}
function app({ loop = false, core = false, old = false, said = [], offers = false, crew = false, rules = false, gone = new Map(), past = new Map(), set = false, runs = true, makers = null, me = ME, choices = { rows: LISTINGS.map(l => ({ ...l, t: 'Listing ' + l.id, parent: l.pid ? 'Listing 9' : '', multi: l.id === 9 || undefined })) } } = {}) {
  const { q, made, answers, intents } = world({ loop, core, said, offers, old, crew, rules, set }), wrote = [], told = [], pool = { connect: async () => ({ query: async (sql, args) => ({ rows: await q(sql, args) }), release: () => {} }) };
  const pub = { Say, lookup: async () => new Map(), named: body => body, publish: async (pool, q2, o) => { wrote.push(o); return { hashtag: 'NewSkill', id: 900 }; } };
  require('../spaces').stub([{ id: SPACE, handle: 'Superhost', people: { 1: 'admin', 99: 'member' } }]);
  const spacesApp = { among: async ids => new Set(ids.filter(id => [SPACE, OTHER, MENCH].includes(id))), mine: async m => [{ id: SPACE, handle: 'Superhost', name: 'Superhost Management', cover: '', runs: runs && m.id === 1, runners: [runs ? 1 : 7], members: [{ id: 1, role: 'admin' }, { id: 99, role: 'member' }], connections: [{ id: CONN, kin: [11], handle: 'GuestyCanada', name: 'Guesty Canada', app: 'Guesty' }] }
      , { id: 501, handle: 'Empty', name: 'Empty', cover: '', runs: true, runners: [1], members: [], connections: [] }] };
  const pms = { engine: { ids: async () => ({ kind: new Map([['Listings', 77]]), field: new Map([['PartNumber', PART], ['ReplyFolder', FOLDER], ['Language', LANG]]) }) } };
  const born = { idsOf: async () => ({ skill: SKILL, skills: OLD, loops: LOOPS, approvedskills: YES, declinedskills: NO, ...(core || rules ? { mench: MENCH } : {}), ...(rules ? { rulesthatareskills: RULES } : {}), ...(set ? { genieskillset: SET, proposedskill: IDEA } : {}) }) };
  // what a limited intent opens to: the people placed under the space (the stand-in's members), as the site's own rule would say
  const mayOpen = async (rows, m) => new Set(rows.filter(r => [1, 99].includes(m.id) && r.hashtag !== 'NoteToAnn').map(r => String(r.id)));
  const many = { look: async () => ({ own: new Set(intents.keys()), counts: new Map([[GUESTY, 12]]), n: 12 }), apps: async () => [{ id: GUESTY, handle: 'Guesty', name: 'Guesty' }], part: async x => ({ n: 12, more: true, rows: [{ id: 900, hashtag: 'MakeAList', body: 'Make a list\n\nIt makes one in Guesty.\n@Skill\n@Guesty\n@Changes', apps: [GUESTY], effect: 'changes' }], asked: x }) };
  const split = require.resolve('./7704290.many'), real = require.cache[split], asked = {}; require.cache[split] = /** @type {any} */ ({ exports: x => Object.assign(asked, x) && many });
  const a = make({ q, pool, pub, pms, gone: async () => gone, past: async () => past, models: async ids => ids.filter(id => id === BOT).map(id => ({ id })), askable: async ids => (ids.includes(BOT) ? ['Claude'] : []), agents: async ids => new Set(ids.filter(id => id === RECRUITER)), bareOf: async body => body.split('\n+#')[0], tell: (id, what) => told.push([id, what.title, what.body, what.to]), page: async () => '/apps?tab=skills&status=suggested', decided: async id => told.push(['the engine', id]), spacesApp, portfolio: { genieChoices: async (m, conns) => conns.includes(CONN) ? choices : { rows: [] } }, born, mayOpen, LIMITS: [ONLY], byWhom: async () => makers || (core || rules || set ? [1] : []) });
  require.cache[split] = real; return { a, q, wrote, made, told, answers, intents, asked };
}
const refused = async (p, re) => { try { await p; } catch (e) { assert.ok(e instanceof Say, 'a Say, not ' + e.message); assert.match(e.message, re); return; } assert.fail('it went through'); };

t('in play in an app is every skill that references it, a policy of the space among them, and every rule that app decides by; and none of these is told to a guest', async () => {
  const { a } = app({ rules: true }), of = async (me, ids) => { const r = await a.inPlay(me, ids); return [r.skills.map(s => [s.tag, s.in, !!s.core, !!s.waits]), r.spaces.map(p => [p.handle, p.runs])]; };
  assert.deepStrictEqual(await of(ME, [MONITOR]), [[['WhenChannelsPay', ['MENCH'], true, false], ['PayAtOnce', ['Superhost'], false, false]], [['Superhost', true], ['MENCH', false]]], 'each with whose it is; one that only speaks of the app is not, nor is a rule of somebody whose rules do not hold');
  assert.deepStrictEqual((await of(ME, [953]))[0].map(x => x[0]), ['WhenChannelsPay', 'PayAtOnce'], 'a kind of rules may work in several apps'); assert.deepStrictEqual([(await of(ME, [GUESTY]))[0], (await a.inPlay(null, [MONITOR])).skills], [[], []]);
  const told = await a.forSpace({ id: SPACE, handle: 'Superhost', runners: new Set([1]), conns: new Set([CONN]), people: new Set([1, 99]) }, []); assert.deepStrictEqual(told.map(s => s.hashtag).filter(h => /Pay|LookAt/.test(h)), ['LookAtPayouts'], 'when each channel pays is for the company itself');
});
t('every intent that references @Skill or @Skills on a line of its own is a skill; a later part of a saved reply is not one of its own', async () => {
  const { a } = app(), all = await a.all();
  assert.deepStrictEqual(all.map(s => s.hashtag), ['NoteToAnn', 'OtherSpace', 'StrangerSkill', 'HelperIdea', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  const by = Object.fromEntries(all.map(s => [s.hashtag, s]));
  assert.deepStrictEqual(by.LateCheckoutRoom.listings, [1]);
  assert.deepStrictEqual(by.LateCheckout.spaces, [SPACE]);
  assert.deepStrictEqual(by.S3d19ce333b2a7e.limits, [CONN]);
  assert.ok(by.LateCheckout.limited && !by.StrangerSkill.limited);
});
t('what the site works by is listed whole: what an administrator wrote, and what the site wrote in its own name; what somebody else offers it is pending, for whoever runs it and for them', async () => {
  const { a } = app({ core: true }), core = async me => (await a.list(me)).skills.filter(s => s.core).map(s => [s.tag, s.by.handle || s.by.name, !!s.waits]), RUNS = { ...ME, powers: ['maychangeintents'] };
  assert.deepStrictEqual(await core(HELPER), [['FindASkill', 'MENCH', false], ['GoOnWithATalk', 'MENCH', false], ['AnswerInIdeas', 'Shervin', false]], 'nobody else is told what was offered');
  assert.deepStrictEqual((await core(RUNS)).map(x => [x[0], x[2]]), [['FindASkill', false], ['MyOwnRule', true], ['GoOnWithATalk', false], ['AnswerInIdeas', false]]); assert.deepStrictEqual((await core({ id: 555 })).map(x => [x[0], x[2]]), [['FindASkill', false], ['MyOwnRule', true], ['GoOnWithATalk', false], ['AnswerInIdeas', false]]);
  const r = await a.list(ME); assert.deepStrictEqual(r.spaces.map(p => [p.handle, !!p.core]), [['Superhost', false], ['MENCH', true]]); assert.ok(r.skills.some(s => !s.core), 'beside those of the member\'s own spaces');
});
t('a rule or a skill the site works by is changed by whoever was given that too: about Mench, about an app or of a kind an app decides by, open to everybody, and of somebody whose rules it works by', async () => {
  const { a, q, intents } = app({ core: true, rules: true, loop: true, offers: true, makers: [1, MENCH] }), of = async tag => { const p = [...intents.values()].find(x => x.hashtag === tag); return a.ofTheSite(q, { id: p.id, creator: p.creator }); }, all = {}; for (const tag of ['AnswerInIdeas', 'GoOnWithATalk', 'WhenChannelsPay', 'MyOwnRule', 'PayMeFirst', 'PayAtOnce', 'LateCheckout', 'NextPayroll', 'FindASkill']) all[tag] = await of(tag);
  assert.deepStrictEqual(all, { AnswerInIdeas: true, GoOnWithATalk: true, WhenChannelsPay: true, MyOwnRule: false, PayMeFirst: false, PayAtOnce: false, LateCheckout: false, NextPayroll: false, FindASkill: false }, 'not what somebody else offers, nor what is kept to a space, a loop, or a skill of anybody\'s own');
});
t('the skills a member reads: those in force in their spaces, what the spaces\' own people wrote, and what other members wrote for everybody, which is in force for none but its writer; never another space\'s', async () => {
  const { a } = app({ old: true }), r = await a.list(ME); assert.ok((await a.all()).some(s => s.hashtag === 'Juggling'), 'and what somebody can do, as their profile says, is listed for nobody else');
  assert.deepStrictEqual(r.spaces, [{ handle: 'Superhost', name: 'Superhost Management', cover: '', runs: true }]);
  assert.deepStrictEqual(r.skills.map(s => s.tag), ['StrangerSkill', 'HelperIdea', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  const by = Object.fromEntries(r.skills.map(s => [s.tag, s])), [theirs, ...own] = r.skills; assert.deepStrictEqual([theirs.shared, theirs.in, theirs.mine, theirs.waits, own.some(s => s.shared)], [true, [], undefined, undefined, false]);
  assert.deepStrictEqual({ name: by.LateCheckout.name, when: by.LateCheckout.when, how: by.LateCheckout.how, every: by.LateCheckout.every }, { name: 'Late checkout', when: 'A guest asks to leave later.', how: 'Until 1 pm it is free.', every: true });
  assert.deepStrictEqual(by.LateCheckoutRoom.listings, ['Sa']); assert.deepStrictEqual([by.LateCheckoutRoom.under, by.LateCheckoutRoom.place], ['LateCheckout', 0]); assert.ok(own.every(s => s.in.join() === 'Superhost' && !s.core));
  assert.deepStrictEqual(r.listings.map(l => [l.h, l.in]), LISTINGS.map(l => [l.h, ['Superhost']]), 'the listings a skill can be for, each once, with the spaces they are in');
  assert.deepStrictEqual(by.S3d19ce333b2a7e.by, { connection: 'Guesty Canada', folder: 'Vancouver Rentals', language: 'en' });
  assert.strictEqual(by.S3d19ce333b2a7e.how, 'Unplug it for 30 seconds.');
  assert.deepStrictEqual([by.HelperIdea.waits, by.HelperIdea.version], [[{ space: 'Superhost', name: 'Superhost Management', yours: true, no: undefined, self: undefined }], 105], 'by a member who does not run the space: pending, for this one to say yes or no to as it stands');
  assert.ok(!by.LateCheckout.waits && by.LateCheckout.mine); assert.deepStrictEqual([by.LateCheckout, by.HelperIdea, by.S3d19ce333b2a7e, theirs].map(s => [s.led, s.ends, s.version]), [[true, 'Superhost', 101], [true, undefined, 105], [undefined, undefined, undefined], [undefined, undefined, 106]], 'of whoever runs the space to change, and to take out of use where it is in place');
  assert.strictEqual(r.kind.handle, 'Skill');
});
t('what Genie answers by for a space: the skills in force, each read, with the properties it applies to', async () => {
  const { a } = app(), [p] = await a.spacesOf(ME), list = await a.forSpace(p, LISTINGS);
  assert.deepStrictEqual(list.map(s => s.hashtag), ['S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  assert.deepStrictEqual(list.map(s => appliesTo(s.scope, 2)), [true, false, true]);
  assert.strictEqual(list[1].how, 'Never: a guest arrives every day.');
});
t('one whose day is over is answered by no more', async () => {
  const says = async past => { const { a } = app({ past: new Map(past.map(id => [id, { day: '2026-12-31', asked: true }])) }), [p] = await a.spacesOf(ME); return (await a.forSpace(p, LISTINGS)).map(s => s.id); }, all = await says([]); assert.deepStrictEqual([all.includes(101), await says([101])], [true, all.filter(id => id !== 101)]);
});
t('one that gives way to another is answered by the words of that one, and once', async () => {
  const says = async gone => { const { a } = app({ gone: new Map(gone) }), [p] = await a.spacesOf(ME); return (await a.forSpace(p, LISTINGS)).map(s => s.name + ': ' + s.how); };
  assert.deepStrictEqual(await says([[101, 108]]), ['TV Issues: Unplug it for 30 seconds.', 'Late checkout in the suite: Never: a guest arrives every day.', 'An intent: For Ann.'], 'for whom and what the older one was'); assert.deepStrictEqual(await says([[101, 102]]), ['TV Issues: Unplug it for 30 seconds.', 'Late checkout in the suite: Never: a guest arrives every day.']);
});
t('only a space whose connections bring in a property Genie is on for is offered; while the listings are read, it still is', async () => {
  const { a } = app();
  assert.deepStrictEqual((await a.spacesOf(ME)).map(p => p.handle), ['Superhost'], 'Empty has no connection');
  const none = app({ choices: { rows: [] } });
  assert.deepStrictEqual(await none.a.spacesOf(ME), []);
  assert.deepStrictEqual((await none.a.list(ME)).skills, []);
  const reading = app({ choices: null });
  assert.deepStrictEqual((await reading.a.spacesOf(ME)).map(p => p.handle), ['Superhost']);
  assert.strictEqual((await reading.a.list(ME)).loading, true);
});
t('whoever asks for more than the skills waits for the listings no longer than they say', async () => {
  const { a } = app({ choices: new Promise(() => {}) }), r = await a.list(ME, 20);
  assert.strictEqual(r.loading, true); assert.deepStrictEqual(r.skills.map(s => s.tag), ['StrangerSkill', 'HelperIdea', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
});
t('a member who does not run the space reads its skills, and one they write waits for whoever does, who is told', async () => {
  const { a, wrote, told } = app({ me: HELPER }), r = await a.list(HELPER);
  assert.deepStrictEqual(r.spaces.map(p => p.runs), [false]);
  assert.deepStrictEqual(r.skills.map(s => s.tag), ['StrangerSkill', 'HelperIdea', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  assert.deepStrictEqual(r.skills[1].waits, [{ space: 'Superhost', name: 'Superhost Management', yours: undefined, no: undefined, self: undefined }], 'it is not theirs to approve');
  assert.deepStrictEqual(await a.add('site', HELPER, { space: 'Superhost', name: 'Parking', how: 'Park anywhere.' }), { ok: true, hashtag: 'NewSkill', waits: 'Superhost Management' });
  assert.strictEqual(wrote.length, 1); assert.deepStrictEqual(told.map(x => [x[0], x[2], x[3]]), [[1, 'Parking · Superhost Management', '/apps?tab=skills&status=suggested']]);
  await refused(a.decide({ id: 6 }, HELPER, { skill: 'HelperIdea', space: 'Superhost', version: 105, yes: true }), /Only whoever runs Superhost Management does that, and members who were given it/);
});
t('whoever runs a space approves a pending skill, and it is in force; declined, it is kept apart; the last word stands alone', async () => {
  const { a, made, told, answers } = app(), site = { id: 6 }, say = yes => a.decide(site, ME, { skill: '#HelperIdea', space: '@superhost', version: 105, yes }), at = async () => (await a.list(ME)).skills.find(s => s.tag === 'HelperIdea').waits, genie = async () => { const [p] = await a.spacesOf(ME); return (await a.forSpace(p, LISTINGS)).some(s => s.hashtag === 'HelperIdea'); };
  assert.strictEqual(await genie(), false); await say(true); assert.deepStrictEqual([await at(), await genie()], [undefined, true]);
  assert.deepStrictEqual(made.map(c => [c.site, c.by, c.type, c.entity_in, c.entity_out, c.intent_in, c.num]), [[6, 1, LISTED_INTENT, SPACE, YES, 105, 105]], 'on the list, for the space, with the version that was read');
  assert.deepStrictEqual(told, [[99, 'Your skill was approved', 'Parking · Superhost Management', '/HelperIdea']]);
  await say(false); assert.deepStrictEqual([(await at())[0].no, await genie(), answers.length], [true, false, 1]);
  const helper = (await app({ said: [[105, false, 1]] }).a.list(HELPER)).skills.find(s => s.tag === 'HelperIdea'); assert.strictEqual(helper.waits[0].no, true, 'whoever wrote it reads what was said');
});
t('what comes with Genie is there from the first day, by whoever runs Mench alone; a space leaves it out, or a saved reply, and puts it back, and nobody is told', async () => {
  const { a, told, answers, asked } = app({ set: true }), at = { id: 6 }, genie = async () => { const [p] = await a.spacesOf(ME); return (await a.forSpace(p, LISTINGS)).map(s => s.hashtag + (s.set ? '*' : '')); }, out = async () => { const [p] = await a.spacesOf(ME); return (await a.leftOut(p)).map(s => [s.hashtag, s.version, s.name]); }, say = (skill, version, yes) => a.decide(at, ME, { skill, space: 'Superhost', version, yes });
  assert.deepStrictEqual([await genie(), await out()], [['GetOnline*', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout'], []]);
  const row = (await a.list(ME)).skills.find(s => s.tag === 'GetOnline'); assert.deepStrictEqual([row.set, row.in, row.waits, row.every], [true, ['Superhost'], undefined, true]); assert.ok((await a.list(ME)).skills.find(s => s.tag === 'NotOurs').shared, 'one that somebody else says comes with Genie is only what they share');
  assert.deepStrictEqual([(await asked.spaces()).includes(SET), (await app().asked.spaces()).includes(SET)], [true, false], 'it is none of the skills of the app it names');
  await say('GetOnline', 120, false); await say('S3d19ce333b2a7e', 103, false);
  assert.deepStrictEqual([await genie(), await out()], [['LateCheckoutRoom', 'LateCheckout'], [['GetOnline', 120, 'Help with the wifi'], ['S3d19ce333b2a7e', 103, 'TV Issues']]]);
  assert.deepStrictEqual((await a.list(ME)).skills.filter(s => s.waits && s.waits[0].no).map(s => s.tag), ['GetOnline', 'S3d19ce333b2a7e'], 'and Skills has them among what was declined');
  await say('GetOnline', 120, true); assert.deepStrictEqual([await genie(), answers.length, told], [['GetOnline*', 'LateCheckoutRoom', 'LateCheckout'], 2, []]);      // (AskForAPerson, which is only proposed, comes with Genie once whoever runs Mench said yes to it)
  await refused(say('LateCheckout', 101, true), /in place already/);
});
t('a yes holds for the words that were read: one that was changed since is asked for again, and nobody says yes to words they did not see', async () => {
  const { a } = app({ said: [[105, true, 1, 90]] }); assert.ok((await a.list(ME)).skills.find(s => s.tag === 'HelperIdea').waits);
  await refused(a.decide({ id: 6 }, ME, { skill: 'HelperIdea', space: 'Superhost', version: 90, yes: true }), /changed since you read it/);
});
t('one in place is taken out of use by whoever runs its space, and nobody else; and put back with a yes', async () => {
  const { a, told } = app(), site = { id: 6 }, say = (me, yes) => a.decide(site, me, { skill: 'LateCheckout', space: 'Superhost', version: 101, yes }), genie = async () => { const [p] = await a.spacesOf(ME); return (await a.forSpace(p, LISTINGS)).some(s => s.hashtag === 'LateCheckout'); }, waits = async () => (await a.list(ME)).skills.find(s => s.tag === 'LateCheckout').waits;
  await refused(say(HELPER, false), /Only whoever runs/); assert.deepStrictEqual([await genie(), await waits()], [true, undefined]); await say(ME, false); assert.deepStrictEqual([await genie(), (await waits()).map(w => [w.space, w.no, w.yours])], [false, [['Superhost', true, true]]]); await say(ME, true); assert.deepStrictEqual([await genie(), await waits(), told.length], [true, undefined, 0]);
});
t('what is refused of a yes: nobody signed in, a key, a skill of another space, one in place already', async () => {
  const { a, made } = app(), ok = { skill: 'HelperIdea', space: 'Superhost', version: 105, yes: true }, no = (me, more, re) => refused(a.decide({ id: 6 }, me, { ...ok, ...more }), re);
  await no(null, {}, /Sign in first/); await no({ id: 1, viaKey: true }, {}, /Only a person signed in/); await no(ME, { space: 'Nowhere' }, /Choose a space of yours/); await no(ME, { skill: 'OtherSpace' }, /That is no skill of/); await no(ME, { skill: 'Nothing' }, /That is no skill of/); await no(ME, { skill: 'LateCheckout', version: 101 }, /in place already/);
  assert.strictEqual(made.length, 0);
});
t('the engine is read again once an administrator approved a skill somebody offered it', async () => {
  const { a, told } = app({ core: true }), RUNS = { ...ME, powers: ['maychangeintents'] }; await a.decide({ id: 6 }, RUNS, { skill: 'MyOwnRule', space: 'MENCH', version: 203, yes: true });
  assert.deepStrictEqual(told[0], ['the engine', 203]); assert.ok(!(await a.list(RUNS)).skills.find(s => s.tag === 'MyOwnRule').waits);
});
t('a skill added here is one intent as the member: its words, @Skill, the properties chosen, kept to the space', async () => {
  const { a, wrote } = app(), r = await a.add('site', ME, { space: '@superhost', name: '  Early   check-in ', when: 'A guest asks to arrive early', how: 'Check-in is at 4 pm.\r\nEarlier only when the cleaner is done.', listings: ['S0123456789abcd'.replace('0123456789abcd', 'a'), 'Sa'] });
  assert.deepStrictEqual(r, { ok: true, hashtag: 'NewSkill', waits: undefined }, 'and in force at once: whoever writes it runs the space');
  assert.strictEqual(wrote[0].text, 'Early check-in\nA guest asks to arrive early\n\nCheck-in is at 4 pm.\nEarlier only when the cleaner is done.\n@Skill\n;@Superhost');
  assert.deepStrictEqual(wrote[0].me, { id: 1 });
});
t('the properties of a skill are chosen among those Genie is on for in its space', async () => {
  const rows = [{ id: 1, pid: 0, h: 'S0123456789abcd', t: 'Suite' }], { a, wrote } = app({ choices: { rows } });
  await a.add('site', ME, { space: 'Superhost', name: 'Hot tub', how: 'It is heated from 8 am.', listings: ['S0123456789abcd'] });
  assert.match(wrote[0].text, /\n@Skill\n@S0123456789abcd\n;@Superhost$/);
  await refused(a.add('site', ME, { space: 'Superhost', name: 'Hot tub', how: 'It is heated.', listings: ['Sfedcba9876543210'.slice(0, 15)] }), /Choose the listings from the list/);
  const loading = app({ choices: null });
  await refused(loading.a.add('site', ME, { space: 'Superhost', name: 'Hot tub', how: 'It is heated.', listings: ['S0123456789abcd'] }), /still being read/);
});
t('what is refused: nobody signed in, a key, a space that is not theirs, no name, nothing to say, too long', async () => {
  const { a, wrote } = app(), ok = { space: 'Superhost', name: 'Pets', how: 'No pets.' };
  await refused(a.add('site', null, ok), /Sign in first/);
  await refused(a.add('site', { id: 1, viaKey: true }, ok), /Only a person signed in/);
  await refused(a.add('site', ME, { ...ok, space: 'Nowhere' }), /Choose a space of yours/);
  await refused(a.add('site', ME, { ...ok, name: ' a ' }), /Give the skill a name/);
  await refused(a.add('site', ME, { ...ok, how: '' }), /Write what Genie says or does/);
  await refused(a.add('site', ME, { ...ok, name: 'x'.repeat(MOST.name + 1) }), /The name is too long/);
  await refused(a.add('site', ME, { ...ok, how: 'x'.repeat(MOST.how + 1) }), /too long/);
  assert.strictEqual(wrote.length, 0);
  assert.deepStrictEqual(await a.list(null), { signin: true });
});

t('tags: what a skill is about, never its kind, space, properties, limits or a connection\'s fields; a saved reply\'s folder too', async () => {
  assert.deepStrictEqual(make.tagsOf({ names: [LOOPS, PAYROLL, 1, SPACE, 3], limits: [1], spaces: [SPACE], listings: [3] }), [LOOPS, PAYROLL]);
  assert.deepStrictEqual(make.tagsOf({ names: [FOLDER, LANG, 700], limits: [CONN] }, new Set([FOLDER, LANG])), [700]);
  assert.deepStrictEqual(make.tagsOf({ names: [LOOPS, 1], mentions: [LOOPS] }), [LOOPS], 'a member who saved or liked it is no tag');
  const { a } = app({ loop: true }), r = await a.list(ME), by = Object.fromEntries(r.skills.map(s => [s.tag, s]));
  assert.deepStrictEqual(by.NextPayroll.tags, ['@Loops', '@Payroll']); assert.strictEqual(by.NextPayroll.loop, true);
  assert.ok(by.S3d19ce333b2a7e.tags.includes('f:Vancouver Rentals'), 'the folder the saved reply came in');
  assert.ok(!by.LateCheckout.tags.length && !by.LateCheckout.loop, 'a skill that names only its space and its kind has no tag');
  assert.deepStrictEqual(r.tags.map(x => [x.key, x.count]).filter(([k]) => ['@Loops', '@Payroll', 'f:Vancouver Rentals'].includes(k)), [['@Loops', 1], ['@Payroll', 1], ['f:Vancouver Rentals', 1]]);
  assert.strictEqual(r.tags.find(x => x.key === '@Loops').name, 'Loops'); assert.strictEqual(r.tags.find(x => x.key === 'f:Vancouver Rentals').folder, true);
});
t('a loop that is a skill is listed, and Genie never answers a guest by it', async () => {
  const { a } = app({ loop: true }), [p] = await a.spacesOf(ME), list = await a.forSpace(p, LISTINGS);
  assert.ok(!list.some(s => s.hashtag === 'NextPayroll'), 'Genie leaves out a skill that references @Loops');
  assert.deepStrictEqual(list.map(s => s.hashtag), ['S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']);
  assert.ok((await a.list(ME)).skills.some(s => s.tag === 'NextPayroll' && s.loop), 'and it is among the skills all the same');
});
t('how a company pays its people is a skill of its own work too, and no guest is told of it', () => {
  const { inHouse, isLoop } = require('./7704290'), K = { loops: 5, payroll: 6 }; assert.deepStrictEqual([[5], [6], [7], []].map(names => [inHouse({ names }, K), isLoop({ names }, K)]), [[true, true], [true, false], [false, false], [false, false]]); assert.strictEqual(inHouse({ names: [6] }, { loops: 5, payroll: 0 }), false);
});
t('what a company tells an agent is that agent\'s: it is listed, and no guest is told of it. One that only speaks of the agent is a skill for guests like any other', async () => {
  const { a } = app({ crew: true }), [p] = await a.spacesOf(ME), list = (await a.forSpace(p, LISTINGS)).map(s => s.hashtag), all = await a.all();
  assert.deepStrictEqual(list, ['WhoToAsk', 'S3d19ce333b2a7e', 'LateCheckoutRoom', 'LateCheckout']); assert.deepStrictEqual(all.filter(s => s.agents.length).map(s => [s.hashtag, s.agents]), [['WhatWePay', [RECRUITER]]]);
  const its = (await a.list(ME)).skills.find(s => s.tag === 'WhatWePay'); assert.ok(its && !its.waits, 'it stands in the space, and is in force there');
});
t('what an AI model writes as a skill is a suggestion: it waits for whoever runs the space it names, or else for whoever asked, however well it is written', async () => {
  const { a, made } = app({ offers: true }), waits = async me => Object.fromEntries((await a.list(me)).skills.filter(s => s.waits).map(s => [s.tag, s.waits.map(w => w.space + (w.yours ? ' yours' : '') + (w.self ? ' self' : '')).join()])), [p] = await a.spacesOf(ME);
  assert.deepStrictEqual(await waits(ME), { BotSkill: 'Superhost yours', BotIdea: 'Superhost yours', HelperIdea: 'Superhost yours' }); assert.ok(!(await a.forSpace(p, LISTINGS)).some(s => /^Bot/.test(s.hashtag)), 'and Genie answers nobody by it');
  await a.decide({ id: 6 }, ME, { skill: 'BotSkill', space: 'Superhost', version: 301, yes: true }); assert.deepStrictEqual([made.length, (await waits(ME)).BotSkill, (await a.forSpace(p, LISTINGS)).some(s => s.hashtag === 'BotSkill')], [1, undefined, true]);
});
t('a skill an AI model suggests to somebody who runs no space waits for them all the same, and with their yes it is among their own', async () => {
  const { a, made, intents } = app({ offers: true, runs: false }); assert.strictEqual(intents.get(303).hashtag, 'BotIdea'); const at = async () => (await a.list(ME)).skills.find(s => s.tag === 'BotIdea'), s = await at();
  assert.deepStrictEqual([s.waits, s.in], [[{ space: '', name: '', yours: true, no: undefined, self: true }], ['']]); await refused(a.decide({ id: 6 }, HELPER, { skill: 'BotIdea', space: '', version: 303, yes: true }), /Choose a space of yours|no skill/); await refused(a.decide({ id: 6 }, ME, { skill: 'BotIdea', space: '', version: 303, yes: true }), /Only members who were given that may do it/); assert.ok((await at()).waits, 'it is a skill of theirs once they say yes, which takes @MayWriteSkills');
  await a.decide({ id: 6 }, { ...ME, powers: ['maywriteskills'] }, { skill: 'BotIdea', space: '', version: 303, yes: true });
  assert.deepStrictEqual(made.map(c => [c.entity_in, c.entity_out, c.intent_in]), [[1, YES, 303]]); assert.deepStrictEqual([(await at()).waits, (await at()).bot], [undefined, true]);
});
t('a loop an AI model suggests waits for whoever asked it alone, says when it would run, and with their yes it is written as a loop of theirs', async () => {
  const { a, wrote, made } = app({ offers: true }), at = async me => (await a.list(me)).skills.find(s => s.tag === 'BotLoop'); assert.strictEqual(await at(ME), undefined, 'nobody else is asked');
  const s = await at(HELPER); assert.deepStrictEqual([s.name, s.when, s.how, s.runs.cron, s.waits.map(w => [w.self, w.yours])], ['Sum up the week', 'Every Monday', 'Say what came in, by day.', '0 9 * * 1', [[true, true]]]); assert.strictEqual(s.runs.often.kind, 'weekly'); assert.deepStrictEqual(s.tags, ['@Payroll'], 'about what its own words name');
  await refused(a.decide({ id: 6 }, ME, { skill: 'BotLoop', space: '', version: 302, yes: true }), /not found among yours|no skill|space/); await refused(a.decide({ id: 6 }, HELPER, { skill: 'BotLoop', space: s.waits[0].space, version: 1, yes: true }), /changed since you read it/);
  const r = await a.decide({ id: 6 }, HELPER, { skill: 'BotLoop', space: s.waits[0].space, version: 302, yes: true }); assert.strictEqual(r.hashtag, 'NewSkill'); assert.deepStrictEqual(wrote[0].me, { id: 99 }, 'as them: it runs on their own keys');
  assert.strictEqual(wrote[0].text, 'Sum up the week\nEvery Monday\n\nSay what came in, by day.\n@Loops 0 9 * * 1\n@Payroll\n@Claude\n@Skill', 'with whom it asks: the one that suggested it, where it names none'); assert.strictEqual(made.length, 1); assert.strictEqual(await at(HELPER), undefined, 'and it waits no more');
});
t('an answer that names the skills on a line of its own, or says there when to run, is made a suggestion by the site; any other is left as it is', async () => {
  const { a } = app(); assert.strictEqual(await a.suggested('Sum up the week\n\nBy day.\n@Loops 0 9 * * 1'), '@Skill'); for (const line of ['`@\u200bLoops 0 9 * * 1`', '**@Loops 0 9 * * 1**', '**@Loops */5 * * * ***', '`@loops 30 7 1 * *`']) assert.strictEqual(await a.suggested('Sum up\n' + line), '@Skill', line); for (const line of ['@Skill', '@\u200bSkills', '**@skills**', ' @Skill ']) assert.strictEqual(await a.suggested('Lend a crib\nA baby comes along.\n\nOffer the crib.\n' + line), '@Skill', line); for (const text of ['Say @Loops when you want one', '@Loops soon', 'Use @Skill for that', '@Skills are great', '', null]) assert.strictEqual(await a.suggested(text), '', String(text));
});
t('what somebody writes as a skill of an app is suggested to whoever runs Mench, and to nobody else but its writer; the skills of the apps are given some at a time', async () => {
  const { a } = app({ offers: true, core: true }), RUNS = { ...ME, powers: ['maychangeintents'] }, of = async me => ((await a.list(me)).skills.find(s => s.tag === 'ForGuesty') || {}).waits; assert.deepStrictEqual([await of(RUNS), await of({ id: 555 })], [[{ space: 'Guesty', name: 'Guesty', yours: true, no: undefined, self: undefined }], undefined]); assert.strictEqual((await of(HELPER))[0].yours, undefined);
  assert.deepStrictEqual(await a.some({ of: [GUESTY] }), { n: 12, cut: undefined, more: true, rows: [{ tag: 'MakeAList', name: 'Make a list', when: '', how: 'It makes one in Guesty.', apps: ['Guesty'], effect: 'changes' }] }); assert.deepStrictEqual(await a.counts(), { counts: new Map([[GUESTY, 12]]), n: 12 });
});
Promise.all(waiting).then(() => console.log('skills: ' + passed + ' passed'));
