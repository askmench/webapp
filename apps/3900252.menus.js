'use strict';
// The menus of Reviews: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('RatingsTabs', 'Ratings tabs', 'far fa-star',
    'The tabs of the ratings guests left: what each one shows of them.', [
    ['ratings', 'Ratings', 'Every rating, the latest first.'],
    ['listings', '@Listings'],
    ['patterns', 'Patterns', 'What the ratings find lacking again and again, with the tasks suggested for it.'],
    ['connections', '@PMSConnections'],
    ['channels', 'Channels', 'The ratings by the channel they came through.']]),
  M('RatingsScore', 'Every rating', 'far fa-star-half-stroke',
    'The scores the ratings can be narrowed to, in groups.', [
    ['', 'Every rating', 'Every rating, whatever its score.'],
    ['perfect', 'Perfect or not', 'The 10s, and everything else.', { kids: [
      ['eq10', 'Perfect: 10 out of 10'],
      ['lt10', 'Imperfect: below 10']] }],
    ['up', 'And up', 'This score, and the ones above it.', { kids: [
      ['ge9', '9 and up'],
      ['ge8', '8 and up'],
      ['ge7', '7 and up'],
      ['ge6', '6 and up'],
      ['ge5', '5 and up']] }],
    ['below', 'Below', 'The scores under this one.', { kids: [
      ['lt9', 'Below 9'],
      ['lt8', 'Below 8'],
      ['lt7', 'Below 7'],
      ['lt6', 'Below 6'],
      ['lt5', 'Below 5']] }],
    ['one', 'One rating', 'This score alone.', { kids: [
      ['eq9', 'Only 9'],
      ['eq8', 'Only 8'],
      ['eq7', 'Only 7'],
      ['eq6', 'Only 6'],
      ['eq5', 'Only 5'],
      ['eq4', 'Only 4'],
      ['eq3', 'Only 3'],
      ['eq2', 'Only 2'],
      ['eq1', 'Only 1']] }],
    ['range', 'Between two ratings', 'From one score to another.']], { kind: 'choices' }),
  M('RatingsNarrow', 'Ratings filters', 'far fa-filter',
    'What the ratings can be narrowed by. Each says what it shows before one is chosen.', [
    ['channel', 'Every channel'], ['connection', 'Every connection'], ['listing', 'Every listing'], ['pattern', 'Every pattern']], { kind: 'filters', names: true }),
  M('RatingsPatternColumns', 'Columns of the patterns', 'far fa-table-columns',
    'The columns of the table that says what guests find lacking.', [
    ['pattern', 'Pattern'], ['lacking', 'Found lacking'], ['latest', 'Among the latest {}'], ['average', 'Their average'], ['praised', 'Praised'],
    ['suggested', 'Suggested tasks'], ['made', 'Tasks made'], ['done', 'Done']], { kind: 'columns' }),
  M('RatingsConnectionColumns', 'Columns by connection', 'far fa-table-columns',
    'The columns of the ratings by connection.', [
    ['connection', '@PMSConnections'], ['ratings', 'Ratings'], ['average', 'Average, out of 10'], ['latest', 'Latest rating']], { kind: 'columns' }),
  M('RatingsChannelColumns', 'Columns by channel', 'far fa-table-columns',
    'The columns of the ratings by channel.', [
    ['channel', 'Channel'], ['listings', 'Active listings'], ['ratings', 'Ratings'], ['average', 'Average, out of 10'], ['latest', 'Latest rating']], { kind: 'columns' }),
  M('RatingFacts', 'What a rating is tied to', 'far fa-circle-info',
    'What the window of one rating says of it, line by line.', [
    ['listing', 'Listing'], ['reservation', 'Reservation'], ['guest', 'Guest'], ['channel', 'Channel'], ['received', 'Received'],
    ['categories', 'Category scores']], { kind: 'facts' }),
];
