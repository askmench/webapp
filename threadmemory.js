'use strict';
const skill = require('./skills').reads({ KeepAConversationInMemory: { needs: 'notes, before', may: 'skipped, most', both: true }, RecallTheConversation: { needs: 'summary, pinned', may: 'member' } });      // what a model is told, as the ledger has it
// Thread Memory (@ThreadMemory): a long conversation keeps a running summary, so an answer deep in it is told more than
// the four posts above it. What Mench is, in full: https://mench.com/about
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
// When a summary is written (ai.js): after an answer, once the conversation is longer than what the next answer will be
// told whole (the four posts above it) and four posts have come since the last summary. It is asked for the summary so
// far and the posts since. So nothing falls out of sight: what is not yet in the summary is still among the four.
// What an answer is told: the summary, then the pinned posts, then the four posts above, as before.
//
// This file holds the rules that need no ledger, and the two users. What the model is told is here, in the code.
const N = Number;

const OF = { handle: 'ThreadMemoryOf', name: 'Thread Memory Of', cover: 'far fa-timeline', under: [['Views'], ['HiddenTransaction']],
  bio: 'The memory a member keeps of one conversation: a link from the member at the conversation\'s first post, its number the post that holds the memory. The newest stands. One of the hidden types.' };
const PIN = { handle: 'ThreadPin', name: 'Thread Pin', cover: 'far fa-thumbtack', under: [['Views'], ['HiddenTransaction']],
  bio: 'A post a member pinned to a conversation: a link from the member at that post, its number the conversation\'s first post. While it stands, the post is told whole to every answer their AI writes in that conversation. One of the hidden types.' };
const BORN = { feature: 'threadmemory', of: 'threadmemoryof', pin: 'threadpin' };
const SPEC = { users: [{ ...OF }, { ...PIN }], place: [] };

// how much: the posts above a post an answer is told whole (ai.js, answerNow), how many new posts make a summary due, the
// most a summary may be, how much of each post is read for one, how many posts one summary reads, how far up a
// conversation is followed to find its first post, and how many posts a member may pin to one conversation
const MOST = { window: 4, every: 4, summary: 2400, each: 2500, posts: 16, up: 400, pins: 6, pin: 3000 };

// Whether a summary is due after an answer. depth: the posts of the conversation up to and including that answer;
// fresh: how many of them came since the summary that stands (all of them where there is none).
const due = ({ depth, fresh }) => N(depth) > MOST.window + 1 && N(fresh) >= MOST.every;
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
// What an answer is told of its conversation beyond the four posts above it. memory: { text } or null; pins: [{ hashtag, by, text }]
const toldText = ({ memory = null, pins = [], member = '' }) => skill('RecallTheConversation', { member, summary: memory ? String(memory.text || '').trim().slice(0, MOST.summary + 200) : '',
  pinned: pins.map(p => '#' + p.hashtag + ' by @' + p.by + ':\n' + String(p.text || '').trim().slice(0, MOST.pin)).join('\n\n') });

module.exports = { SPEC, BORN, OF, PIN, MOST, due, ask, clean, pinsFrom, toldText };
