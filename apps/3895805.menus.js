'use strict';
// The menus of AI Settings: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('AIDoneBy', 'Who does it', 'far fa-robot',
    'Who does a feature of AI Settings, before one is chosen or by whichever model it answers with.', [
    ['default', 'Your default AI: {}'],
    ['each', 'Chosen for each note'],
    ['any', '{}, whichever model it answers with'],
    ['firstof', 'The AI model you connected first: {}'],
    ['first', 'The AI model you connected first', 'The same, when none answers yet.']], { kind: 'choices', names: true }),
  M('AIUsageColumns', 'Columns of AI Usage', 'far fa-table-columns',
    'The columns that count answers, tokens and cost, by app, by day and by month.', [
    ['answers', 'Answers'], ['input', '@InputTokens'], ['output', '@OutputTokens'], ['images', '@ImagesMade'], ['seconds', '@VideoSeconds'],
    ['cost', 'Cost']], { kind: 'columns' }),
  M('AIUsageModelColumns', 'Columns of how each model did', 'far fa-table-columns',
    'The columns of the table that says how each model did.', [
    ['model', 'Model'], ['answers', 'Answers'], ['best', '@BestAnswer'], ['seconds', '@AnswerSeconds'], ['failed', '@FailedAnswer'],
    ['cost', 'Cost an answer']], { kind: 'columns' }),
  M('AIUsageSplitColumns', 'Columns of who it was for', 'far fa-table-columns',
    'The columns of what your keys paid for, by who it was for and by who asked.', [
    ['who', 'Who it was for', 'Where your own answers say who they are billed to.'],
    ['asked', 'Who asked', 'Where somebody else asked with a key you share.'],
    ['answers', 'Answers'],
    ['cost', 'Cost']], { kind: 'columns', names: true }),
  M('AIAnswerTroubles', 'Why an answer did not come', 'far fa-circle-xmark',
    'What kept an AI from answering, as AI Usage says it.', [
    ['credit', 'out of credit'], ['busy', 'taking no more requests'], ['key', 'its key was refused'], ['empty', 'an empty answer'],
    ['batch', 'its batch did not come back'], ['error', 'an error'], ['restart', 'the server restarted before it answered'],
    ['again', 'the server restarted before it answered: it is being asked again']], { kind: 'states', names: true }),
  M('AnswerFacts', 'What an answer took', 'far fa-gauge',
    'What stands under each answer when several AI answered the same question.', [
    ['in', 'Tokens in'], ['out', 'Tokens out'], ['cost', 'Cost'], ['seconds', 'Seconds']], { kind: 'facts' }),
  M('RankingColumns', 'Columns of a ranking', 'far fa-table-columns',
    'The columns of a ranking, before the answers themselves.', [['thing', '@RankedThings'], ['place', 'Place'], ['mean', 'Average']], { kind: 'columns', names: true }),
];
