// https://mench.com/@3904955 Mench Tests
// No type of link is added beside the few there are (listed.js). Run: node linktypes.test.js      What Mench is, in full: https://mench.com/about
//
// A type says how two things are connected; what a link is about is said by the entity it names. The database takes a link only of a type
// that stands under one of the four kinds (@Follows, @Views, @Mentions, @Ideas), and the code places an entity on Mench by tray.js alone.
'use strict';
const assert = require('assert'), tray = require('./tray'), { KIND } = require('./publish');
const WHY = 'is laid as a type of link. Say what the link is about by an entity it names, and give the link a type there is: listed.js says how, by an example of each';
const kinds = new Set([...Object.keys(KIND), ...Object.values(KIND).map(String), 'hiddenlinks']), kind = x => kinds.has(String(x).toLowerCase());
for (const u of tray.entities) assert.ok(!(u.under || []).some(x => kind(x[0])), '@' + u.handle + ' ' + WHY);
for (const [up, down] of [...tray.links, ...tray.his]) assert.ok(!kind(up), '@' + down + ' ' + WHY);
// What a list leaves out is blocked from it (listed.js, leftOut): no link that places something says that it is not there. Two still may: a project's payroll, where the entity says of a
// person whose pay they are left out of, which are two things and no list; and spaces.js, which reads what was said of whoever left a project before it was a Block
const fs = require('fs'), path = require('path'), OUT = { 'spaces.js': 1, 'apps/7687070.js': 1 };
for (const d of ['.', 'apps']) for (const f of fs.readdirSync(path.join(__dirname, d)).filter(f => /\.js$/.test(f) && !/\.test\.js$/.test(f)).map(f => path.posix.join(d, f)))
  for (const m of fs.readFileSync(path.join(__dirname, f), 'utf8').matchAll(/require\('\.{1,2}\/named'\)\(\{([^}]*)\}/g)) assert.ok(OUT[f] || !/\b(?:out|off|not|hidden): '/.test(m[1]), f + ' lets a link that places something say that it is left out. Block it from the list instead (listed.js, leftOut)');
console.log('types of link: the code adds none, and what a list leaves out is blocked from it');
