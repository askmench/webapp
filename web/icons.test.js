// Every icon the page draws is the cover of a user on the ledger. The page asks for an icon by name; the registry must
// hold a user for every name the page uses, so none is drawn from thin air.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const { ICONS } = require('../registry.js');
const src = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8'), known = new Set(ICONS.map(i => i[0]));
global.window = {}; require('./icons.js');
const named = new Set();
for (const m of src.matchAll(/\b(?:icon|pic|coverIcon)\((?:[^()]|\([^()]*\))*?'([a-z][a-z-]*)'\)/g)) named.add(m[1].replace(/-on$/, ''));
for (const m of src.matchAll(/icon\('([a-z][a-z-]*)'/g)) named.add(m[1].replace(/-on$/, ''));
const missing = [...named].filter(n => !known.has(n) && (window.MENCH_ICONS[n] || /icon\('/.test(src.slice(Math.max(0, src.indexOf("'" + n + "'") - 6), src.indexOf("'" + n + "'")))));
assert.deepStrictEqual(missing, [], 'icons the page draws with no user on the ledger (add them to ICONS in registry.js): ' + missing.join(', '));
for (const k of Object.keys(window.MENCH_ICONS)) assert(known.has(k.replace(/-on$/, '')), 'the free set draws "' + k + '", which has no user in ICONS');
console.log('icons: ' + named.size + ' names used by the page, each a user on the ledger');
