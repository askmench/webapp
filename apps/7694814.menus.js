'use strict';
// The menus of Context: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ContextFrom', 'Where a piece of context is from', 'far fa-layer-group',
    'The groups the Context Hub lists what an AI is told in, by whose it is.', [
    ['site', 'Set by this site'], ['project', 'Set by your teams'], ['own', 'Yours'], ['saved', 'Saved from others'], ['pack', 'From packs you use']]),
  M('ContextShow', 'Items shown', 'far fa-filter',
    'What the items of the Context Hub can be narrowed to. The kinds of item stand after the first.', [
    ['all', 'All'],
    ['look', 'Worth a look', 'The items something is to be said about.'],
    ['off', 'Switched off', 'The items told to no answer.']], { kind: 'choices' }),
  M('ContextReaders', 'Who a piece of context is told for', 'far fa-eye',
    'Whose answers a piece of context may feed. The first line of each one\'s description is what is said when the pointer rests on it.', [
    ['me', 'Only you', 'Told only for a note limited to you, so no answer others read is fed by it'],
    ['some', 'Limited', 'Told only for a note with the same limits, so the same people read the answer'],
    ['all', 'Everyone', 'Open to everyone, so it is told for any note of yours']], { kind: 'states', names: true, tips: true }),
  M('ContextFlags', 'What is worth a look', 'far fa-flag',
    'Why an item of the Context Hub is worth a look. The first line of each one\'s description is what is said when the pointer rests on it.', [
    ['cut', 'Cut short', 'Longer than one answer is told: only its first {} characters are sent'],
    ['repeated', 'Repeated', 'Another item of the same kind says the same words'],
    ['lapsed', 'Lapsed', 'Its expiry date has passed, so it is told to no answer. Still true? Switch it on to keep it, or set a new date'],
    ['review', 'Still true?', 'Its review date has come. Have a look, then set a new date or take the date off'],
    ['unused', 'Unused', 'Not told to any answer in the last {} days']], { kind: 'states', names: true, tips: true }),
  M('ContextSums', 'The Context Hub in numbers', 'far fa-chart-simple',
    'The numbers at the top of the Context Hub. The first line of each one\'s description is what is said when the pointer rests on it.', [
    ['on', 'Items switched on', 'The items that are told to an answer when they apply.'],
    ['tokens', 'Tokens if all of it were told', 'The characters of every item that is on, divided by {}. One answer is told only what applies to its note.'],
    ['told', 'Items told, last {} days', 'About {} tokens in all'],
    ['cost', 'Taken to have cost', 'The tokens told, at the input price of the model that answered, where it is priced in US dollars. Part of what those answers cost, not added to it.']], { kind: 'facts', tips: true }),
  M('ContextOfASource', 'One source in numbers', 'far fa-chart-simple',
    'The numbers Context says of one source.', [
    ['posts', 'Open notes'],
    ['tokens', 'Tokens in them', 'Their characters divided by four.'],
    ['context', 'Notes of context'],
    ['yours', 'yours']], { kind: 'facts' }),
  M('ContextLinked', 'Linked sources', 'far fa-diagram-project',
    'How the sources beside one source are linked to it.', [
    ['above', 'Placed under'], ['below', 'Under it'], ['beside', 'Named beside it']], { kind: 'facts' }),
  M('ContextThatDay', 'What happens on that day', 'far fa-calendar-xmark',
    'What becomes of something your AIs are told, on the day set for it. The first line of each one\'s description is said under it.', [
    ['expires', 'It expires', 'From the end of that day it is told to no answer, as if you had switched it off. It stays in this list as lapsed.'],
    ['review', 'Ask me if it is still true', 'It is told as before. From that day this list marks it for a look.']], { kind: 'choices', tips: true }),
];
