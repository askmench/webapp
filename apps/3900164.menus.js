'use strict';
// The menus of Connectors: every row of tabs, choice of a filter, order, column, state and kind it shows, each a source on the
// ledger placed under its menu (menus.js says how, and what M takes). The page draws them from the ledger; a name here is
// what its source was born with, once, as @Shervin (21 and 22 December 2026), and what the ledger says since is what shows.
// What Mench is: https://mench.com/about
module.exports = M => [
  M('ConnectionStages', 'Stages of a connection', 'far fa-link',
    'What the connections of Connectors stand under, by how each one is doing.', [
    ['errors', 'Connection Errors', '', { cover: 'far fa-circle-xmark' }], ['initiating', 'Initiating'], ['live', 'Live Connections']], { kind: 'names', names: true }),
  M('HowFarBack', 'How far back should I go?', 'far fa-clock-rotate-left',
    'How much of what is already there a new connection of a mailbox or a phone number brings in.', [['1', '1 day'], ['7', '1 week'], ['30', '1 month']], { kind: 'choices', names: true }),
  M('PhoneAnsweredHere', 'A number answered on Mench', 'far fa-phone',
    'What of a phone number can be answered on Mench, each switched by itself.', [
    ['chats', 'Answered on Mench', 'The messages of a WhatsApp number.'],
    ['assistant', '@PMSAssistant'],
    ['texts', 'Texts answered on Mench'],
    ['calls', 'Calls answered on Mench']], { kind: 'choices', names: true }),
  M('ChangeColumns', 'A change, before it is sent', 'far fa-table-columns',
    'The columns of a change to a listing before it is sent to the app it is kept in.', [['now', 'Now'], ['after', 'After']], { kind: 'columns', names: true }),
  'ConnectorPermissions',
];
