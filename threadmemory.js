'use strict';
const skill = require('./skills').reads({ KeepAConversationInMemory: { needs: 'notes, before', may: 'skipped, most', both: true }, RecallTheConversation: { needs: 'summary, pinned', may: 'member' } });      // what a model is told, as the ledger has it
// Thread Memory (@ThreadMemory): a long conversation keeps a running summary, so an answer deep in it is told more than it
// is told of the conversation itself (conversation.js). What Mench is, in full: https://mench.com/about
//
// Shervin, 15 December 2026, 8:59 am: "Context management is a really big challenge". He chose Thread Memory from a list
// the same morning ("A long chat keeps a running summary you can edit, plus posts you pin to it, so answers see more than
// the last four posts") and greenlit building it on 16 December.
//
// It spends the member's tokens, so it is theirs to turn on: an AI Feature (apps/3895805.js), off until they tick it in
// AI Settings, done by their Default AI unless they choose another model there. Each summary is asked with their own key
// and kept as a post by the exact model that wrote it, limited to them, with what it took, as every use of a feature is.
//
// On the ledger:
//
//   @ThreadMemory      the feature, and what a summary's post references
//   @ThreadMemoryOf    a hidden type of link, a view: the member at the first post of a conversation. Its number is the
//                      post that holds the memory they keep of it. The newest stands; the one before is voided
//   @ThreadPin         a hidden type of link, a view: the member at a post they pinned to a conversation. Its number is
//                      that conversation's first post. A pinned post is told whole to every answer in that conversation
//
// A conversation is a chain of replies: its first post is the one that replies to nothing. A memory is one member's own:
// two members in one conversation each keep theirs, written with their own key, and neither is told the other's.
//
// When a summary is written (ai.js): after an answer, once the next reply could not be told the whole conversation any more
// (conversation.js, MOST.all: some twenty notes of the usual length) and four notes have come since the last summary. It is
// asked for the summary so far and the notes since. So nothing falls out of sight, and a conversation that is told whole
// costs no summary (22 December 2026; until then one was due from the sixth note, since an answer was told only four).
// What an answer is told: the summary where the conversation is not told whole, then the pinned notes, then the conversation.
//
// This file holds the rules that need no ledger. What the model is told is a skill on the ledger.
const N = Number;

const BORN = { feature: 'threadmemory', of: 'threadmemoryof', pin: 'threadpin' };

// how much: how many new posts make a summary due, the most a summary may be, how much of each post is read for one, how many
// posts one summary reads (as many as a conversation is read back: every note since the last summary, since the next one starts
// after this one), how far up a conversation is followed to find its first post, and how many posts a member may pin to one
const MOST = { every: 4, summary: 2400, each: 4000, posts: 40, up: 400, pins: 6, pin: 3000 };

// Whether a summary is due after an answer. next: how long the conversation is for the reply after it, in characters; most:
// how much of one a reply is told; fresh: how many notes came since the summary that stands (all of them where there is none).
const due = ({ next, most, fresh }) => N(next) > N(most) && N(fresh) >= MOST.every;
// What the model that keeps the summary is told and shown: { system, text }. posts: [{ by, text }], those since the summary so
// far, oldest first; `skipped`: how many older ones were left out
const ask = ({ before = '', posts = [], skipped = 0 }) => skill.both('KeepAConversationInMemory', { before: String(before || '').trim(), skipped, most: MOST.summary,
  notes: posts.slice(-MOST.posts).map(p => '@' + String(p.by || '').replace(/^@/, '') + ':\n' + String(p.text || '').trim().slice(0, MOST.each)).join('\n\n') });
// A summary as it is kept: the model's words, without a code fence or a heading it added, cut at the most
function clean(said) {
  let t = String(said || '').replace(/\r/g, '').trim().replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/, '').trim();
  t = t.replace(/^(#+\s*)?(the\s+)?(running\s+)?summary( so far)?\s*:?\s*\n+/i, '').trim();
  return t.length > MOST.summary ? t.slice(0, MOST.summary).replace(/\s+\S*$/, '') + ' …' : t;
}
// The hashtags a member typed as the posts to pin, one a line or separated by spaces and commas: at most MOST.pins, each once
function pinsFrom(typed) {
  const out = [];
  for (const w of String(typed || '').split(/[\s,]+/)) { const t = w.replace(/^#+/, '').replace(/[^A-Za-z0-9]/g, ''); if (t && !out.some(x => x.toLowerCase() === t.toLowerCase())) out.push(t); }
  return out.slice(0, MOST.pins);
}
// What an answer is told of its conversation beyond the notes themselves. memory: { text } or null; pins: [{ hashtag, by, text }]
const toldText = ({ memory = null, pins = [], member = '' }) => skill('RecallTheConversation', { member, summary: memory ? String(memory.text || '').trim().slice(0, MOST.summary + 200) : '',
  pinned: pins.map(p => '#' + p.hashtag + ' by @' + p.by + ':\n' + String(p.text || '').trim().slice(0, MOST.pin)).join('\n\n') });

module.exports = { BORN, MOST, due, ask, clean, pinsFrom, toldText };
