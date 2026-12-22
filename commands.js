// AI commands: what a note references beside its AI to say how it is to be answered. What Mench is, in full: https://mench.com/about
'use strict';
/* Shervin, 13 December 2026, 3:35 pm: "create a new reference list under the AI agents ... so that when users want to
   reference their AI agent, they can also do these additional references to customize their response or limit their budget".
   22 December 2026, 1:27 pm: "Design it as a system ... A command that only changes what a model is told should need no
   code: a source, and a note on the ledger that says what to tell the model. I add one by writing it ... Give me one way to
   write all of them ... One rule I can say in a sentence".

   A command is a source placed under @AICommands. There are three kinds, and only the last needs code:
     told      what the model that answers is told changes, and nothing else. What it is told is the skill that references
               the command (skills.js, about). So a new one is a source under @AICommands and a skill that references it:
               it is in the New Note window, and does what the skill says, from that moment
     a setting a choice or an amount of AI Settings, listed here too: @AnswerLengthShort, @AIBudgetAnswer. A setting is a
               member's link to a source and holds for every note; a note that references the same source says it for that
               note alone (harness.js, settings). Every choice of the settings in ANY_NOTE works so, listed here or not
     done      something the site does: a ranking, a team, a batch, a video of so many seconds

   How one is written: a reference, and where it takes a value, on a line of its own with the value after it: @MaxCost 0.10.

   The rule: what a note says holds for that note, over its writer's AI Settings; of two that cannot both hold, the one
   written last does; and a budget or a guardrail holds whatever a note says. A command with no AI beside it is answered by
   its writer's Default AI (alone, below).

   Two that cannot both hold are two choices of one setting, or two sources placed under one list of @SingleChoice: the
   ledger says so, not this file (`of`: that list). */
const Sx = require('./say');                                  // what the server says in its own words: each text a source on the ledger
const harness = require('./harness');

const N = Number, LIST = harness.COMMANDS.handle, DECIMAL = 4319;
// What only changes what a model is told: [the handle it is born with, its name, its icon, what it does in a line, the rest of what it is]
const TOLD = [
  ['StepByStep', 'Step by Step', 'far fa-list-ol', 'The answer is steps to follow in order, one action each.'],
  ['ExplainSimply', 'Explain Simply', 'far fa-child-reaching', 'Plain words, for someone new to the subject.'],
  ['ProsAndCons', 'Pros and Cons', 'far fa-scale-balanced', 'What speaks for it, what speaks against it, then a verdict.'],
  ['DevilsAdvocate', 'Devil\'s Advocate', 'far fa-comment-exclamation', 'Argues against what your note says, with the strongest objections there are.'],
  ['AskMeFirst', 'Ask Me First', 'far fa-circle-question', 'Asks you up to three questions before it answers. Reply, and it goes on.']];
const MORE = 'Reference it beside the AI you ask, and it holds for that note alone. What the AI is told is the skill that references this source: change that note, and this command changes with it.';
const VIDEO = { handle: 'VideoLength', name: 'Video Length', cover: 'far fa-stopwatch',
  bio: 'How many seconds the video lasts, from 2 to 15. It asks for a video by itself.\nWrite it on a line of its own with the seconds after it, beside the AI you ask or beside All Video Agents. Without it a video lasts about 6 seconds.' };
// The settings listed among the commands too, by the handles they were born with
const SETTINGS = ['AnswerLengthShort', 'AnswerLengthLong', 'AIBudgetAnswer', 'AIMaxModels'];
const PLACE = harness.OFF_RECORD_PLACE + 1;                  // after the ones that were there
const SPEC = { users: [...TOLD.map(([handle, name, cover, says], i) => ({ handle, name, cover, bio: says + '\n' + MORE, under: [[LIST, PLACE + i]] })), { ...VIDEO, under: [[LIST, PLACE + TOLD.length]] }],
  place: [[DECIMAL, VIDEO.handle, null, 'Seconds, such as 12'], ...SETTINGS.map((h, i) => [LIST, h, PLACE + TOLD.length + 1 + i, null])] };
// The four settings by the names and the handles they are referenced by in a note (Shervin, 16 and 22 December 2026: Short
// Answer, Detailed Answer, Max Cost, Max Models). [the handle it was born with, its name before, its name now, who asked]
const RENAMES = [['AnswerLengthShort', 'Short', 'Short Answer', 'Shervin'], ['AnswerLengthLong', 'Long', 'Detailed Answer', 'Shervin'],
  ['AIBudgetAnswer', 'AI Budget for One Answer', 'Max Cost per Answer', 'Shervin'], ['AIMaxModels', 'Most Models for One Post', 'Max Models', 'Shervin']];
const REHANDLES = [['AnswerLengthShort', 'ShortAnswer', 'Shervin'], ['AnswerLengthLong', 'DetailedAnswer', 'Shervin'], ['AIBudgetAnswer', 'MaxCost', 'Shervin'], ['AIMaxModels', 'MaxModels', 'Shervin']];
/* ---------- what a note's commands ask: pure ---------- */
const SECONDS = { least: 2, most: 15 };                      // of a video
// Those that need a value, with what is asked for where it is missing or cannot be read
const VALUES = { videolength: () => Sx('SaySecondsFrom2To159ag6', "seconds, from 2 to 15"), aibudgetanswer: () => Sx('SayUSDollarsSuchAs0104m9p', "US dollars, such as 0.10"), aimaxmodels: () => Sx('SayANumberSuchAs311mr', "a number, such as 3") };
/* What these references ask. `cmds`: the commands as ai.js lists them ({ id, born, handle, name, asks, of }); `rows`: the
   references of the note, or of the notes, that name one ({ user_in, value }), in the order they are written.
     { all: [the commands that hold, in order: { id, born, handle, name, value }], names, handles: { what is asked: ... },
       deep, quick, web, draws, films, offrecord, review, consensus: true, seconds, unread: [{ handle, needs }] } */
function read(cmds, rows) {
  const by = new Map((cmds || []).map(c => [N(c.id), c])), out = { all: [], names: {}, handles: {}, unread: [] }, last = new Map(), seen = new Map();
  for (const r of rows || []) { const c = by.get(N(r.user_in)); if (!c) continue;
    const value = String(r.value ?? '').replace(/\s+/g, ' ').trim();
    if (c.of) last.set(c.of, N(c.id));                        // of two choices of one list the one written last holds
    if (seen.has(N(c.id))) { if (value) seen.get(N(c.id)).value = value; } else { const x = { id: N(c.id), born: c.born, handle: c.handle, name: c.name, asks: c.asks, of: c.of, value }; seen.set(N(c.id), x); out.all.push(x); } }
  out.all = out.all.filter(x => !x.of || last.get(x.of) === x.id);
  for (const x of out.all) {
    if (x.asks) { out[x.asks] = true; out.names[x.asks] = x.name; out.handles[x.asks] = x.handle; }
    if (x.value && VALUES[x.born] && harness.amountOf(x.born, x.value) === null) out.unread.push({ handle: x.handle, needs: VALUES[x.born]() });
    if (x.born === VIDEO.handle.toLowerCase() && harness.number(x.value)) { out.seconds = Math.min(SECONDS.most, Math.max(SECONDS.least, Math.round(harness.number(x.value))));
      if (!out.films) { out.films = true; out.names.films = x.name; out.handles.films = x.handle; } }
  }
  return out;
}
/* Whether a note asks its writer's Default AI because it references a command and no AI. `all`: the AI apps and the
   commands as ai.js lists them; `refs`: every source the note references. Not where it references anything that asks or
   starts something itself, and not for @EmailAnswer alone: it says where an answer goes, not how one is made. */
const alone = (all, refs) => { const on = new Set((refs || []).map(N)), mine = (all || []).filter(a => on.has(N(a.id)));
  return mine.length > 0 && mine.some(a => (a.beside || a.batch) && !a.emails) && mine.every(a => a.beside || a.batch); };
// what a member is told of a value that cannot be read, before a note is published and as it is answered
const unreadSays = u => Sx('SayTakesAValueAfterItOnTheSameLine2ehj', "@{} takes a value after it, on the same line: {}", u.handle, u.needs);

// The references of a draft (publish.js, preview) that name a command which takes a value, and have none, or one that cannot be read. `list`: the commands as the window has them ({ k, handle, kind })
const missing = (refs, list) => { const out = [], at = new Map();
  for (const r of refs || []) if (r && r.sign === '@' && !r.creates) { const c = (list || []).find(x => x.kind && x.handle.toLowerCase() === String(r.name).toLowerCase()); if (c) at.set(c, at.get(c) || r.value || ''); }
  for (const [c, value] of at) if (!value || (VALUES[c.k] && harness.amountOf(c.k, value) === null)) out.push(unreadSays({ handle: c.handle, needs: VALUES[c.k] ? VALUES[c.k]() : c.kind.sample || c.kind.name }));
  return out; };

module.exports = { LIST, TOLD, VIDEO, SETTINGS, SPEC, RENAMES, REHANDLES, VALUES, SECONDS, read, alone, unreadSays, missing };
