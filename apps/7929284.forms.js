// What the forms of app 7929284 on mench.com, Inventory, sends (apps/6016312.trees.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  InventoryItems: { app: 'Inventory', to: 'inventory', with: { do: 'track' }, fields: { name: 'text', should: 'InventoryColumnsShouldBe', listings: 'GenieActivated' } },
  InventoryReports: { app: 'Inventory', to: 'inventory', with: { do: 'ask' }, fields: { listings: 'GenieActivated', who: 'Members', due: 'DueDate', note: 'text' } },
  InventoryReport: { app: 'Inventory', to: 'inventory', with: { do: 'check' }, zero: true, fields: { home: 'InventoryReports', counts: 'InventoryItems', note: 'text' } },
};
