'use strict';
// The menus of Genie AI: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('GenieAITabs', 'Genie AI tabs', 'far fa-wand-magic-sparkles',
    'The tabs of Genie AI.', [
    ['chat', 'Chat', 'Ask Genie AI about your properties and your guests.'],
    ['waiting', 'Waiting for you', 'The answers Genie AI wrote for guests and set aside for you to read before they are sent.'],
    ['how', 'How it works', 'How Genie AI answers a guest, and what it reads to do so.']]),
  M('GenieMayTell', 'Who may be told', 'far fa-user-shield',
    'Who Genie AI may tell what a custom field holds.', [
    ['off', 'Nobody', 'Genie AI is not told it, so it tells nobody.'],
    ['anyone', 'Anyone who asks', 'Whoever asks about the listing.'],
    ['confirmed', 'A guest with a confirmed booking', 'A guest whose booking is confirmed.'],
    ['near', 'The same, near their stay', 'A guest whose booking is confirmed, from three days before the stay until it ends.']]),
  M('GenieFieldOf', 'What a custom field is of', 'far fa-list',
    'What the custom fields Genie AI may tell a guest belong to.', [['Reservations', 'Of a booking'], ['Listings', 'Of a listing']], { kind: 'names', names: true }),
  M('SkillAppliesTo', 'Applies to', 'far fa-house',
    'The properties a skill of Genie AI is used for.', [
    ['every', 'Every property Genie is on for in {}'], ['only', 'Only the properties I choose']], { kind: 'choices', names: true }),
];
