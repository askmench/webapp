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
  ].map(([icon, name], i) => ({ handle: 'Icon' + icon.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(''), name, cover: 'far fa-' + icon, bio: 'An icon of the site: its cover is the picture drawn.', under: [['Interface', 85 + i]] })).concat([
    // the menu of a team, in Teams (apps/5734145.page.js; Shervin, 22 December 2026, 1:28 pm). The newer of two with one number stands first
    { handle: 'TeamMenuMoveUnder', name: 'Move under…', cover: 'far fa-arrow-turn-down-right', under: [['TaskTeamMenu', 2]], bio: 'Puts the team under another one, or at the top.' },
    { handle: 'TeamMenuAddUnder', name: 'Add a team under it', cover: 'far fa-plus', under: [['TaskTeamMenu', 2]], bio: 'Makes a new team under this one. A name is all it needs.' }]),
  /** @type {any[][]} */ links: [],
  /** @type {Record<string, string>} */ texts: {},
  /** @type {{ key: string, title: string, when: string, words: string, refs?: string[], leads?: string[] }[]} */ skills: [],
};
