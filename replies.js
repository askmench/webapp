// @ts-check
// Who answers a reply to a post an AI wrote, and what a picture or a video made in reply is made from.
//
// Shervin, 7 December 2026: a reply to a post an AI wrote is asked of that AI as if it were referenced. 13 December,
// 5:29 pm: "How come when I replied to a post by Gemini AI I never got a response? ... make sure that every time I reply
// to a post created by an AI, the AI is triggered and replies back to me without even having to mention that AI or
// anything (because it's a reply to their post)." His reply was to a video, written by the video model that made it:
// until then only a version an app lists among its chat versions was asked again, so a picture or video model, and a
// version its app has since taken off its list, were asked nothing and said nothing.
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
//   how 'make'     a picture or video model: its app makes a picture or a video again, with that model where it still
//                  lists it (`model` is '' where it does not: the app's own choice of model then)
// A user an app lists as a chat version and as a picture model answers as a chat version does: its answer can hold a picture.
function plans(replied, rows) {
  const out = [], all = Array.isArray(rows) ? rows : [];
  for (const id of [...new Set((replied || []).map(N))]) {
    const mine = all.filter(r => N(r.id) === id && N(r.app) > 0);
    if (!mine.length) continue;
    const the = (r, how) => ({ id, handle: String(r.handle || ''), name: String(r.name || r.handle || ''), app: N(r.app), kind: r.kind, model: how === 'make' && !r.listed ? '' : String(r.model || ''), listed: !!r.listed, how });
    const chat = mine.filter(r => r.kind === 'chat'), listed = chat.filter(r => r.listed);
    if (listed.length) { for (const r of listed) out.push(the(r, 'version')); continue; }
    if (chat.length) { const apps = new Set(); for (const r of chat) if (!apps.has(N(r.app))) { apps.add(N(r.app)); out.push(the(r, 'app')); } continue; }
    const media = mine.filter(r => r.kind === 'image' || r.kind === 'video');
    if (media.length) out.push(the(media.find(r => r.listed) || media[0], 'make'));
  }
  return out;
}

// The words a picture or a video is made from when it answers a reply. A model that makes pictures or video takes one
// text and remembers nothing, so the reply alone ("not zoomed in this time") says too little: it is given what was asked
// before, oldest first, and then what the reply asks. `what`: 'picture' or 'video'. `before`: the words of the posts the
// reply answers, oldest first, without the posts of the model itself (they repeat the first line of what asked for them).
function remake(what, before, words, most = 3000) {
  const now = String(words || '').trim(), was = (before || []).map(s => String(s || '').trim()).filter(Boolean);
  if (!was.length) return now.slice(0, most);
  const head = 'Make this ' + what + ' again, changed as asked at the end.\n\nWhat was asked for:\n', tail = '\n\nWhat to change now:\n' + now.slice(0, 1500);
  const room = Math.max(200, most - head.length - tail.length);
  let said = was.join('\n\n');
  if (said.length > room) said = said.slice(0, room - 1).trimEnd() + '…';
  return (head + said + tail).slice(0, most);
}

module.exports = { plans, remake };
