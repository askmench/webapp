// @ts-check
// The tray: what the code needs and the ledger does not hold yet. What Mench is, in full: https://mench.com/about
'use strict';
/* Shervin, 22 December 2026: "Every single note and source must be on-chain and not referenced in the codebase ... Everything,
   at all times, is consistently referenced on-chain and controlled by the data that's on-chain."

   So this repository names a source, a text or a skill by what it was born with and by nothing else, and what it is called,
   what it says, how it looks and where it stands are the ledger's. A change that needs a new one lays it here, once. At its
   next start the server writes what the ledger never held, in the name given with it, and says so in its log; once mench.com holds it, it
   is taken out of here again, and from then on it is changed there. An empty tray is the usual state.

     sources   { handle, name, cover, bio, under: [[the handle of the source it stands under, its place there, what that link says]] }
     links     [the source it stands under, the source, its place, what the link says]: two sources the ledger holds already
     texts     what the site says: { its handle: its words }. Never typed here: `node tools/words.js --write` lays them
     skills    what an AI is told, and what the engine works by: { key, title, when, words, refs, leads } (skills.js)

   A new app stands under @apps, under @InputsNothing where its page asks for nothing, under @RequireMemberApps where it is
   for members alone, and under @LeftMenu with the word "follow", so a member and a site can add it to their menus. */
module.exports = {
  /** In whose name they are written: 'Shervin' once he has read them, '' for the site itself. */ by: '',
  // the icons the page drew by their names alone: each a source like the eighty-four the ledger held, its cover the picture drawn
  /** @type {{ handle: string, name: string, cover: string, bio?: string, under?: any[] }[]} */ sources: [
    ['trash', 'Delete'], ['user-plus', 'Add a person'], ['spinner', 'Working'], ['reply', 'Reply'], ['triangle-exclamation', 'Warning'],
    ['magnifying-glass', 'Magnifying glass'], ['wand-magic-sparkles', 'AI at work'], ['thumbtack', 'Pin'], ['warning', 'Caution'], ['pen', 'Edit'],
    ['print', 'Print'], ['upload', 'Upload'], ['plug', 'Connection'], ['house', 'House'], ['door-open', 'Open door'],
    ['arrow-up-right-from-square', 'Open elsewhere'], ['globe', 'Globe'], ['rotate', 'Refresh'], ['id-card', 'Identity card'],
    ['arrows-rotate', 'Sync'], ['paper-plane', 'Send'], ['book', 'Book'], ['user-gear', 'Settings of a person'], ['share-nodes', 'Share'],
    ['toggle-off', 'Switched off'], ['users', 'People'], ['file-lines', 'Document'], ['file-arrow-up', 'File up'], ['xmark', 'Close'],
    ['scale-balanced', 'Weigh'], ['magnifying-glass-chart', 'Analysis'], ['table-columns', 'Columns'], ['layer-group', 'Layers'],
    ['share-from-square', 'Share out'], ['rotate-left', 'Turn back'], ['file-arrow-down', 'File down'], ['code-fork', 'Fork'],
    ['download', 'Download'], ['badge-percent', 'Discount'], ['browser', 'Browser'], ['arrow-up', 'Up'], ['right-to-bracket', 'Enter'],
    ['tag', 'Tag']
  ].map(([icon, name], i) => ({ handle: 'Icon' + icon.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(''), name, cover: 'far fa-' + icon, bio: 'An icon of the site: its cover is the picture drawn.', under: [['Interface', 85 + i]] })),
  /** @type {any[][]} */ links: [],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[], after?: string }[]} */ skills: [
    // talking with an AI through replies (conversation.js; Shervin, 22 December 2026, 1:27 pm: "one conversation that never loses its thread")
    { key: 'ShowAConversationFromItsFirstNote', title: 'Show an AI the whole conversation a reply belongs to, from its first note on', when: 'When a note that asks an AI is a reply: what was said before it, oldest first.', refs: ['AIApps', 'AIFollowUps'], after: 'AnswerEveryNoteWell', words: `
{{each notes}}
{{if gap}}
({{gap}} more came here, and are not shown.)

{{end}}
#{{note}} by @{{by}}{{if you}} (you){{end}}{{if answers}}, a reply to #{{answers}}{{end}}{{if short}}, shortened{{end}}:
{{if hidden}}
(Kept to other readers than this reply, so its words are not shown.)
{{else}}
{{words}}
{{end}}
{{if parts}}
Its parts{{if about}}, of which the reply after it is about #{{about}}{{end}}:
{{end}}
{{each ideas}}
- #{{idea}}: {{says}}
{{end}}

{{end}}
{{if files}}
Attached from this conversation, before anything the note itself shows:
{{files}}
{{end}}` },
    { key: 'GoOnWithAConversation', title: 'Go on with a conversation as one person would, and never lose its thread', when: 'When a note that asks an AI is a reply, after the rules every answer is told.', refs: ['AIApps', 'AIFollowUps'], after: 'AnswerEveryNoteWell', words: `
The note is a reply. What was said before it is shown first, from the first note on. Go on with that conversation:
- Answer what the reply says or asks, with all that came before in mind. What was decided stands until somebody changes it, and a correction holds from then on.
- The notes marked (you) are your own. Build on them, and where you now see something differently, say so.
{{if about}}
- The reply is about #{{about}}, one part of a longer answer. Answer about that part.
{{end}}
- Do not say again what has been said, unless you are asked to.
- Be as long as the reply calls for, and no longer. To a thank-you, or a remark that asks for nothing, one friendly sentence is the whole answer: give it as the title, and leave the summary and the ideas empty.` },
    { key: 'MakeOnlyWhatAReplyAsksFor', title: 'Make a picture or a video again only when a reply asks for one, and change the one there is', when: 'When a note replies in a conversation that holds a picture or a video an AI made.', refs: ['MakePicture', 'MakeVideo', 'AIFollowUps'], after: 'AnswerEveryNoteWell', words: `
An AI made this in the conversation, and it is shown to you: {{made}}. Making a picture or a video costs the member money every time, so first see whether the reply asks for one.
- It asks for nothing to be made (a thank-you, an opinion, a question about what is shown): answer in words, and leave "pictures" and "videos" empty.
{{if pictures}}
- It asks for a picture to be changed: ask for one in "pictures", and say three things of it. "from": the @name of the picture to change. "change": what is to be different, and what stays as it is. "prompt": the whole picture as it should look then, in detail, for a picture model that has not seen the first one.
{{end}}
{{if videos}}
- It asks for a video to be changed: the same three things, in "videos".
- It asks for a video to go on: one in "videos", with "from", with "extend" in place of "change": what happens next, with "seconds": how long the added part is, and with "prompt": the whole video in detail.
- It asks for a picture to move: one in "videos", with "from": the @name of the picture, "change": what happens in it, and "prompt".
{{end}}
- It asks for another one, and not for a change: ask for it without "from".` },
  ],
};
