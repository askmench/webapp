// apps/31912.js, the dropdowns: an entry has the picture of its entity. A type of link (Report, Mute) wears the mark it is written with, which is no
// icon, so it has the one that its place in the dropdown says; and none where that place says anything else.
// Run: node apps/31912.dropdowns.test.js. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), ID = require('../ids');
const entry = (id, name, cover, value = '') => ({ id, name, cover, value });
const LISTS = { [ID.DROPDOWNS]: [entry(ID.ENTITY_DROPDOWN, 'Entity Dropdown', 'far fa-ellipsis')], [ID.ENTITY_DROPDOWN]: [entry(ID.HISTORY, 'History', 'far fa-history', 'far fa-bell'), entry(ID.MUTE, 'Mute', '-@', 'far fa-bell-slash'),
  entry(ID.BLOCK, 'Block', '!@'), entry(ID.REPORT_ENTITY, 'Report Entity', '?@', 'since May'), entry(77, 'A thing this code cannot do', 'far fa-user')] };
const manage = require('./31912')({ q: async () => [], under: async id => LISTS[id] || [], pub: { Say: Error, Refuse: Error, types: async () => ({ kinds: [] }) }, legend: async () => ({}) });
manage.menus().then(m => {
  assert.deepStrictEqual(m.entity.items.map(i => [i.does, i.name, i.cover]), [['history', 'History', 'far fa-history'], ['mute', 'Mute', 'far fa-bell-slash'], ['block', 'Block', ''], ['reportEntity', 'Report Entity', '']]);
  console.log('31912.dropdowns.test.js: the icons of a dropdown');
}).catch(e => { console.error(e); process.exitCode = 1; });
