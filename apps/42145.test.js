// Dynamic profiles: whether a value fits its data type. (What Mench lists is read live, so it is checked against a database, not here.)
'use strict';
const assert = require('assert');
class Say extends Error {}
const { fits, TYPE } = require('./42145.js')({ q: async () => [], pub: { Say }, under: async () => [] });
const good = [[TYPE.url, 'https://mench.com/about'], [TYPE.url, 'mench.com'], [TYPE.decimal, '12'], [TYPE.decimal, '-3.5'], [TYPE.percent, '0.25'], [TYPE.percent, '1'], [TYPE.phone, '+1 (604) 555-0100'], [TYPE.date, '2026-12-08'],
  [TYPE.time, '2026-12-08 17:00'], [TYPE.email, 'a@b.co'], [TYPE.text, 'anything at all']];
const bad = [[TYPE.url, 'mench'], [TYPE.url, 'ana@mench.com'], [TYPE.url, 'javascript:alert(1)'], [TYPE.decimal, 'twelve'], [TYPE.decimal, '1e5x'], [TYPE.percent, '25'], [TYPE.percent, '-0.1'], [TYPE.phone, '555-0100'], [TYPE.phone, '1234567890123456'],
  [TYPE.date, 'next week sometime'], [TYPE.email, 'not an email']];
for (const [t, v] of good) assert.strictEqual(fits(t, v, 'It'), '', v + ' should fit');
for (const [t, v] of bad) assert.ok(/^It is /.test(fits(t, v, 'It')), v + ' should not fit');
console.log((good.length + bad.length) + ' profile checks passed');

// A site's left menu (a field whose data type is @DataMenuApps): the profile says how much it holds and who may change it, and
// changes nothing of it: it has a window of its own (apps/3904759.js). A fake Mench answers the questions asked
(async () => {
  const INCLUDE = 4230, SITE_KIND = 14870, PROFILE = 42775, FIELD = 900, MENU_TYPE = 901, wrote = [];
  const run = async sql => {
    if (/SELECT DISTINCT ON \(d\.entity_out\)/.test(sql)) return [{ id: SITE_KIND, handle: 'interactiondomain', name: 'Interaction Domain' }];
    if (/SELECT p\.entity_in AS id, p\.entity_out AS via/.test(sql)) return [{ id: PROFILE, via: SITE_KIND, type: INCLUDE, handle: 'WebsiteSettings', name: 'Website Settings', cover: '', bio: '', num: 1, place: 1 }];
    if (/SELECT l\.entity_in AS profile, l\.entity_out AS id/.test(sql)) return [{ profile: PROFILE, id: FIELD, handle: 'DefaultLeftMenu', name: 'Default Left Menu', cover: '', bio: 'The apps in the left menu.' }];
    if (/SELECT l\.entity_out AS field, l\.entity_in AS type/.test(sql)) return [{ field: FIELD, type: MENU_TYPE, value: '', handle: 'DataMenuApps', name: 'Menu Apps' }];
    if (/SELECT l\.entity_out AS id FROM mench\.active_links l WHERE l\.entity_in = ANY\(\$1::bigint\[\]\)/.test(sql)) return [{ id: MENU_TYPE }];
    if (/mench\.append/.test(sql)) wrote.push(sql); return [];
  };
  const P = require('./42145.js')({ q: async () => [], pub: { Say }, under: async () => [], menus: [{ type: async () => 777, of: async () => { throw new Error('asked for a menu of another type'); } }, { type: async () => MENU_TYPE, of: async (r, me) => ({ site: 'Genie', may: !!me.admin, on: true, apps: 21, widgets: 3 }) }] });
  const site = { id: 3 }, u = { id: 500 }, field = async me => P.shown(await P.of(run, me, u, site)).profiles[0].fields[0], f = await field({ id: 1, admin: true });
  assert.deepStrictEqual([f.kind, f.holds, f.locked, f.options], ['menu', { site: 'Genie', apps: 21, widgets: 3 }, undefined, []]);
  assert.strictEqual((await field({ id: 2 })).locked, true, 'offered to somebody who may not change it');
  assert.strictEqual(await P.save(run, site, { id: 1, admin: true }, u, { fields: { [FIELD]: { options: ['5'] } }, sure: true }), 0); assert.deepStrictEqual(wrote, [], 'the profile wrote a menu');
  const none = require('./42145.js')({ q: async () => [], pub: { Say }, under: async () => [], menus: [{ type: async () => MENU_TYPE, of: async () => null }] });
  assert.strictEqual((await none.of(run, { id: 1, admin: true }, u, site)).count, 0, 'an entity that is no site was given a menu');
  console.log('4 left menu checks passed');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });

// The start-up survey counts a Default Left Menu as shown, not as a field with an unknown data type
(async () => {
  const q = async (sql) => /SELECT l\.entity_out AS id FROM mench\.active_links l WHERE l\.entity_in = ANY/.test(sql) ? [{ id: 901 }]
    : /AS dynamic/.test(sql) ? [{ profile: 'WebsiteSettings', handle: 'interactiondomain', id: 14870, dynamic: true, field: false, types: null },
      { profile: 'WebsiteSettings', handle: 'DefaultLeftMenu', id: 900, dynamic: false, field: true, types: 'DataMenuApps:901' }] : [];
  const lines = await require('./42145.js')({ q, pub: { Say }, under: async () => [], menus: [{ type: async () => 901, of: async () => null }] }).survey();
  assert.deepStrictEqual(lines, ['@WebsiteSettings for @interactiondomain: @DefaultLeftMenu (DataMenuApps)']);
  console.log('the survey counts the Default Left Menu as shown');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });

// A choice of all that stands on a list, which the type of the field names (@Currency of a reservation): it offers what is on the list, and of a thing a connection keeps what its app says, to whoever reads the connection
(async () => {
  const INCLUDE = 4230, KIND = 800, PROFILE = 42775, FIELD = 900, SINGLE = 33331, LIST = 700; let asked = null;
  const run = async (sql, args) => {
    if (/SELECT DISTINCT ON \(d\.entity_out\)/.test(sql)) return [{ id: KIND, handle: 'Reservations', name: 'Reservations' }];
    if (/SELECT p\.entity_in AS id, p\.entity_out AS via/.test(sql)) return [{ id: PROFILE, via: KIND, type: INCLUDE, handle: 'Booking', name: 'Booking', cover: '', bio: '', num: 1, place: 1 }];
    if (/SELECT l\.entity_in AS profile, l\.entity_out AS id/.test(sql)) return [{ profile: PROFILE, id: FIELD, handle: 'PMSCurrency', name: 'Currency', cover: '', bio: '' }];
    if (/SELECT l\.entity_out AS field, l\.entity_in AS type/.test(sql)) return [{ field: FIELD, type: SINGLE, value: '@' + LIST, handle: 'DataSingleChoice', name: 'Single Choice' }];
    if (/SELECT l\.entity_out AS id FROM mench\.active_links l WHERE l\.entity_in = ANY\(\$1::bigint\[\]\)/.test(sql)) return [{ id: SINGLE }];
    if (/SELECT o\.entity_in AS field/.test(sql)) { asked = args[0]; return [[1, 'CanadianDollars', []], [2, 'USDollars', [55]]].map(([id, handle, links]) => ({ field: LIST, id, handle, name: handle, cover: '', bio: '', power: false, links })); }
    return [];
  };
  const of = async kept => { const P = require('./42145.js')({ q: async () => [], pub: { Say }, under: async () => [], open: kept && (async () => ({ values: new Map(), hidden: new Set(), kept })) }), f = P.shown(await P.of(run, { id: 1, admin: true }, { id: 500 }, { id: 3 })).profiles[0].fields[0]; return [f.kind, f.hint, f.options.map(o => o.handle + (o.on ? ' chosen' : ''))]; };
  assert.deepStrictEqual(await of(null), ['choice', '', ['CanadianDollars', 'USDollars chosen']]); assert.deepStrictEqual(asked, [LIST], 'what it offers was not asked of the list');
  assert.deepStrictEqual(await of({ born: 'Reservations', by: [{ handle: 'Guesty', name: 'Guesty', pms: 'Guesty' }] }), ['choice', '', ['USDollars chosen']]); assert.deepStrictEqual((await of({ born: 'Reservations', by: [] }))[2], [], 'told to somebody who does not read the connection');
  console.log('4 checks of a choice from a list passed');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });
