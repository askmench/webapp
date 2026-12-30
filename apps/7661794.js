// AI commands: what an intent references beside its AI to say how it is to be answered. What Mench is, in full:
// https://mench.com/about
'use strict';
/* A command that only changes what a model is told needs no code: an entity, and an intent on Mench that says what to tell the model.

   A command is an entity placed under @AICommands. There are three kinds, and only the last needs code:
     told      what the model that answers is told changes, and nothing else. What it is told is the skill that references
               the command (skills.js, about). So a new one is an entity under @AICommands and a skill that references it:
               it is in the New window, and does what the skill says, from that moment
     a setting a choice or an amount of AI Settings, listed here too: @AnswerLengthShort, @AIBudgetAnswer. A setting is a
               member's link to an entity and holds for every intent; an intent that references the same entity says it for that
               intent alone (apps/5705434.js, settings). Every choice of a setting that stands in @WhatOneIntentMaySet works so, listed here or not
     done      something the site does: a ranking, a team, a batch, a video of so many seconds

   How one is written: a reference, and where it takes a value, on a line of its own with the value after it: @MaxCost 0.10.

   The rule: what an intent says holds for that intent, over its writer's AI Settings; of two that cannot both hold, the one
   written last does; and a budget or a guardrail holds whatever an intent says. A command with no AI beside it is answered by
   its writer's Default AI (alone, below).

   Two that cannot both hold are two choices of one setting, or two entities placed under one list of @SingleChoice:
   Mench says so, not this file (`of`: that list). */
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const harness = require('./5705434');

const N = Number, VIDEO = 'videolength';                     // the command whose value is how many seconds a video lasts, by the handle it was born with
/* ---------- what an intent's commands ask: pure ---------- */
const SECONDS = require('../numbers')({ least: 'SecondsOfTheShortestVideo', most: 'SecondsOfTheLongestVideo' });                      // of a video
// Those that need a value, with what is asked for where it is missing or cannot be read
const VALUES = { videolength: () => Sx('SaySecondsFrom2To159ag6', "seconds, from 2 to 15"), aibudgetanswer: () => Sx('SayUSDollarsSuchAs0104m9p', "US dollars, such as 0.10"), aimaxmodels: () => Sx('SayANumberSuchAs311mr', "a number, such as 3") };
/* What these references ask. `cmds`: the commands as apps/3467924.js lists them ({ id, born, handle, name, asks, of }); `rows`: the
   references of the intent, or of the intents, that name one ({ entity_in, value }), in the order they are written.
     { all: [the commands that hold, in order: { id, born, handle, name, value }], names, handles: { what is asked: ... },
       deep, quick, web, draws, films, offrecord, review, consensus: true, seconds, unread: [{ handle, needs }] } */
function read(cmds, rows) {
  const by = new Map((cmds || []).map(c => [N(c.id), c])), out = { all: [], names: {}, handles: {}, unread: [] }, last = new Map(), seen = new Map();
  for (const r of rows || []) { const c = by.get(N(r.entity_in)); if (!c) continue;
    const value = String(r.value ?? '').replace(/\s+/g, ' ').trim();
    if (c.of) last.set(c.of, N(c.id));                        // of two choices of one list the one written last holds
    if (seen.has(N(c.id))) { if (value) seen.get(N(c.id)).value = value; } else { const x = { id: N(c.id), born: c.born, handle: c.handle, name: c.name, asks: c.asks, of: c.of, value }; seen.set(N(c.id), x); out.all.push(x); } }
  out.all = out.all.filter(x => !x.of || last.get(x.of) === x.id);
  for (const x of out.all) {
    if (x.asks) { out[x.asks] = true; out.names[x.asks] = x.name; out.handles[x.asks] = x.handle; }
    if (x.value && VALUES[x.born] && harness.amountOf(x.born, x.value) === null) out.unread.push({ handle: x.handle, needs: VALUES[x.born]() });
    if (x.born === VIDEO && harness.number(x.value)) { out.seconds = Math.min(SECONDS.most, Math.max(SECONDS.least, Math.round(harness.number(x.value))));
      if (!out.films) { out.films = true; out.names.films = x.name; out.handles.films = x.handle; } }
  }
  return out;
}
/* Whether an intent asks its writer's Default AI because it references a command and no AI. `all`: the AI apps and the
   commands as apps/3467924.js lists them; `refs`: every entity the intent references. Not where it references anything that asks or
   starts something itself, and not for @EmailAnswer alone: it says where an answer goes, not how one is made. */
const alone = (all, refs) => { const on = new Set((refs || []).map(N)), mine = (all || []).filter(a => on.has(N(a.id)));
  return mine.length > 0 && mine.some(a => (a.beside || a.batch) && !a.emails) && mine.every(a => a.beside || a.batch); };
// what a member is told of a value that cannot be read, before an intent is published and as it is answered
const unreadSays = u => Sx('SayTakesAValueAfterItOnTheSameLine2ehj', "@{} takes a value after it, on the same line: {}", u.handle, u.needs);

// The references of a draft (publish.js, preview) that name a command which takes a value, and have none, or one that cannot
// be read. `list`: the commands as the window has them ({ k, handle, kind })
const missing = (refs, list) => { const out = [], at = new Map();
  for (const r of refs || []) if (r && r.sign === '@' && !r.creates) { const c = (list || []).find(x => x.kind && x.handle.toLowerCase() === String(r.name).toLowerCase()); if (c) at.set(c, at.get(c) || r.value || ''); }
  for (const [c, value] of at) if (!value || (VALUES[c.k] && harness.amountOf(c.k, value) === null)) out.push(unreadSays({ handle: c.handle, needs: VALUES[c.k] ? VALUES[c.k]() : c.kind.sample || c.kind.name }));
  return out; };

module.exports = { VALUES, SECONDS, read, alone, unreadSays, missing };
