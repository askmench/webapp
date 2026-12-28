// No type of link is added beside the few there are (listed.js). Run: node linktypes.test.js      What Mench is, in full: https://mench.com/about
//
// A type says how two things are connected; what a link is about is said by the entity it names. The database takes a link only of a type
// that stands under one of the four kinds (@Follows, @Views, @Mentions, @Ideas), and the code places an entity on the ledger by tray.js alone.
'use strict';
const assert = require('assert'), tray = require('./tray'), { KIND } = require('./publish');
const WHY = 'is laid as a type of link. Say what the link is about by an entity it names, and give the link a type there is: listed.js says how, by an example of each';
const kinds = new Set([...Object.keys(KIND), ...Object.values(KIND).map(String), 'hiddentransaction']), kind = x => kinds.has(String(x).toLowerCase());
for (const u of tray.entities) assert.ok(!(u.under || []).some(x => kind(x[0])), '@' + u.handle + ' ' + WHY);
for (const [up, down] of [...tray.links, ...tray.his]) assert.ok(!kind(up), '@' + down + ' ' + WHY);
console.log('types of link: the code adds none');
