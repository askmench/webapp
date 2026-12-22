'use strict';
// The menus of Mench for Chrome: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ChromeFeatures', 'What Mench for Chrome does', 'far fa-puzzle-piece',
    'What Mench for Chrome does, as its page says it. The first line of each one\'s description says how.', [
    ['vault', 'Your credentials, where you sign in', 'On a sign-in page, the credentials your vault keeps for that site are offered in the field. Choose one and it is filled in. A password is fetched only when it is filled, one at a time.', { cover: 'far fa-key' }],
    ['save', 'Saved and updated when you say so', 'Sign in with a password your vault does not have, or change one, and Mench for Chrome asks whether to save it or update the one it keeps. It suggests a strong password on a sign-up page.', { cover: 'far fa-floppy-disk' }],
    ['snap', 'Snap any page', 'One press reads the page you are on: its key ideas, the sources it cites, and the sources and notes of Mench it speaks of. Post its key ideas with the page as a source.', { cover: 'far fa-camera' }],
    ['context', 'Save to your context', 'Right-click a page, or what you selected on it, and choose Save to my context on Mench: it opens here as a note to keep for your AIs, with the page it came from, limited to you until you choose who reads it. You read it and publish it yourself. From version 1.1.0.', { cover: 'far fa-bookmark' }]], { kind: 'facts', tips: true }),
  M('Browsers', 'Browsers', 'far fa-window',
    'The browsers Mench for Chrome runs in.', [
    ['edge', 'Edge'], ['brave', 'Brave'], ['opera', 'Opera'], ['chrome', 'Chrome']], { kind: 'names', names: true }),
  M('BrowserSystems', 'Systems', 'far fa-desktop',
    'The systems a connected browser can run on.', [
    ['mac', 'Mac'], ['windows', 'Windows'], ['chromeos', 'ChromeOS'], ['android', 'Android'], ['linux', 'Linux']], { kind: 'names', names: true }),
];
