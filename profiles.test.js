// Dynamic profiles: whether a value fits its data type. (What the ledger lists is read live, so it is checked against a database, not here.)
'use strict';
const assert = require('assert');
class Say extends Error {}
const { fits, TYPE } = require('./profiles.js')({ q: async () => [], pub: { Say }, under: async () => [] });
const good = [[TYPE.url, 'https://mench.com/about'], [TYPE.decimal, '12'], [TYPE.decimal, '-3.5'], [TYPE.percent, '0.25'], [TYPE.percent, '1'], [TYPE.phone, '+1 (604) 555-0100'], [TYPE.date, '2026-12-08'],
  [TYPE.time, '2026-12-08 17:00'], [TYPE.email, 'a@b.co'], [TYPE.text, 'anything at all']];
const bad = [[TYPE.url, 'mench.com'], [TYPE.url, 'javascript:alert(1)'], [TYPE.decimal, 'twelve'], [TYPE.decimal, '1e5x'], [TYPE.percent, '25'], [TYPE.percent, '-0.1'], [TYPE.phone, '555-0100'], [TYPE.phone, '1234567890123456'],
  [TYPE.date, 'next week sometime'], [TYPE.email, 'not an email']];
for (const [t, v] of good) assert.strictEqual(fits(t, v, 'It'), '', v + ' should fit');
for (const [t, v] of bad) assert.ok(/^It is /.test(fits(t, v, 'It')), v + ' should not fit');
console.log((good.length + bad.length) + ' profile checks passed');

// A site's Default Left Menu (16 December 2026): a field whose data type is @DataMenuApps is answered by checking apps.
// A fake ledger answers the questions the profile asks; the menu's apps and their saving are the server's (leftmenu.js).
(async () => {
  const INCLUDE = 4230, SITE_KIND = 14870, PROFILE = 42775, FIELD = 900, MENU_TYPE = 901;
  const run = async (sql) => {
    if (/SELECT DISTINCT ON \(d\.user_out\)/.test(sql)) return [{ id: SITE_KIND, handle: 'chaindomain', name: 'Chain Domain' }];
    if (/SELECT p\.user_in AS id, p\.user_out AS via/.test(sql)) return [{ id: PROFILE, via: SITE_KIND, type: INCLUDE, handle: 'WebsiteSettings', name: 'Website Settings', cover: '', bio: '', num: 1, place: 1 }];
    if (/SELECT f\.user_in AS profile, f\.user_out AS id/.test(sql)) return [{ profile: PROFILE, id: FIELD, handle: 'DefaultLeftMenu', name: 'Default Left Menu', cover: '', bio: 'The apps in the left menu.' }];
    if (/SELECT t\.user_out AS field, t\.user_in AS type/.test(sql)) return [{ field: FIELD, type: MENU_TYPE, value: '', handle: 'DataMenuApps', name: 'Menu Apps' }];
    if (/SELECT l\.user_out AS id FROM mench\.links l WHERE l\.user_in = ANY\(\$1::bigint\[\]\)/.test(sql)) return [{ id: MENU_TYPE }];
    return [];
  };
  const apps = () => [{ id: 5, handle: 'Search', name: 'Search', cover: '', about: 'Find', on: true }, { id: 6, handle: 'saved', name: 'Saved', cover: '', about: '', on: false }, { id: 9, handle: 'Listings', name: 'Listings', cover: '', about: '', on: true }];
  const widgets = () => [{ id: 70, handle: 'AIChats', name: 'AI Chats', cover: '', about: '', on: true }, { id: 72, handle: 'TrendingPosts', name: 'Trending Posts', cover: '', about: '', on: false }];
  const saved = [];
  const P = require('./profiles.js')({ q: async () => [], pub: { Say }, under: async () => [],
    menu: { type: async () => MENU_TYPE, options: async () => ({ apps: apps(), widgets: widgets() }),
      save: async (r, site, me, u, options, want, more) => { saved.push({ by: me.id, user: u.id, want: [...want].sort((a, b) => a - b), order: more.order, widgetsOn: more.widgetsOn, widgets: more.widgets.length }); return 2; } } });
  const admin = { id: 1, admin: true }, member = { id: 2, admin: false }, site = { id: 3 }, u = { id: 500 };
  let n = 0;
  const p = await P.of(run, admin, u, site), f = p.profiles[0].fields[0];
  assert.deepStrictEqual([f.kind, f.multi, f.locked, f.options.map(o => [o.id, o.on])], ['menu', true, false, [[5, true], [6, false], [9, true]]]); n++;
  const shown = P.shown(p).profiles[0].fields[0];
  assert.deepStrictEqual([shown.kind, shown.options.map(o => o.name)], ['menu', ['Search', 'Saved', 'Listings']], 'the page is sent the apps, checked or not'); n++;
  assert.strictEqual((await P.of(run, member, u, site)).profiles[0].fields[0].locked, true, 'changed by holders of Ideation alone'); n++;
  // adding Saved: written at once
  assert.strictEqual(await P.save(run, site, admin, u, { fields: { [FIELD]: { options: ['5', '6', '9'] } } }), 2); n++;
  assert.deepStrictEqual(saved.pop(), { by: 1, user: 500, want: [5, 6, 9], order: [5, 6, 9], widgetsOn: [70], widgets: 2 }, 'the widgets as they were, when the page sends none'); n++;
  // taking Listings out: asked once more first, then written
  await assert.rejects(P.save(run, site, admin, u, { fields: { [FIELD]: { options: ['5'] } } }), e => e instanceof P.Ask && e.list.join() === 'Default Left Menu: Listings'); n++;
  assert.strictEqual(saved.length, 0, 'nothing is written while it is asked'); n++;
  await P.save(run, site, admin, u, { fields: { [FIELD]: { options: ['5'] } }, sure: true });
  assert.deepStrictEqual(saved.pop(), { by: 1, user: 500, want: [5], order: [5], widgetsOn: [70], widgets: 2 }); n++;
  // none at all, or an app that is not offered, or a member without Ideation
  await assert.rejects(P.save(run, site, admin, u, { fields: { [FIELD]: { options: ['77'] } } }), e => e instanceof Say && /needs at least one app/.test(e.message)); n++;
  assert.strictEqual(await P.save(run, site, member, u, { fields: { [FIELD]: { options: ['5'] } } }), 0); n++;
  assert.strictEqual(saved.length, 0); n++;
  // the widgets (16 December, 1:35 am): sent to the page with the apps; the order of both is what the page sends
  const sw = P.shown(p).profiles[0].fields[0].widgets;
  assert.deepStrictEqual(sw.map(w => [w.name, !!w.on]), [['AI Chats', true], ['Trending Posts', false]]); n++;
  await P.save(run, site, admin, u, { fields: { [FIELD]: { options: ['9', '5'], widgets: ['72', '70'] } } });
  assert.deepStrictEqual(saved.pop(), { by: 1, user: 500, want: [5, 9], order: [9, 5], widgetsOn: [72, 70], widgets: 2 }, 'Listings put before Search, Trending Posts turned on before AI Chats'); n++;
  // a widget turned off is asked about once more, as an app taken out is
  await assert.rejects(P.save(run, site, admin, u, { fields: { [FIELD]: { options: ['5', '9'], widgets: [] } } }), e => e instanceof P.Ask && e.list.join() === 'Default Left Menu: AI Chats'); n++;
  await P.save(run, site, admin, u, { fields: { [FIELD]: { options: ['5', '9'], widgets: ['999'] } }, sure: true });
  assert.deepStrictEqual(saved.pop().widgetsOn, [], 'a widget that is not one is not kept'); n++;
  console.log(n + ' Default Left Menu checks passed');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });

// The start-up survey counts a Default Left Menu as shown, not as a field with an unknown data type (16 December 2026)
(async () => {
  const q = async (sql) => /SELECT l\.user_out AS id FROM mench\.links l WHERE l\.user_in = ANY/.test(sql) ? [{ id: 901 }]
    : /AS dynamic/.test(sql) ? [{ profile: 'WebsiteSettings', handle: 'chaindomain', id: 14870, dynamic: true, field: false, types: null },
      { profile: 'WebsiteSettings', handle: 'DefaultLeftMenu', id: 900, dynamic: false, field: true, types: 'DataMenuApps:901' }] : [];
  const lines = await require('./profiles.js')({ q, pub: { Say }, under: async () => [], menu: { type: async () => 901, options: async () => [], save: async () => 0 } }).survey();
  assert.deepStrictEqual(lines, ['@WebsiteSettings for @chaindomain: @DefaultLeftMenu (DataMenuApps)']);
  console.log('the survey counts the Default Left Menu as shown');
})().catch(e => { console.error('FAILED: ' + e.message); process.exitCode = 1; });
