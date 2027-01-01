// Where the forms of app 7929284 on mench.com, Inventory, are sent: the address that takes them, and what its code does with what comes (apps/6016312.trees.js). What each answer becomes stands on Mench, under @WhereAnswersGo.
// What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  InventoryItems: { to: 'inventory', with: { do: 'track' } },
  InventoryReports: { to: 'inventory', with: { do: 'ask' } },
  InventoryReport: { to: 'inventory', with: { do: 'check' }, zero: true }
};
