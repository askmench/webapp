// @ts-check
// Who answers a reply to a note an AI wrote. What it is told is conversation.js. What Mench is, in full: https://mench.com/about
//
// Shervin, 7 December 2026: a reply to a post an AI wrote is asked of that AI as if it were referenced. 13 December,
// 5:29 pm: "How come when I replied to a post by Gemini AI I never got a response? ... make sure that every time I reply
// to a post created by an AI, the AI is triggered and replies back to me without even having to mention that AI or
// anything (because it's a reply to their post)." His reply was to a video, written by the video model that made it:
// until then only a version an app lists among its chat versions was asked again, so a picture or video model, and a
// version its app has since taken off its list, were asked nothing and said nothing.
//
// 22 December, 1:27 pm: "'Thanks' under a video makes a new video today, at about 40 cents ... look at letting a chat model
// read my reply first and decide whether anything needs making." A reply to a picture or a video is answered by the app that
// made it, with the picture or the video in front of it: it makes another, or changes that one, only where the reply asks.
//
// Nothing here reads the ledger or asks a service: ai.js hands these rules what the ledger says of the writers of the
// posts a post replies to, and is handed back what to do for each.
'use strict';
const N = Number;

// What to do for each writer of a post that is replied to. `replied`: the ids of those writers, where the reply does not
// reference them itself. `rows`: what the ledger says of them, one row for each list of an AI app that holds, or ever
// held, such a user: { id, handle, name, app, kind: 'chat' | 'image' | 'video', model, listed (it is on that list today) }.
// A writer the ledger lists under no AI app is a person, a connection or anything else: nothing is asked for it here.
//   how 'version'  a version its app lists today: asked as that version (and, where the member's key cannot use it any
//                  more, its app answers with the model it answers with today: ai.js)
//   how 'app'      a version its app listed once and lists no more: its app answers with the model it answers with today
//   how 'make'     a model that only makes pictures or video: its app answers with the model it answers with today, which
//                  reads the reply and what was made, and has another made where the reply asks for one
// A user an app lists as a chat version and as a picture model answers as a chat version does: its answer can hold a picture.
function plans(replied, rows) {
  const out = [], all = Array.isArray(rows) ? rows : [];
  for (const id of [...new Set((replied || []).map(N))]) {
    const mine = all.filter(r => N(r.id) === id && N(r.app) > 0);
    if (!mine.length) continue;
    const the = (r, how) => ({ id, handle: String(r.handle || ''), name: String(r.name || r.handle || ''), app: N(r.app), kind: r.kind, model: String(r.model || ''), listed: !!r.listed, how });
    const chat = mine.filter(r => r.kind === 'chat'), listed = chat.filter(r => r.listed);
    if (listed.length) { for (const r of listed) out.push(the(r, 'version')); continue; }
    if (chat.length) { const apps = new Set(); for (const r of chat) if (!apps.has(N(r.app))) { apps.add(N(r.app)); out.push(the(r, 'app')); } continue; }
    const media = mine.filter(r => r.kind === 'image' || r.kind === 'video');
    if (media.length) out.push(the(media.find(r => r.listed) || media[0], 'make'));
  }
  return out;
}

module.exports = { plans };
