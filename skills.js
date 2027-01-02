// @ts-check
// https://mench.com/@7704290 Skills
// Skills: every instruction the core engine works by is a skill, an intent on Mench that references @Skill. The code holds
// none of their words. What Mench is, in full: https://mench.com/about
'use strict';
/* A skill of the core engine is a skill like any other (apps/7704290.js):
     - it references @Skill, the space it belongs to, and each entity it is about (@AIRanking, @GenieAI ...). The space is
       @MENCH, the platform itself: that is what tells it from the skills Genie answers a space's guests by
     - its title says its intention; the lines under it, up to the first empty one, say when it applies; the rest is what it
       says. Only the rest is told to a model. A line that begins with a reference wires the intent, and is told to nobody
     - it is found by the hashtag it was born with, which never changes; it may be given another
     - it is changed by its writer or whoever may change any intent (rights.js), as any intent is, and the site does as it says from then on
     - one that is only proposed references @ProposedSkill in place of @Skill, as any suggested skill does. It is there to be read and changed, it waits among those of Skills that wait for a yes, and nobody goes by it, by whatever
       name the code reads it. With the yes of whoever runs the platform it is a skill like the others (adopted, apps/7704290.js)

   What a skill may hold beside words
     {{member}}                          a value the code fills in each time. A line that holds an empty one alone is left out
     {{if files}} ... {{end}}            said only where there is one; {{if not files}}, and {{else}} for the other case
     {{each parts}} ... {{end}}          said once for each of a list, whose own values stand inside it
     a line of three dashes              above it what the model is told it is to do, below it what it is shown (both)
     name: words                         a skill may be a list of short sayings, each found by its name (line). One that says what an AI
                                         model may do has such a line for each thing it is given, under what it does (action)
     a few words @Entity: words          ...or of words that each stand for an entity: `kinds` are the few words its lines begin with (entitiesOf)
     - @Number = @One − @Other           how a number is worked out from others, each an entity (sums.js). `sums` says which numbers the code asks for, and for each the ones it knows, so a line can name any of them and no other. Whoever
                                         changes such a line changes that number from then on. Of what was settled before, a number is asked for as it was worked out then (`at`)

   What the code says of a skill is only what it has to hold for the code to work (`reads`, beside the code that reads it):
   the values it fills in, and the names it looks for in the reply. A change that loses one of them is refused where it is
   made (refusal, handed to publish.js), and should one reach Mench some other way the newest version that does hold
   them is read in its place, and said in the log and in Mench Tests.

   Kept in memory (`held`), all of them read in one question at a start, and again as soon as one of them, or an entity or an intent one names,
   is written about, whoever wrote it (`touched`, which the pulse tells: apps/4341.pulse.js). Whoever changed one on this site waits for that reading
   (`changed`); nobody else waits for any but the first. Should anything ever not have been told, they are read again every five minutes (EVERY).

   A skill a new part of the code needs is written once by the server from tray.js, in the name given there: the site's own
   until its owner has read it. The tray is emptied once Mench holds it: see that file. */
const mench = require('./interactions');
const Sx = require('./say');                                  // what the server says in its own words: each text an entity on Mench
const tray = require('./tray');                                // the ones Mench is still to be given
const terms = require('./apps/7780728');                              // the words a text takes from entities: { space }
const born = require('./born'), { nearly } = require('./registry');
const sums = require('./sums');                                // how a number is worked out from others, as a line says it
const Mench = require('./engine/mench');                        // the grammar: which words of a text are references

const { INTENT, MENTION, ENTITY, LISTED_INTENT: LISTED } = require('./ids');
const N = Number, EVERY = 300000, RESTS = 20;
const OF = ['Skill', 'MENCH'], ASKS = 'ProposedSkill';          // what every skill of the core engine references: the app's own entity, and the space it belongs to; and what stands in place of the first while it waits for a yes

/* ---------- a skill as a template: pure ---------- */
const TAG = /\{\{\s*([^{}]*?)\s*\}\}/g, NAME = /^[A-Za-z][A-Za-z0-9 _-]*$/;
const CONTROL = /^[ \t]*(\{\{\s*(?:if\b[^{}]*|else|end|each\b[^{}]*)\}\})[ \t]*(?:\n|$)/gm;      // a tag alone on its line takes the line with it
const HOLD = '\u0001', SHUT = '\u0002', NOTHING = '\u0003';      // a value's place while the words around it are laid out, and the place of an empty one
/**
 * The words of an intent read into what is to be said: { nodes, names, lists, error }
 * @param {string} words
 */
function compile(words) {
  const src = String(words || '').replace(CONTROL, '$1'), root = [], stack = [{ to: root, kind: '' }], names = new Set(), lists = new Set();
  let at = 0, error = '';
  const top = () => stack[stack.length - 1];
  for (const m of src.matchAll(TAG)) {
    if (m.index > at) top().to.push({ text: src.slice(at, m.index) });
    at = m.index + m[0].length;
    const say = m[1], cond = /^if\s+(not\s+)?(.+)$/.exec(say), each = /^each\s+(.+)$/.exec(say);
    if (cond) { const node = { when: cond[2].trim(), not: !!cond[1], yes: [], no: [], at: m.index, inline: false }; names.add(node.when); top().to.push(node); stack.push({ to: node.yes, kind: 'if', node }); }
    else if (each) { const node = { each: each[1].trim(), of: [] }; lists.add(node.each); top().to.push(node); stack.push({ to: node.of, kind: 'each', node }); }
    else if (say === 'else') { const s = top(); if (s.kind !== 'if' || s.other) { error = error || 'else'; continue; } s.other = true; s.to = s.node.no; }
    else if (say === 'end') { if (stack.length < 2) { error = error || 'end'; continue; } const s = stack.pop(); if (s.kind === 'if') s.node.inline = !src.slice(s.node.at, m.index).includes('\n'); }
    else if (NAME.test(say)) { names.add(say); top().to.push({ value: say }); }
    else error = error || say || '{{}}';
  }
  if (at < src.length) root.push({ text: src.slice(at) });
  if (stack.length > 1) error = error || 'end';
  return { nodes: root, names, lists, error };
}
const has = v => Array.isArray(v) ? v.length > 0 : v === undefined || v === null || v === false || v === '' || v === 0 ? false : true;
// What a skill says with these values. Blank lines that what was left out leaves behind are closed up; a value is said as it came.
function render(nodes, values) {
  const kept = [];
  const walk = (list, scope) => list.map(n => {
    if (n.text !== undefined) return n.text;
    if (n.value !== undefined) { const v = scope[n.value], s = v === undefined || v === null || v === false ? '' : String(v); if (s === '') return NOTHING; kept.push(s); return HOLD + (kept.length - 1) + SHUT; }
    if (n.when !== undefined) { const said = walk(has(scope[n.when]) !== n.not ? n.yes : n.no, scope); return said === '' && n.inline ? NOTHING : said; }
    return (Array.isArray(scope[n.each]) ? scope[n.each] : []).map(item => walk(n.of, { ...scope, ...item })).join('');
  }).join('');
  const laid = walk(nodes, values || {}).replace(new RegExp('^[ \\t]*(?:' + NOTHING + '[ \\t]*)+(?:\\n|$)', 'gm'), '').replace(new RegExp(NOTHING, 'g'), '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\s+$/g, '');
  return laid.replace(new RegExp(HOLD + '(\\d+)' + SHUT, 'g'), (m, i) => kept[N(i)]);
}
const list = v => (Array.isArray(v) ? v : String(v || '').split(/\s*,\s*/)).map(s => s.trim()).filter(Boolean);
// The short sayings of a skill, each by its name: Map(name → its words). A line that begins deeper than the one above it belongs to that one.
function sayings(words) {
  const out = new Map(); let last = null;
  for (const l of String(words || '').split('\n')) {
    const m = /^([ \t]*)([A-Za-z0-9][A-Za-z0-9 _.?-]{0,60}?):[ \t]+(.+)$/.exec(l); if (!m) { if (last && /^[ \t]+\S/.test(l)) last.words += '\n' + l.trim(); continue; }
    if (m[1].length && last) { last.takes.set(m[2].trim(), m[3].trim()); continue; }
    last = { words: m[3].trim(), takes: new Map() }; out.set(m[2].trim().toLowerCase(), last);
  }
  return out;
}
// Its lines that each stand for an entity: [{ kind: the words before it, handle, words }], in their order
const entitiesOf = words => [...String(words || '').matchAll(/^[ \t]*([A-Za-z][^@#:\n]*?)[ \t]+@([A-Za-z0-9_]+):[ \t]+(.+)$/gm)].map(m => ({ kind: m[1].replace(/\s+/g, ' ').toLowerCase(), handle: m[2], words: m[3].trim() }));
/**
 * What is wrong with these words as this skill, in a few words for whoever changed them, or '' where nothing is
 * @param {{ needs: string[], may: string[], lists: Record<string, string[]>, spare?: Set<string>, holds: string[], lines: Record<string, string[]>, kinds?: string[], sums?: Record<string, { key: string, of: string[] }>, spared?: boolean, both: boolean }} spec
 * @param {string} words
 * @param {(handle: string) => string} [first] the handle an entity in them was born with, by the one it goes by there (both in lower case)
 */
function wrong(spec, words, first = h => h) {
  const t = String(words || '');
  if (!t.trim()) return Sx('SayItSaysNothingAfterItsFirstEmptyLine89y8', "it says nothing after its first empty line");
  const c = compile(t);
  if (c.error) return c.error === 'end' || c.error === 'else' ? Sx('SayAnAndItsDoNotMatch4re2', "an {} and its {} do not match", '{{if}}', '{{end}}') : Sx('SayIsNotSomethingMenchCanRead59ze', "{} is not something {Mench} can read", '{{' + c.error + '}}');
  const known = new Set([...spec.needs, ...spec.may, ...Object.keys(spec.lists).map(n => n.split('.').pop()), ...[...Object.values(spec.lists), ...Object.values(spec.lines)].flat().map(v => v.replace(/\?$/, ''))]);
  const said = Object.keys(spec.lines).length ? sayings(t) : null, spare = new Set([...(said || [])].filter(([n]) => !Object.hasOwn(spec.lines, n)).flatMap(([, l]) => [...compile(l.words).names]));      // (a saying the code no longer reads says what it likes)
  for (const n of c.names) if (!known.has(n) && !spare.has(n)) return Sx('SayIsNothingMenchFillsInHere6mut', "{} is nothing {Mench} fills in here", '{{' + n + '}}');
  const lists = new Map(Object.entries(spec.lists).map(([n, of]) => [n.split('.').pop(), of]));      // a list inside another is declared as actions.takes
  for (const n of c.lists) if (!lists.has(n)) return Sx('SayIsNoListOfThisSkill4ytw', "{} is no list of this {skill}", '{{each ' + n + '}}');
  for (const n of spec.needs) if (!c.names.has(n)) return Sx('SayItHasToKeep6lys', "it has to keep {}", '{{' + n + '}}');
  for (const [n, of] of lists) if (!c.lists.has(n)) { if (spec.spare && spec.spare.has(n)) continue; return Sx('SayItHasToKeep6lys', "it has to keep {}", '{{each ' + n + '}}'); } else for (const v of of) if (!v.endsWith('?') && !c.names.has(v)) return Sx('SayItHasToKeep6lys', "it has to keep {}", '{{' + v + '}}');
  for (const h of spec.holds) if (!t.includes(h)) return Sx('SayItHasToKeepWhichTheReplyIsReadBy114g', "it has to keep {}, which the {reply} is read by", h);
  if (spec.both && !/^-{3,}[ \t]*$/m.test(t)) return Sx('SayItHasToKeepTheLineOfThreeDashesBetweenWhatIs9tc1', "it has to keep the line of three dashes between what is told and what is shown");
  if (said) for (const [n, of] of Object.entries(spec.lines)) { const l = said.get(n); if (!l) return Sx('SayItHasToKeepTheLineThatBeginsWith42kd', "it has to keep the line that begins with \"{}:\"", n); for (const v of of) if (!v.endsWith('?') && !compile(l.words).names.has(v)) return Sx('SayTheLineHasToKeep06g6', "the line \"{}\" has to keep {}", n, '{{' + v + '}}'); }
  for (const k of spec.kinds || []) if (!entitiesOf(t).some(l => l.kind === k)) return Sx('SayItHasToKeepTheLineThatBeginsWith42kd', "it has to keep the line that begins with \"{}:\"", k + ' @\u2026');
  const now = (/** @type {string} */ h) => '@' + (state.today.get(h.toLowerCase()) || h);
  for (const [n, s] of Object.entries(spec.sums || {})) {
    const l = sums.linesOf(t).find(x => first(x.of) === n); if (!l) return Sx('SayItHasToKeepTheLineThatSaysHowIsWorkedOutSuch1ujj', "it has to keep the line that says how {} is worked out, such as \"- {} = {}\"", now(s.key), now(s.key), now(s.of[0]));
    const is = sums.read(l.words), odd = [...is.names].find(h => !s.of.some(k => k.toLowerCase() === first(h))); if (is.error) return Sx('SayInTheLineOfThisIsNotUnderstood2wh2', "in the line of {} this is not understood: {}", now(s.key), is.error);
    if (odd || !is.names.size) return Sx('SayTheLineOfCanNameAndNothingElse3ctw', "the line of {} can name {}, and nothing else", now(s.key), s.of.map(now).join(', '));
  }
  return '';
}

/* ---------- the skills the code reads ---------- */
const declared = new Map();                                  // the hashtag a skill was born with (lower case) → what it has to hold
const held = new Map();                                      // the same → the skill as it was last read
const abouts = new Map();                                    // an entity's id → the skill that is about it, of those no code reads by name
const clean = v => String(v ?? '').replace(/[\u200b\u2060]/g, '');      // a sign kept from being a reference by a character nobody sees is told as the sign alone
class Missing extends Error {}
const made = (words, more = {}) => { const t = clean(words).replace(/\r/g, ''), parts = t.split(/^-{3,}[ \t]*(?:\n|$)/m); return { words: t, whole: compile(t), told: compile(parts[0]), shown: compile(parts.slice(1).join('')), said: null, ...more }; };
const keep = (key, words, more) => { held.set(key, made(words, more)); };
// The skill of that name. One Mench does not hold yet (the first minute of a server that needs a new one) is read from tray.js, but for what is only proposed there
const waiting = k => { const n = tray.skills.find(x => x.key.toLowerCase() === k && !x.waits); if (n) keep(k, terms.plain(String(n.words)).trim().replace(/@@(?=[A-Za-z0-9_])/g, '@'), { id: 0, hashtag: n.key, title: terms.plain(n.title), names: (n.refs || []).map(h => ({ id: 0, born: h.toLowerCase() })) }); else if (process.env.MENCH_DEV && lined(k) && sumsThen()[(declared.get(k) || {}).key]) keep(k, sumsThen()[declared.get(k).key], { id: 0, hashtag: declared.get(k).key }); return held.get(k); };      // (a copy to develop on may be older than a sum: it is worked out as it was on the day it was written)
const sumsThen = () => require('./sums.test.json'), lined = (/** @type {string} */ k) => Object.keys((declared.get(k) || {}).sums || {}).length > 0;
const of = key => { const k = String(key).toLowerCase(), h = held.get(k) || waiting(k); if (!h) throw new Missing('the skill #' + key + ' is not in memory: Mench does not hold it, or it was not read yet'); return h; };
const linesOf = h => h.said || (h.said = sayings(h.words));

/**
 * Says which skills a file reads, and hands back the ways to read them. Written beside the code that reads them:
 *   const skill = require('./skills').reads({ ReviewAnAnswer: { needs: 'answer, by' } });
 *   skill('ReviewAnAnswer', { answer: 'ThatAnswer', by: 'Claude' })
 * A list a skill may leave out is declared with a ? after its name, as a value of a list is. One the site does without where somebody removes it
 * from Mench, such as an action of an AI model, is `spared`.
 * `sums`: each number it works out, by the handle its entity was born with, and those the code knows for it.
 * @param {Record<string, { needs?: string, may?: string, lists?: Record<string, string>, holds?: string[], lines?: Record<string, string>, kinds?: string[], sums?: Record<string, string>, spared?: boolean, both?: boolean, act?: boolean }>} specs
 */
function reads(specs) {
  const more = Object.keys(specs).some(k => !declared.has(k.toLowerCase()));
  for (const [key, s] of Object.entries(specs)) {
    const said = Object.entries(s.lists || {}).map(([k, v]) => ({ n: k.replace(/\?$/, ''), k, v })), lists = Object.fromEntries(said.map(x => [x.n, list(x.v)])), spare = new Set(said.filter(x => x.n !== x.k).map(x => x.n.split('.').pop() || '')), lines = Object.fromEntries(Object.entries(s.lines || {}).map(([k, v]) => [k.toLowerCase(), list(v)]));
    declared.set(key.toLowerCase(), { key, needs: list(s.needs), may: list(s.may), lists, spare, holds: s.holds || [], lines, kinds: s.kinds || [], sums: Object.fromEntries(Object.entries(s.sums || {}).map(([k, v]) => [k.toLowerCase(), { key: k, of: list(v) }])), spared: !!s.spared, both: !!s.both, act: !!s.act });
  }
  if (more && state.ask) late();      // declared after the first reading, as the actions of a connector that is described on Mench are: read at once, and not with the next turn
  return say;
}
/** What an AI model may do through an app (apps/5699954.js), each told by a skill of its own (`is`: the hashtag it was born with): what it does, then a line for each thing it
 *  is given, and which app it is of, which is what it references (say.names). The line of what it has to be given stays; one whose skill is removed is not offered. @template {{ is: string, takes: string[] }} A @param {A[]} acts @param {string} [may] the values its words may hold @returns {A[]} */
const actions = (acts, may = '') => { reads(Object.fromEntries(acts.map(a => [a.is, { may, spared: true, act: true, lines: Object.fromEntries(a.takes.filter(t => !t.endsWith('?')).map(t => [t, ''])) }]))); return acts; };
/** what a skill says with these values @param {string} key @param {Record<string, any>} [values] */
function say(key, values) { return render(of(key).whole.nodes, values); }
/** what it tells and what it shows, apart: the two sides of its line of dashes @param {string} key @param {Record<string, any>} [values] */
say.both = (key, values) => { const h = of(key); return { system: render(h.told.nodes, values), text: render(h.shown.nodes, values) }; };
/** one of its short sayings, by its name ('' where the skill has no such line) @param {string} key @param {string} name @param {Record<string, any>} [values] */
say.line = (key, name, values) => { const l = linesOf(of(key)).get(String(name).toLowerCase()); return l ? render(compile(l.words).nodes, values) : ''; };
/** the things it lists, each with what it takes: Map(name → { words, takes: Map }) @param {string} key @param {Record<string, any>} [values] */
say.entries = (key, values) => new Map([...linesOf(of(key))].map(([k, l]) => [k, { words: render(compile(l.words).nodes, values), takes: new Map([...l.takes].map(([p, w]) => [p.replace(/\?$/, ''), render(compile(w).nodes, values)])) }]));
/** an action of an AI model, told by a skill of its own: { words: what it does, takes: Map(a thing it is given → what that means) } @param {string} key @param {string[]} takes the names of what it is given @param {Record<string, any>} [values] */
say.action = (key, takes, values) => { const names = new Set(takes.map(t => t.replace(/\?$/, ''))), said = render(of(key).told.nodes, values).split('\n').map(l => ({ l, m: /^[ \t]*([a-z0-9_]+):[ \t]+(.+)$/.exec(l) })), its = x => !!x.m && names.has(x.m[1]);
  return { words: said.filter(x => !its(x)).map(x => x.l).join('\n').trim(), takes: new Map(said.filter(its).map(x => /** @type {[string, string]} */ ([x.m ? x.m[1] : '', x.m ? x.m[2] : '']))) }; };
/** the entities an action's skill references, each by itself, besides what every skill does: [{ id, born }], `born` in small letters @param {string} key @returns {{ id: number, born: string }[]} */
say.names = key => of(key).names || [];
/** what the skill that references this entity says ('' where none does): how an entity placed in a list, such as an option of
 *  AI Edit, brings its own instruction with it, with nothing said of it in the code @param {number} id @param {Record<string, any>} [values] */
say.about = (id, values) => { const h = abouts.get(N(id)); return h ? render(h.whole.nodes, values) : ''; };
/** ...and the names of the values it says, so that what takes a reading is read only where it is told @param {number} id */
say.asks = id => { const h = abouts.get(N(id)); return h ? h.whole.names : new Set(); };
/** the entities its lines stand for: [{ kind, words, id, name, born }], each as Mench calls it now; none while Mench does not hold the skill yet @param {string} key */
say.entities = key => { const h = of(key); return h.refs ? h.entities || (h.entities = entitiesOf(h.words).map(l => ({ kind: l.kind, words: l.words, ...(h.refs.get(l.handle.toLowerCase()) || {}) })).filter(l => l.id)) : []; };
/* A number worked out as its line says (sums.js). `values`: by the handles their entities were born with. `at`: a moment in milliseconds, for what was settled before: the line as it stood then */
const sumOf = (/** @type {string} */ key, /** @type {string} */ what, /** @type {{ at?: number }} */ { at: when = 0 } = {}) => {
  const h = of(key), b = what.toLowerCase(), v = when && h.were && h.were.length ? h.were.find((/** @type {any} */ w) => w.at <= when) || h.were[h.were.length - 1] : h, first = (/** @type {string} */ x) => String(((h.refs && h.refs.get(x)) || {}).born || x).toLowerCase(); v.sums = v.sums || new Map();
  if (!v.sums.has(b)) { const l = sums.linesOf(v.words).find(x => first(x.of) === b); v.sums.set(b, sums.read(l ? l.words.replace(/@([A-Za-z0-9_]+)/g, (m, x) => '@' + first(x.toLowerCase())) : '')); } return v.sums.get(b);
};
const given = (/** @type {Record<string, any>} */ values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [k.toLowerCase(), v])), calledIn = (/** @type {string} */ key) => { const h = of(key); return h.called || (h.called = new Map([...Object.values((declared.get(key.toLowerCase()) || { sums: {} }).sums).flatMap(s => [s.key, ...s.of]).map(k => /** @type {[string, string]} */ ([k.toLowerCase(), k])), ...[...(h.refs || new Map()).values()].map(r => /** @type {[string, string]} */ ([String(r.born).toLowerCase(), r.name]))])); };
/** the number, or null where one it needs is not known @param {string} key @param {string} what @param {Record<string, any>} values @param {{ at?: number }} [when] @returns {number | null} */
say.sum = (key, what, values, when) => sums.of(sumOf(key, what, when), given(values));
/** what it adds and takes away: [{ says: in words, of: the one number it is, where it is one by itself, value }] @param {string} key @param {string} what @param {Record<string, any>} values @param {{ at?: number }} [when] */
say.parts = (key, what, values, when) => { const called = calledIn(key); return sums.parts(sumOf(key, what, when), given(values)).map(p => ({ says: sums.said(p.node, h => called.get(h) || h), of: p.node.name, value: p.value })); };
/** the line in words, by what its numbers are called today @param {string} key @param {string} what */
say.formula = (key, what) => { const called = calledIn(key); return sums.said(sumOf(key, what), h => called.get(h) || h); };
/** the line with its numbers in it, each as `how(the handle it was born with, in lower case, the number)` writes it; '' leaves one out @param {string} key @param {string} what @param {Record<string, any>} values @param {(name: string, value: number) => string} how @param {{ at?: number }} [when] */
say.worked = (key, what, values, how, when) => { const s = sumOf(key, what, when), v = given(values), way = sums.wayOf(s, v); return way ? sums.said(way, h => how(h, N(v[h]))) : ''; };
/** the skill as it was last read: another one from the moment it is read anew @param {string} key */
say.held = key => { const h = of(key); return h.refs || h; };
/** is it here to be read? @param {string} key */
say.has = key => { const k = String(key).toLowerCase(); return !!(held.get(k) || waiting(k)); };

/* ---------- Mench ---------- */
// What a skill says, from its lines: what follows the first empty line after its title. Its title and when it applies are for
// whoever reads the intent, and a line that begins with a reference (`wires`) is Mench's.
function saysOf(lines, wires) {
  const own = lines.filter(l => !wires(l)), at = own.findIndex(l => l.trim()), gap = own.findIndex((l, i) => i > at && !l.trim());
  return at < 0 || gap < 0 ? '' : own.slice(gap + 1).join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
}
const WIRE = /^[ \t]*[-+!?:;.,|=_~^*]?[@#]\d+(?![A-Za-z0-9])/;      // as Mench keeps a line that begins with a reference: by id
// ...from its words as Mench keeps them. `named` puts the names back in the references inside a line
const told = (body, named = /** @param {string} t */ t => t) => clean(named(saysOf(String(body || '').replace(/\r/g, '').split('\n'), l => WIRE.test(l))));
const ids = new Map();                                       // a skill's id, by the hashtag it was born with: found once, it never changes
const state = { at: 0, took: 0, busy: null, timer: null, late: null, rests: null, troubles: new Map(), all: new Set(), about: new Set(), ask: null, of: [], idea: 0, waits: new Set(), today: new Map(), born: new Map() };      // today: what the numbers of its sums are called now, by the handles they were born with; born: those, by id; waits: the intents that are only proposed

/**
 * Reads every skill the code uses, in two questions: the intents, and the names of what they reference. The ids are found once.
 * @param {{ q: Mench.Query, pub: any, by?: () => Promise<number[]>, log?: (line: string) => void }} at
 */
async function read({ q, pub, by = async () => [], log = () => {} }) {
  const began = Date.now(), want = [...declared.keys()], lost = want.filter(k => !ids.has(k)), mine = new Set((await by()).map(N));
  if (!state.of.length) { const at = await born.idsOf(q, [...OF, ASKS]); state.of = OF.map(h => N(at[h.toLowerCase()]) || 0).filter(Boolean); state.idea = N(at[ASKS.toLowerCase()]) || 0; if (state.of.length < OF.length) state.of = []; }
  if (lost.length) for (const r of await q(`SELECT substr(n.line, 2) AS born, c.id, c.entity_creator AS creator FROM ${born.WRITTEN('$1')} WHERE c.entity_type = ${INTENT} AND c.intent_in = c.id AND c.replaces IS NULL ORDER BY c.id`, [lost.map(k => '#' + k)])) {
    // only what one of those wrote (`by`: the site itself, and whoever may change any intent) is an instruction of the site's: an intent of that name by anybody else is theirs
    if (!ids.has(r.born) && mine.has(N(r.creator))) ids.set(r.born, N(r.id));
  }
  // every skill of the core engine: the ones the code reads by name, and any other one of those wrote that references what they all reference
  const byId = new Map(want.filter(k => ids.has(k)).map(k => [ids.get(k), k])), troubles = new Map(), said = [], WHAT = 'p.id, p.hashtag, p.version, p.body, p.entity_creator AS creator';
  const names$ = (/** @type {number} */ id) => ({ entity_in: id, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE }), [all, ...more] = state.of;
  const core = await mench.several(q, [['intents', { id: [...byId.keys()] }, WHAT], ...(all ? [/** @type {any} */ (['links', { ...names$(all), with: { p: 'intent_in', ...Object.fromEntries(more.map((id, i) => ['l' + (i + 2), { ...names$(id), on: { intent_in: 'intent_in' } }])) } }, WHAT])] : [])], 'id');
  const rows = [...new Map(core.map(r => [N(r.id), r])).values()], names = await pub.lookup(q, rows.map(r => r.body), []);
  const asks = state.idea && state.of.length ? await mench.links(q, { entity_in: state.idea, entity_type: MENTION, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = :space AND k.entity_out IS NULL AND k.intent_out IS NULL)', given: { space: state.of[1] } }, 'DISTINCT l.intent_in AS id') : []; state.waits = new Set(asks.map(r => N(r.id)));
  // of a skill whose lines stand for entities: what each of them is called today, and the handle it was born with
  const some = [...byId].filter(([, k]) => declared.get(k).kinds.length || lined(k)).map(([id]) => id), refs = new Map(), what = `u.id, u.handle, u.name, ${born.BORN('u')} AS born`, first = (/** @type {string} */ h) => String((refs.get(h) || {}).born || h).toLowerCase();
  const stand = (/** @type {any[]} */ us) => { for (const u of us) refs.set(String(u.handle).toLowerCase(), { id: N(u.id), name: u.name || u.handle, born: u.born }); }; if (some.length) stand(await mench.links(q, { with: { u: 'entity_in' }, intent_in: some, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE }, what));
  const counted = [...new Set([...declared.values()].flatMap(s => Object.values(s.sums).flatMap(x => [x.key, ...x.of])))]; if (counted.length) { const at = await born.idsOf(q, counted), is = await mench.entities(q, { id: Object.values(at).map(N).filter(Boolean) }, 'id, handle'), by = new Map(is.map(u => [N(u.id), u.handle])); for (const [h, id] of Object.entries(at)) if (by.has(N(id))) { state.today.set(h.toLowerCase(), by.get(N(id))); state.born.set(N(id), h.toLowerCase()); } }
  // of one that says what an AI model may do: which entities it references by itself
  const acts = [...byId].filter(([, k]) => declared.get(k).act).map(([id]) => id), about = new Map(acts.map(id => [id, []]));
  if (acts.length) for (const l of await mench.links(q, { with: { u: 'entity_in' }, intent_in: acts, entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.NONE }, `l.intent_in, u.id, ${born.BORN('u')} AS born`)) if (!state.of.includes(N(l.id))) about.get(N(l.intent_in)).push({ id: N(l.id), born: String(l.born || '').toLowerCase() });
  for (const [id, key] of byId) {
    const spec = declared.get(key), row = rows.find(r => N(r.id) === id), had = held.get(key);
    if (row ? state.waits.has(id) : spec.spared) { held.delete(key); continue; }      // somebody took it away, or it waits for a yes: what it tells is not offered
    let words = row ? told(row.body, t => pub.named(t, names)) : '', bad = row ? wrong(spec, words, first) : Sx('SayItWasRemoved9pfe', "it was removed"), version = row ? N(row.version) : 0, were = lined(key) && had && had.version === version ? had.were : undefined;
    if (row && lined(key) && !were) were = await before(q, pub, id, spec, stand, first, what);

    if (bad) {                                               // the newest version that holds what the code needs, read in its place
      troubles.set(key, bad); words = '';
      for (const v of await mench.interactions(q, { intent_in: id, entity_type: INTENT, entity_in: mench.NONE, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'id, value', 'id DESC', 40)) {
        const body = String(v.value).split('\n').slice(1).join('\n'), t = told(body, x => pub.named(x, names)); if (wrong(spec, t, first)) continue;
        const nm = await pub.lookup(q, [body], []), whom = spec.kinds.length || lined(key) ? [...new Set([...body.matchAll(/@(\d+)/g)].map(m => N(m[1])))] : []; words = told(body, x => pub.named(x, nm)); version = N(v.id);
        if (whom.length) stand(await mench.entities(q, { id: whom }, what)); break;      // (its lines may stand for entities the words of today no longer name)
      }
      if (!words) { if (!had && state.troubles.get(key) !== bad) log('#' + spec.key + ' cannot be read: ' + bad); continue; }
    }
    const more = { title: row ? pub.named(String(row.body).split('\n')[0], names).trim() : had && had.title, ...(spec.kinds.length || lined(key) ? { refs, entities: null } : {}), ...(lined(key) ? { were, called: null, sums: null } : {}), ...(spec.act ? { names: about.get(id) } : {}) };      // title: what the intent is called
    if (!had || had.words !== clean(words)) { if (had) said.push(spec.key); keep(key, words, { id, hashtag: row ? row.hashtag : spec.key, version, ...more }); }
    else Object.assign(had, { id, hashtag: row ? row.hashtag : had.hashtag, version, ...more });
  }
  // the others, by the entities each is about: the first line of each its reference stands on, as the intent has it. One that somebody else offered counts once one of those said yes to it as it stands (apps/7704290.js)
  const list = N((await born.idsOf(q, ['ApprovedSkills'])).approvedskills) || 0, agreed = new Set(list && state.of.length ? (await mench.links(q, { entity_type: LISTED, entity_out: list, entity_in: state.of[1] }, 'l.intent_in, l.num, l.entity_creator AS creator')).filter(l => mine.has(N(l.creator))).map(l => l.intent_in + ':' + l.num) : []);
  const others = rows.filter(r => !byId.has(N(r.id)) && (mine.has(N(r.creator)) || agreed.has(r.id + ':' + r.version))), found = new Map();
  for (const r of others) {
    const words = told(r.body, t => pub.named(t, names)); if (!words || compile(words).error) continue;
    const h = made(words, { id: N(r.id), hashtag: r.hashtag, version: N(r.version) });
    for (const m of String(r.body).matchAll(/^[ \t]*@(\d+)[ \t]*$/gm)) if (!state.of.includes(N(m[1])) && !found.has(N(m[1]))) found.set(N(m[1]), h);
  }
  abouts.clear(); for (const [id, h] of found) abouts.set(id, h);
  for (const [k, why] of troubles) if (state.troubles.get(k) !== why) log('#' + declared.get(k).key + ' is read as it was before its last change: ' + why);
  state.troubles = troubles; state.at = Date.now(); state.took = state.at - began; state.all = new Set([...ids.values(), ...others.map(r => N(r.id))]);
  state.about = new Set([...state.all, ...state.waits, ...state.of.slice(0, 1), state.idea, list, ...rows.flatMap(r => (String(r.body).match(/[@#]\d+/g) || []).map(x => N(x.slice(1)))).filter(id => id !== state.of[1])]);      // (not the space itself, in whose name the site writes all that it does)
  if (said.length) log('read again, and said as Mench has them now: ' + said.map(k => '#' + k).join(', '));
  return { of: want.length, held: want.filter(k => held.has(k)).length, more: others.length, missing: want.filter(lacks).map(k => declared.get(k).key), changed: said };
}
// What a sum said before, as far as it could be worked out: [{ at: since when, words }], the newest first
async function before(/** @type {Mench.Query} */ q, /** @type {any} */ pub, /** @type {number} */ id, /** @type {any} */ spec, /** @type {(us: any[]) => void} */ stand, /** @type {(h: string) => string} */ first, /** @type {string} */ what) {
  const all = (await mench.interactions(q, { intent_in: id, entity_type: INTENT, entity_in: mench.NONE, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'id, value, time', 'id DESC', 60)).map(v => ({ at: N(new Date(v.time)), body: String(v.value).split('\n').slice(1).join('\n') })), nm = await pub.lookup(q, all.map(v => v.body), []);
  const whom = [...new Set(all.flatMap(v => [...v.body.matchAll(/@(\d+)/g)].map(m => N(m[1]))))]; if (whom.length) stand(await mench.entities(q, { id: whom }, what));
  return all.map(v => ({ at: v.at, words: told(v.body, t => pub.named(t, nm)) })).filter(v => !wrong(spec, v.words, first));
}
// One reading at a time: whoever asks while one is under way is handed that one
const again = () => state.busy || (state.busy = Promise.resolve().then(() => state.ask()).finally(() => { state.busy = null; }));
// ...and one that began before what is asked for was there is followed by another
const anew = async () => { if (state.busy) await state.busy.catch(() => {}); await again(); };
const late = () => { state.late = state.late || setImmediate(() => { state.late = null; anew().catch(() => {}); }); };
/** Read now, then every five minutes in the background. @param {Parameters<typeof read>[0] & { every?: number }} at */
async function start({ every = EVERY, ...at }) {
  state.ask = () => read(at);
  const got = await again();
  if (state.timer) clearInterval(state.timer);
  state.timer = setInterval(() => { again().catch(e => (at.log || (() => {}))('not read again: ' + String(e && e.message).slice(0, 160))); }, every);
  if (state.timer.unref) state.timer.unref();
  return got;
}
/** Something was written about these, whoever wrote it (null: about anything). Where a skill is among them, or what one names, all are read again: at once, and a while after the last reading
    where that was only now @param {number[] | null} ids */
const touched = ids => {
  if (!state.ask || (ids && !ids.some(id => state.about.has(N(id))))) return;
  const rest = state.at + state.took * RESTS - Date.now(); if (rest <= 0) return late(); if (state.rests) return;
  state.rests = setTimeout(() => { state.rests = null; late(); }, rest); if (state.rests.unref) state.rests.unref();
};
/** An intent was changed on this site: where it is one of these skills, all are read again at once. @param {number} id */
const changed = async id => { if (state.ask && state.all.has(N(id))) await anew(); };
/** the hashtag a skill goes by today, by the one it was born with @param {string} key @returns {string} */
const at = key => (held.get(String(key).toLowerCase()) || {}).hashtag || key;
/** the number of the words it is read by today: what was asked by others before is older than that @param {string} key */
const version = key => N((held.get(String(key).toLowerCase()) || {}).version) || 0;
/** is this intent a skill of the core engine? @param {number} id */
const isCore = id => state.all.has(N(id));
/** every skill of the core engine, by id */
const all = () => [...state.all];
/** the intents that are only proposed as skills of the core engine, by id: no model is told them before a yes (apps/7723776.context.js) */
const proposed = () => [...state.waits];
/** the skills whose lines each stand for an entity, by id: such a line only names it, and says nothing of it (apps/7723776.context.js) */
const tables = () => [...ids].filter(([k]) => ((declared.get(k) || {}).kinds || []).length).map(([, id]) => id);
/** ...and one the code reads by name, which the site cannot do without? @param {number} id */
const needed = id => [...ids].some(([k, i]) => i === N(id) && declared.has(k));
/** Why this change to a skill the site works by is not taken, or '' @param {number} id @param {{ lines: { raw: string, structural?: boolean }[], refs?: any[] }} parsed the new words, as publish.js reads them */
function refusal(id, parsed) {
  const key = [...ids].find(([, i]) => i === N(id)); if (!key || !declared.has(key[0])) return '';
  const wires = new Set(parsed.lines.filter(l => l.structural).map(l => l.raw)), typed = new Map((parsed.refs || []).filter(r => r.sign === '@' && r.node).map(r => [String(r.name || r.node.handle).toLowerCase(), state.born.get(N(r.node.id)) || ''])), why = wrong(declared.get(key[0]), clean(saysOf(parsed.lines.map(l => l.raw), l => wires.has(l))), h => typed.get(h) ?? h);
  return why ? Sx('SayTheSiteWorksByThisSkillSoThisChangeWasNotTak63cr', "The {site} works by this {skill}, so this change was not taken: {}", why) : '';
}
// (one that was taken away is not missing, and neither is one that is only proposed: it waits for a yes, on Mench or, in the moment before the first start writes it there, in the tray)
const asks = (/** @type {string} */ k) => (ids.has(k) ? state.waits.has(N(ids.get(k))) : tray.skills.some(x => !!x.waits && x.key.toLowerCase() === k)), lacks = (/** @type {string} */ k) => !held.has(k) && !asks(k) && !(declared.get(k).spared && ids.has(k));
const health = () => ({ at: state.at, of: declared.size, held: held.size, missing: [...declared].filter(([k]) => lacks(k)).map(([, s]) => s.key), troubles: [...state.troubles].map(([k, why]) => ({ skill: declared.get(k).key, why })) });

/* ---------- writing the ones Mench does not hold yet ---------- */
/**
 * Writes the skills of tray.js that this Mench never held, once, as `by` (the site itself where it names nobody, or somebody this Mench does not hold): each as it is there, referencing @Skill,
 * @MENCH and the entities it is about; then the ones that lead to them, so that all of them are one tree. One Mench
 * holds, or once held, is never written again and never changed.
 * One with `waits` is proposed: @ProposedSkill stands in place of @Skill. `of`: what each of them references besides its own. The intents of the tray, which are no skills (About's), are written the same way with none
 * @param {{ pool: any, q: Mench.Query, pub: any, site: { id: number }, by?: string, admin?: boolean, all?: any[], of?: string[], log?: (line: string) => void }} at
 */
async function write({ pool, q, pub, site, by = tray.by, admin = true, all = tray.skills, of = OF, log = () => {} }) {
  if (!all.length) return { written: [], led: 0 }; const ofIt = n => (n.waits && of.length ? [ASKS, ...of.slice(1)] : of);      // (one that waits for a yes is proposed)
  const handles = [...new Set([...of, ...all.flatMap(ofIt), ...all.flatMap(n => n.refs || []), ...all.flatMap(n => [...String(n.words).matchAll(/@@([A-Za-z0-9_]+)/g)].map(m => m[1]))])], at = { ...await born.idsOf(q, [by, ...all.map(n => n.by), ...handles].filter(h => h && !/^\d+$/.test(h))), ...Object.fromEntries(handles.filter(h => /^\d+$/.test(h)).map(h => [h, N(h)])) }, me = { id: (by && at[by.toLowerCase()]) || site.id, admin };
  if (!me.id || (of.length && !at[of[0].toLowerCase()])) return { written: [], led: 0 };
  // written once, so none is written before an entity that this tray lays itself, and that it references, is there, nor before
  // one it leads to or names that waits so. The rest are written: one that waits holds nothing else back
  const lays = new Set(tray.entities.map(s => s.handle.toLowerCase())), unmade = h => lays.has(h.toLowerCase()) && !at[h.toLowerCase()];
  const refsOf = n => [...ofIt(n), ...(n.refs || []), ...[...String(n.words).matchAll(/@@([A-Za-z0-9_]+)/g)].map(m => m[1])], tagsOf = n => [...(n.leads || []), ...[...String(n.words).matchAll(/##([A-Za-z0-9]+)/g)].map(m => m[1])];
  const held = (n, seen = new Set()) => !seen.has(n) && (seen.add(n), refsOf(n).some(unmade) || (ofIt(n) !== of && !at[ASKS.toLowerCase()]) || tagsOf(n).some(k => all.some(x => x.key === k && held(x, seen))));
  const waits = [...new Set(all.flatMap(refsOf).filter(unmade))], ready = all.filter(n => !held(n));
  if (waits.length) log((all.length - ready.length) + ' not written until Mench holds ' + waits.map(h => '@' + h).join(', '));
  all = ready;
  if (!all.length) return { written: [], led: 0 };
  const today = new Map((await mench.entities(q, { id: handles.map(h => at[h.toLowerCase()]).filter(Boolean) }, 'id, handle')).map(u => [N(u.id), u.handle])), nameOf = h => today.get(at[h.toLowerCase()]) || '';
  const had = new Set((await q(`SELECT DISTINCT substr(n.line, 2) AS born FROM ${born.WRITTEN('$1')} WHERE c.entity_type = ${INTENT}`, [all.map(n => '#' + n.key.toLowerCase())])).map(r => r.born));
  const tags = [...new Set(all.flatMap(tagsOf))], beside = tags.filter(k => !all.some(x => x.key === k)), there = new Set((tags.length ? await mench.intents(q, { named: tags.map(k => k.toLowerCase()) }, 'hashtag') : []).map(r => r.hashtag.toLowerCase())), written = [];
  // a sign in an instruction ("written as @handle") is words, not a reference: a character nobody sees keeps it so, but in an address
  // (mench.com/@handle, or a mailbox: help@mench.com), which is no reference and has to stay one that can be copied. @@Name is a reference to an entity (or @@6683, by the number the code knows it by), and ##Name to an intent that is there
  const inert = t => String(t || '').replace(/(^|[^@#/A-Za-z0-9])([@#])(?=[A-Za-z0-9])/g, '$1$2\u2060').replace(/@@([A-Za-z0-9_]+)/g, (m, h) => '@' + (nameOf(h) || '\u2060' + h)).replace(/##([A-Za-z0-9]+)/g, (m, h) => '#' + (there.has(h.toLowerCase()) ? '' : '\u2060') + h);
  const writer = n => n.by === undefined ? me : { id: (n.by && at[n.by.toLowerCase()]) || site.id, admin };      // (one may name its own)
  const depth = (n, seen = new Set()) => { const to = tagsOf(n); if (!to.length || seen.has(n)) return 0; seen.add(n); const at$ = 1 + Math.max(0, ...to.map(k => { const x = all.find(y => y.key === k); return x ? depth(x, seen) : 0; })); seen.delete(n); return at$; };      // what leads to others, or names them, is written after them, since what it leads to has to be there
  for (const n of all.filter(x => !had.has(x.key.toLowerCase())).sort((a, b) => depth(a) - depth(b))) {
    const refs = [...new Set([...ofIt(n), ...(n.refs || [])])], missing = [...new Set(refsOf(n))].filter(h => !nameOf(h));      // (those its words name too: a line that stands for nobody is read as saying nothing)
    if (missing.length) log('#' + n.key + ' does not reference ' + missing.map(h => '@' + h).join(', ') + ': Mench holds no such entity');
    const text = [inert(n.title), ...(of.length ? [inert(n.when), ''] : []), inert(n.words), '', ...refs.map(h => nameOf(h)).filter(Boolean).map(h => '@' + h), ...(n.leads || []).filter(k => !beside.includes(k) || there.has(k.toLowerCase())).map(k => '#' + k)].join('\n').replace(/\n{3,}/g, '\n\n');
    try { const r = await pub.publish(pool, q, { site, me: writer(n), text, hashtag: n.key, language: 'en', trusted: true }); written.push(r.hashtag); there.add(n.key.toLowerCase()); }
    catch (e) { log('#' + n.key + ' was not written: ' + String(e && e.message).slice(0, 200)); }
  }
  // one written later than the one that gathers its like is led to by that one too, last
  let led = 0;
  for (const n of all.filter(x => x.after && written.includes(x.key))) {
    const [first] = await mench.intents(q, { if: `p.id = (SELECT min(c.id) FROM mench.interactions c WHERE c.entity_type IN (${INTENT}, ${ENTITY}) AND lower(left(split_part(c.value, E'\\n', 1), 130)) = :x AND c.entity_type = ${INTENT} AND c.intent_in = c.id)`, given: { x: '#' + String(n.after).toLowerCase() } }, 'p.id, p.body'), [up] = first ? [first] : await mench.intents(q, { named: n.after }, 'p.id, p.body');      // by the hashtag it was born with, or the one it goes by today
    if (!up) continue;
    await pub.publish(pool, q, { site, me, text: String(up.body).replace(/\s+$/, '') + '\n#' + n.key, edit: N(up.id), language: 'en', trusted: true }).then(() => { led++; }, e => log('#' + n.key + ' is not led to by #' + n.after + ': ' + String(e && e.message).slice(0, 160)));
  }
  return { written, led };
}

/** Words of an intent the site itself wrote, or `by`, or whom the change names, that a change of the code makes untrue, said anew, and only where the intent still says them: what
 *  anybody else wrote, or somebody changed since, stands. A change says itself in whose name it is written (`by`) where that is not the tray's: '' for
 *  the site's own, and the hashtag the intent goes by from then on (`to`): the old one leads to it. A change with that alone gives it to an intent that still goes by the one it was born with, whose words stay as they are.
 *  With `dry` nothing is written: it says how many would be said anew (apps/3904406.trayout.js).
 *  @param {{ pool: any, q: Mench.Query, pub: any, site: { id: number }, by?: string, changes: { intent: string, was?: string, now?: string, by?: string, to?: string }[], dry?: boolean, log?: (line: string) => void }} at */
async function sayAnew({ pool, q, pub, site, by = tray.by, changes, dry = false, log = () => {} }) {
  let said = 0; if (!changes.length) return 0; const lines = (/** @type {string} */ t) => t.split('\n').map(l => l.trim()).filter(Boolean);
  // what is added to words keeps them: said once, and not at every start. It stands as it was added, or as a later change of the same words made it since (`then`). Whole lines are there wherever they stand in it: another change may have put one of its own between
  const there = (/** @type {string} */ body, /** @type {{ was: string, now: string }} */ c, /** @type {string[]} */ then) => { if (!c.now.includes(c.was)) return false; const has = new Set(lines(body)); return then.some(now => { const added = lines(now.split(c.was).join('\n')), its = new Set(lines(now)); return body.includes(now) || (added.length > 0 && added.every(l => its.has(l) && has.has(l))); }) || nearly(body, c); };
  // (and it is added where they stand first: the same sentence may stand in two lines)
  const over = (/** @type {string} */ body, /** @type {string} */ was, /** @type {string} */ now) => (now.includes(was) ? body.replace(was, () => now) : body.split(was).join(now));
  const theirs = await born.idsOf(q, [...new Set([by, ...changes.map(c => c.by)])].filter(h => typeof h === 'string' && h)), who = h => theirs[String(h || '').toLowerCase()] || site.id, writer = who(by);
  for (const [i, { intent, by: own = by, to, was = '', now = '' }] of changes.entries()) {
    const then = changes.slice(i + 1).filter(x => x.was && x.intent.toLowerCase() === intent.toLowerCase()).reduce((all, x) => [...all, over(all[all.length - 1], String(x.was), x.now || '')], [now]);
    // (an intent keeps an entity or an intent it names by its number, so that is how one is looked for, and written: here each by the name it was born with. Which
    // words name one is the grammar's to say: the address of a mailbox does not, though the site in it is an entity)
    const parts = [was, ...then].flatMap(t => Mench.tokenize(t).flatMap(l => l.segs.filter(s => s.ref))), named = (/** @type {string} */ sign) => [...new Set(parts.filter(s => s.sign === sign).map(s => s.name))], at = await born.idsOf(q, named('@')), tags = await born.intentsOf(q, named('#'));
    for (const [h, n] of Object.entries(at)) if (N(n)) state.born.set(N(n), h);      // (one that was laid at this very start is known to no sum yet, and a line that names it would be refused)
    const byNumber = (/** @type {string} */ t) => Mench.tokenize(t).map(l => l.segs.map(s => s.ref ? s.prefix + s.sign + ((s.sign === '@' ? at[s.name.toLowerCase()] : tags.get(s.name.toLowerCase())) || s.name) : s.text).join('')).join('\n'), c = { intent, was: byNumber(was), now: byNumber(now) };
    const id = (await born.intentsOf(q, [c.intent])).get(c.intent.toLowerCase()), [p] = id ? await mench.intents(q, { id }, 'id, body, entity_creator AS creator, hashtag') : [], alone = !!to && !was;
    if (!p || ![N(site.id), N(writer), N(who(own))].includes(N(p.creator)) || (alone ? String(p.hashtag).toLowerCase() !== intent.toLowerCase() : !String(p.body).includes(c.was) || there(String(p.body), c, then.map(byNumber)))) continue;
    if (dry) { said++; continue; }      // (only asked how many would be: nothing is written)
    await pub.publish(pool, q, { site, me: { id: who(own), admin: true }, text: alone ? String(p.body) : over(String(p.body), c.was, c.now), edit: N(p.id), ...(to ? { hashtag: to } : {}), language: 'en', trusted: true }).then(() => { said++; }, e => log('#' + c.intent + ' was not said anew: ' + String(e && e.message).slice(0, 160)));
  }
  return said;
}

/* ---------- a test ---------- */
// For a test, which has no database: each skill a file reads, standing in as the bare list of what it has to hold. The words
// a model is told are on Mench, so no test looks for them; a test finds the values where the skill puts them. What other
// words mean (theirwords.js) stands in as it was on the day it was written (theirwords.test.json): what a file does hangs on it.
// So does how a number is worked out (sums.test.json).
const stays = new Set();
// ...and what an action is of (apps/5699954.test.json): what its skill referenced on the day it was written, or does in the tray. The number of each stands for itself
const standsFor = (/** @type {string} */ key) => { const said = /** @type {Record<string, string>} */ (require('./apps/5699954.test.json'))[key]; return (said ? said.split(' ') : (tray.skills.find(x => x.key === key) || { refs: [] }).refs || []).map(h => ({ id: 0, born: h.toLowerCase() })); };
function stub() {
  const bare = v => v.replace(/\?$/, ''), line = (n, sep) => '{{if ' + n + '}}' + n + ' = {{' + n + '}}' + sep + '{{end}}';
  for (const [key, s] of declared) { if (stays.has(key)) continue;
    const lists = Object.keys(s.lists), each = n => '{{each ' + n.split('.').pop() + '}}\n' + n.split('.').pop() + ': ' + s.lists[n].map(v => line(bare(v), '; ')).join('') + '\n' + lists.filter(x => x.startsWith(n + '.') && !x.slice(n.length + 1).includes('.')).map(each).join('\n') + '\n{{end}}';
    const body = [...s.needs, ...s.may].map(n => line(bare(n), '')).concat(lists.filter(n => !n.includes('.')).map(each), s.holds.join(' ')).filter(Boolean).join('\n');
    const lines = Object.entries(s.lines).map(([n, of1]) => n + ': (' + n + ') ' + of1.map(v => line(bare(v), '; ')).join('')).join('\n');
    keep(key, '(' + s.key + ')\n' + body + (lines ? '\n' + lines : '') + (Object.keys(s.sums).length ? '\n' + sumsThen()[s.key] : '') + (s.both ? '\n---\n(' + s.key + ', shown)\n' + body : ''), s.act ? { names: standsFor(s.key) } : {});
  }
  return held.size;
}
/** For a test: these words as this skill, or as the skill about an entity where a number is given. `refs`: the entities its lines stand for, { the handle in the line: [id, name] }. `stay`: stub() leaves them. `names`: what it references by itself, { the handle each was born with: its id } @param {string | number} key @param {string} words @param {Record<string, any[]>} [refs] @param {boolean} [stay] @param {Record<string, number>} [names] */
const put = (key, words, refs, stay, names) => { if (stay) stays.add(String(key).toLowerCase()); if (typeof key === 'number') abouts.set(key, made(words)); else keep(String(key).toLowerCase(), words, refs ? { refs: new Map(Object.entries(refs).map(([h, [id, name]]) => [h.toLowerCase(), { id, name, born: h.toLowerCase() }])) } : names ? { names: Object.entries(names).map(([h, id]) => ({ id, born: h.toLowerCase() })) } : {}); };

module.exports = { OF, EVERY, reads, actions, say, start, read, again, touched, changed, isCore, at, version, all, tables, proposed, needed, refusal, health, write, sayAnew, stub, put, compile, render, sayings, wrong, told, saysOf, entitiesOf, declared, Missing };
