// @ts-check
// Who answers a reply to an intent an AI wrote. What it is told is apps/7723776.conversation.js. What Mench is, in full: https://mench.com/about
//
// A reply to an intent an AI wrote is asked of that AI as if it were referenced. A picture or video model, and a version its app
// has since taken off its list, are asked too.
//
// A reply to a picture or a video is answered by the app that
// made it, with the picture or the video in front of it: it makes another, or changes that one, only where the reply asks.
//
// Nothing here reads Mench or asks a service: apps/3467924.js hands these rules what Mench says of the writers of the
// intents an intent replies to, and is handed back what to do for each.
'use strict';
const { REPLY } = require('../ids'), N = Number;
const ASKING = [REPLY];                                       // the answers that ask again who wrote the intent: a reply. A community note says what is right, and asks nobody

// What to do for each writer of an intent that is replied to. `replied`: the ids of those writers, where the reply does not
// reference them itself. `rows`: what Mench says of them, one row for each list of an AI app that holds, or ever
// held, such an entity: { id, handle, name, app, kind: 'chat' | 'image' | 'video', model, listed (it is on that list today) }.
// A writer Mench lists under no AI app is a person, a connection or anything else: nothing is asked for it here.
//   how 'version'  a version its app lists today: asked as that version (and, where the member's key cannot use it any
//                  more, its app answers with the model it answers with today: apps/3467924.js)
//                  One its maker shut down is asked as the model that took its place (`as`, its entity: apps/3895802.retired.js)
//   how 'app'      a version its app listed once and lists no more: its app answers with the model it answers with today
//   how 'make'     a model that only makes pictures or video: its app answers with the model it answers with today, which
//                  reads the reply and what was made, and has another made where the reply asks for one
// An entity an app lists as a chat version and as a picture model answers as a chat version does: its answer can hold a picture.
function plans(replied, rows) {
  const out = [], all = Array.isArray(rows) ? rows : [];
  for (const id of [...new Set((replied || []).map(N))]) {
    const mine = all.filter(r => N(r.id) === id && N(r.app) > 0);
    if (!mine.length) continue;
    const the = (r, how) => ({ id, handle: String(r.handle || ''), name: String(r.name || r.handle || ''), app: N(r.app), kind: r.kind, model: String(r.model || ''), listed: !!r.listed, how, ...(r.as ? { as: N(r.as) } : {}) });
    const chat = mine.filter(r => r.kind === 'chat'), listed = chat.filter(r => r.listed);
    if (listed.length) { for (const r of listed) out.push(the(r, 'version')); continue; }
    if (chat.length) { const apps = new Set(); for (const r of chat) if (!apps.has(N(r.app))) { apps.add(N(r.app)); out.push(the(r, 'app')); } continue; }
    const media = mine.filter(r => r.kind === 'image' || r.kind === 'video');
    if (media.length) out.push(the(media.find(r => r.listed) || media[0], 'make'));
  }
  return out;
}

module.exports = { plans, ASKING };
