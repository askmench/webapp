'use strict';
// The menus of Forms: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('FormAnswers', 'Kinds of answer', 'far fa-input-text',
    'What a step of a form can ask for.', [
    ['single', 'One choice'], ['multi', 'Several choices'], ['text', 'Words'], ['number', 'A number'], ['date', 'A date'], ['url', 'A link'],
    ['file', 'Files to send']], { kind: 'names', names: true }),
  M('FormFields', 'Fields of a step', 'far fa-input-text',
    'What stands above the box of an answer that is typed.', [
    ['text', 'Your answer'], ['number', 'A number'], ['date', 'A date'], ['url', 'A web address']], { kind: 'names', names: true }),
  M('FormStillMissing', 'What a step still misses', 'far fa-circle-exclamation',
    'What a step of a form says is still missing, by the kind of answer.', [
    ['single', 'a choice'], ['multi', 'a choice'], ['file', 'a photo or a video'], ['sign', 'your signature'], ['text', 'your answer in words'],
    ['date', 'a date'], ['number', 'a number'], ['url', 'a web address']], { kind: 'names', names: true }),
  M('SignModes', 'How you sign', 'far fa-signature',
    'The two ways a note can be signed.', [
    ['type', 'Write it', 'Your full name stands for your signature.', { cover: 'far fa-keyboard' }],
    ['draw', 'Draw it', 'Your signature, drawn with a finger or the pointer.', { cover: 'far fa-pen' }]], { kind: 'choices' }),
  M('YesOrNo', 'Yes or no', 'far fa-circle-question',
    'The two answers of a question that has only two.', [['yes', 'Yes'], ['no', 'No']], { kind: 'choices', names: true }),
];
