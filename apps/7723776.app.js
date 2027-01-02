// @ts-check
// App 7723776 on mench.com: Context (@Context). All there is to know of an app, at one address. What Mench is, in full: https://mench.com/about
'use strict';
/* /@Handle.md of an app is what a program reads that is to change the app, or to work with it. After what the text of every entity says (what it is, where it stands, what stands under it) comes all that Mench holds of it, each part as far
   as whoever asks may read it:

     what it does             the intent that says so (#SeeWhatEachAppDoes)
     what it goes by          the rules, the ways and the decisions that name it by itself, whole: intents of whoever runs Mench that are a skill (@Skill)
     what AI models do there  the skills that say what using them comes to (@SkillEffects): it only reads, it changes something, or it deletes
     what it does by itself   the loops that name it
     what is open             the tasks and the steps of tasks that name it and are not done, each with how it stands (apps/3897375.js)
     what its builders said   the notes that name it (@BetweenChats)
     what changed last        the updates of Mench that changed it (apps/6287.updates.js)
     where it is asked        the addresses of this server that are its own: what its page reads, and what is done through it

   So nothing is written down about an app to have it told: whatever names it is. What is kept to a few is told to them alone, and says so, since this text is there to be handed on. */
const mench = require('../interactions'), { idsOf } = require('../born'), { MENTION } = require('../ids');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const MARKS = ['Skill', 'Loops', 'BetweenChats', 'AppPage'], EFFECTS = Object.values(require('./7748583').births('SkillEffects')), N = Number;

/** @param {{ q: Mench.Query, makers: () => Promise<any[]>, reads: (rows: any[], me: any, only?: number[] | null) => Promise<Map<string, string | null>>, names: (texts: string[]) => Promise<(text: string) => string>, split: (text: string) => { prose: string }, limited: (ids: number[]) => Promise<Set<string>>,
      saidOf: (id: number) => Promise<number>, undone: (ids: number[], me: any) => Promise<Map<number, { state: string, said?: string }>>, updates: (id: number) => Promise<{ hashtag: string, title: string, at: string }[]>, addresses: (born: string) => { reads: string[], doors: string[] } }} at
      makers: whose intents the site works by;  reads: the words of intents as this reader is told them, null where they may not open one;  names: what puts the handles of the day into texts;  saidOf: the intent that says what an app does, 0 where none does;
      undone: which of these are tasks or steps that are not done;  updates: what changed in it, the newest first;  addresses: what is asked of the server for an app, by the handle it was born with */
module.exports = ({ q, makers, reads, names, split, limited, saidOf, undone, updates, addresses }) => {
  /** The parts of the text, each a heading and what stands under it @param {{ id: number, handle: string }} u @param {any} me @param {string} where the address of the site @param {string} born @param {number[] | null} [only] what is kept to a few and may be told @returns {Promise<string[]>} */
  async function parts(u, me, where, born, only = null) {
    const at = await idsOf(q, [...MARKS, ...EFFECTS]), idOf = (/** @type {string} */ h) => N(at[h.toLowerCase()]) || 0, [skill, loops, notes, page] = MARKS.map(idOf), does$ = EFFECTS.map(idOf).filter(Boolean), marks = [skill, loops, notes, page, ...does$].filter(Boolean), deed = await saidOf(u.id).catch(() => 0);
    // what names it by itself, and not for something (@Guesty the homes): the newest first, as far as they are needed
    const rows = marks.includes(N(u.id)) ? [] : await mench.links(q, { with: { p: 'intent_in' }, entity_in: N(u.id), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE, 'p.body': mench.SOME, 'p.entity_creator': (await makers()).map(N), given: { marks } },
      `p.id, p.hashtag, p.body, p.entity_creator AS creator, (SELECT c.time FROM mench.interactions c WHERE c.id = p.version) AS at, ARRAY(SELECT DISTINCT m.entity_in FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_in = ANY(:marks::bigint[]) AND m.entity_type = ${MENTION} AND m.entity_out IS NULL AND m.intent_out IS NULL) AS marks`, 'l.id DESC', 1000);
    const told = await reads(rows, me, only), all = rows.filter((r, i) => told.get(String(r.id)) != null && rows.findIndex(x => N(x.id) === N(r.id)) === i), shut = await limited(all.map(r => N(r.id))), called = await names(all.map(r => String(told.get(String(r.id)))));
    const open = await undone(all.map(r => N(r.id)), me), is = (/** @type {any} */ r, /** @type {number[]} */ ...of) => of.some(id => id && r.marks.map(N).includes(id));
    const one = (/** @type {any} */ r) => { const [title, ...rest] = called(String(told.get(String(r.id)))).split('\n'); return { title: title.trim() || '#' + r.hashtag, words: split(rest.join('\n')).prose, to: where + '/' + r.hashtag, few: shut.has(String(r.id)), day: new Date(r.at).toISOString().slice(0, 10) }; };
    const few = (/** @type {{ few: boolean }} */ x) => (x.few ? ' (' + Sx('SayKeptToAFew36fk', "kept to a few") + ')' : ''), whole = (/** @type {any[]} */ list) => list.map(one).map(x => '### ' + x.title + few(x) + '\n\n' + (x.words ? x.words + '\n\n' : '') + x.to), line = (/** @type {any} */ x, says = '') => '- ' + x.title + (says ? ' (' + says + ')' : '') + few(x) + ': ' + x.to;
    const does = all.find(r => N(r.id) === deed), rest = all.filter(r => r !== does), runs = rest.filter(r => is(r, loops)), skilled = rest.filter(r => is(r, skill) && !runs.includes(r)).reverse(), able = skilled.filter(r => is(r, ...does$)), goesBy = skilled.filter(r => !able.includes(r)), stands = rest.filter(r => ![...goesBy, ...able, ...runs].includes(r) && open.has(N(r.id)) && !is(r, page))      /* (an intent that says what the page of an app shows names what it lists and adds, and is no work that is open on those) */, said = rest.filter(r => is(r, notes));
    const changed = await updates(N(u.id)).catch(() => []), asked = addresses(born), out = /** @type {[string, string[]][]} */ ([
      [Sx('SayWhatItDoes', "What it does"), does ? [one(does).words, one(does).to] : []],
      [Sx('SayWhatItGoesByAndWhatWasDecidedAboutIt3poq', "What it goes by, and what was decided about it"), whole(goesBy)],
      [Sx('SayWhatAIModelsDoWithIt9jsm', "What {AI models} do with it"), whole(able)],
      [Sx('SayWhatItDoesByItself', "What it does by itself"), runs.length ? [runs.map(one).map(x => line(x)).join('\n')] : []],
      [Sx('SayWhatIsOpen', "What is open"), stands.map(r => { const x = one(r), s = open.get(N(r.id)); return line(x, [s && s.state, s && s.said ? (s.said === 'yes' ? Sx('SayHasAYes7xp2', "has a yes") : Sx('SayHasANo10e7', "has a no")) : ''].filter(Boolean).join(', ')) + (x.words ? '\n  ' + x.words.replace(/\s*\n\s*/g, '\n  ') : ''); })],
      [Sx('SayWhatItsBuildersToldOneAnotherTheNewestFirst6hre', "What its builders told one another, the newest first"), said.map(one).map(x => '### ' + x.title + few(x) + '\n\n' + x.day + (x.words ? '\n\n' + x.words : '') + '\n\n' + x.to)],
      [Sx('SayWhatChangedLast', "What changed last"), changed.length ? [changed.map(c => '- ' + c.at.slice(0, 16).replace('T', ' ') + ' UTC: ' + c.title + ': ' + where + '/' + c.hashtag).join('\n')] : []],
      [Sx('SayWhereTheServerIsAsked', "Where the server is asked"), asked.reads.length + asked.doors.length ? [[...asked.reads.map(a => '- `GET /api/' + a + '`'), ...asked.doors.map(a => '- `POST /api/' + a + '`')].join('\n')] : []]]);
    return out.filter(([, list]) => list.filter(Boolean).length).map(([head, list]) => '## ' + head + '\n\n' + list.filter(Boolean).join('\n\n'));
  }
  return { parts };
};
