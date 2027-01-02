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
    if (/SELECT DISTINCT ON \(l2\.entity_out\)/.test(sql)) return [{ id: SITE_KIND, handle: 'interactiondomain', name: 'Interaction Domain' }];
    if (/SELECT l\.entity_in AS id, l\.entity_out AS via/.test(sql)) return [{ id: PROFILE, via: SITE_KIND, type: INCLUDE, handle: 'WebsiteSettings', name: 'Website Settings', cover: '', bio: '', num: 1, place: 1 }];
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
    if (/SELECT DISTINCT ON \(l2\.entity_out\)/.test(sql)) return [{ id: KIND, handle: 'Reservations', name: 'Reservations' }];
    if (/SELECT l\.entity_in AS id, l\.entity_out AS via/.test(sql)) return [{ id: PROFILE, via: KIND, type: INCLUDE, handle: 'Booking', name: 'Booking', cover: '', bio: '', num: 1, place: 1 }];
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

// A choice of a whole list that the field itself says: with the option as the number of its link (the currency of a space: @SaysOfTwo), or as what the list calls it (its time zone: a text as well). What is chosen anew takes the place of what was; what is
// given up is asked once more. Only one profile of the entity is asked for here. And a yes or no that keeps a rule of its own is not changed by whoever that does not let (`fixed`), who sees it where it says something alone, nor while it cannot be said (`wrong`)
(async () => {
  const { writes } = require('../tools/standin'), born = require('../born'), was = born.idOf, INCLUDE = 4230, SPACES = 800, OTHER = 801, PROFILE = 42775, [CUR, ZONE, SHUT] = [900, 901, 902], SINGLE = 33331, [MONEY, ZONES, TWO] = [700, 701, 600], F = { [CUR]: 'Currency', [ZONE]: 'Time zone', [SHUT]: 'Closed' }; born.idOf = async (q, h) => (h === 'SaysOfTwo' ? TWO : 0);
  let links = [{ id: 51, field: CUR, num: 1, value: null }, { id: 52, field: CUR, num: 2, value: null }, { id: 61, field: ZONE, num: null, value: 'America/Vancouver' }]; const wrote = [], asked = []; let next = 100;
  const run = async (sql, args) => {
    const w = writes(sql, args, c => { wrote.push([c.type === INCLUDE ? 'says' : 'takes back', c.entity_in ?? null, c.num ?? null, c.value ?? null, Number(c.replaces) || null]); links = links.filter(l => l.id !== Number(c.replaces)); if (c.type === INCLUDE) links.push({ id: ++next, field: Number(c.entity_in), num: c.num ?? null, value: c.value ?? null }); return next; }); if (w) return w;
    if (/SELECT DISTINCT ON \(l2\.entity_out\)/.test(sql)) return [{ id: SPACES, handle: 'Spaces', name: 'Spaces' }];
    if (/SELECT l\.entity_in AS id, l\.entity_out AS via/.test(sql)) { asked.push(/ AND l\.entity_in = \$2 /.test(sql) && args[1] === 42775); return [{ id: PROFILE, via: SPACES, type: INCLUDE, handle: 'Settings', name: 'Settings', cover: '', bio: '', num: 1, place: 1 }]; }
    if (/SELECT l\.entity_in AS profile, l\.entity_out AS id/.test(sql)) return Object.entries(F).map(([id, name]) => ({ profile: PROFILE, id, handle: name.replace(' ', ''), name, cover: '', bio: '' }));
    if (/SELECT l\.entity_out AS field, l\.entity_in AS type/.test(sql)) return [{ field: CUR, type: SINGLE, value: '@' + MONEY }, { field: ZONE, type: 7657, value: '' }, { field: ZONE, type: SINGLE, value: '@' + ZONES }, { field: SHUT, type: 7658, value: '' }].map(t => ({ handle: 'T', name: 'T', ...t, type: t.type === 7657 ? TYPE.text : t.type === 7658 ? TYPE.flag : t.type }));
    if (/SELECT l\.entity_in AS mark, l\.entity_out AS field/.test(sql)) return [{ mark: TWO, field: CUR }]; if (/SELECT l\.entity_out AS id FROM mench\.active_links l WHERE l\.entity_in = ANY\(\$1::bigint\[\]\)/.test(sql)) return [SINGLE, TYPE.text, TYPE.flag].map(id => ({ id }));
    if (/SELECT o\.entity_in AS field/.test(sql)) return [[MONEY, 1, 'CAD', 'cad'], [MONEY, 2, 'USD', 'usd'], [ZONES, 11, 'Vancouver Time', 'America/Vancouver'], [ZONES, 12, 'Ho Chi Minh City Time', 'Asia/Ho_Chi_Minh']].map(([field, id, name, called]) => ({ field, id, name, called, handle: name.replace(/ /g, ''), cover: '', bio: '', power: false, links: [] }));
    if (/SELECT l\.id, l\.entity_in AS field, l\.num, l\.value/.test(sql)) return links; if (/SELECT l\.id, l\.entity_in AS field, l\.value, l\.entity_creator AS creator/.test(sql)) return links.filter(l => l.field === SHUT); return [];
  };
  let keeps = [SHUT], not = ''; const P = require('./42145.js')({ q: async () => [], pub: { Say }, under: async () => [], fixed: async () => new Set(keeps), wrong: async (field, v, name, of) => (field === SHUT && of.id === 500 ? not : ''), holds: async () => new Map([[ZONE, 'Vancouver Time, as Company has it']]) }), me = { id: 1 }, u = { id: 500 }, site = { id: 3 };
  const now = async () => P.shown(await P.of(run, me, u, site, PROFILE)).profiles[0].fields, on = async () => (await now()).slice(0, 2).map(f => (f.options.find(o => o.on) || {}).name || ''), save = (fields, sure) => P.save(run, site, me, u, { fields, sure }, PROFILE).catch(e => e.list || e.message), f = await now();
  assert.deepStrictEqual([asked[0], f.map(x => [x.name, x.kind, !!x.whole, x.unsaid || '', !!x.locked]), await on()], [true, [['Currency', 'choice', true, '', false], ['Time zone', 'choice', true, 'Vancouver Time, as Company has it', false]], ['USD', 'Vancouver Time']], 'the newest of two stands');
  await save({ [CUR]: { options: ['1'] }, [ZONE]: { options: ['12'] }, [SHUT]: { on: true } }); assert.deepStrictEqual([wrote.splice(0).sort(), await on()], [[['says', CUR, 1, null, 52], ['says', ZONE, null, 'Asia/Ho_Chi_Minh', 61], ['takes back', null, null, null, 51]].sort(), ['CAD', 'Ho Chi Minh City Time']]);
  assert.strictEqual(await save({ [CUR]: { options: ['1'] } }), 0, 'what it says already is not written again'); assert.deepStrictEqual(await save({ [ZONE]: { options: [] } }), ['Time zone: Ho Chi Minh City Time']); assert.strictEqual(wrote.length, 0); await save({ [ZONE]: { options: [] } }, true); assert.deepStrictEqual(await on(), ['CAD', '']);
  const shut = async () => (await now()).filter(x => x.kind === 'flag').map(x => [!!x.on, !!x.locked]), press = on => save({ [SHUT]: { on } }, true); wrote.splice(0); keeps = []; not = 'Give it an administrator first'; assert.deepStrictEqual([await shut(), await press(true), wrote.length], [[[false, false]], not, 0]);
  not = ''; await press(true); assert.deepStrictEqual([wrote.splice(0), await shut()], [[['says', SHUT, null, null, null]], [[true, false]]]); keeps = [SHUT]; assert.deepStrictEqual([await shut(), await press(false), wrote.length], [[[true, true]], 0, 0], 'whoever may not change it reads that it is so'); born.idOf = was;

  // and as the page draws one: by name, and the time zones by the part of the world, those near at hand first
  const src = require('fs').readFileSync(require('path').join(__dirname, '42145.page.js'), 'utf8'), i = src.indexOf('  const clockIn = '), draw = new Function('esc', 'Hx', 'Tx', src.slice(i, src.indexOf('  const dpField = ', i)) + 'return dpWhole;')(String, (h, t) => t, (h, t) => t), zone = { ...f[1], options: f[1].options.map(o => ({ ...o, on: o.id === 11 })) }, html = draw(zone, []);
  assert.ok(html.includes('<option value="">Vancouver Time, as Company has it</option><optgroup label="The ones you use most"><option value="11" selected>Vancouver Time</option></optgroup><optgroup label="Asia"><option value="12">Ho Chi Minh City Time</option></optgroup>') && html.includes('data-was="11"') && !html.includes('undefined'), html);
  const money = draw(f[0], []); assert.ok(money.includes('<option value="">None chosen</option><option value="1">CAD</option><option value="2" selected>USD</option></select>') && !money.includes('optgroup'), money); console.log('11 checks of what a field itself says passed');
})().catch(e => { console.error('FAILED: ' + e.stack); process.exitCode = 1; });

// How its fields are drawn (apps/42145.page.js): one of a whole list as a list to choose from, in the editor of an entity as in the window of a project, which says what holds near it first
{
  const names = { document: { addEventListener() {} }, W: h => h, H: h => h, Tx: (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), Hx: (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()), esc: s => String(s ?? ''), coverIcon: () => '', pic: () => '', icon: () => '', longest: () => 100, webBox: () => '', LOOKS: {} };
  const { dpHtml, dpField } = new Function(...Object.keys(names), require('fs').readFileSync(require('path').join(__dirname, '42145.page.js'), 'utf8') + 'return { dpHtml, dpField };')(...Object.values(names));
  const zone = (id, called, on) => ({ id, handle: 'Z' + id, name: called.split('/')[1], called, on }), zones = { id: 7, handle: 'SpaceTimeZone', name: 'Time Zone', kind: 'choice', whole: true, type: { name: 'One' }, values: [], unsaid: 'As Canada has it', options: [zone(1, 'America/Vancouver'), zone(2, 'Europe/Paris', true), zone(3, 'Asia/Tokyo')] };
  const coin = { id: 8, handle: 'Currency', name: 'Currency', kind: 'choice', whole: true, type: { name: 'One' }, values: [], options: [{ id: 4, name: 'Euro' }, { id: 5, name: 'Dollar' }] }, words = { id: 9, handle: 'Motto', name: 'Motto', kind: 'text', input: 'text', type: { name: 'Text' }, values: [] }, shut = { id: 10, handle: 'Shut', name: 'Closed', about: 'Nobody above opens it.', kind: 'flag', type: { name: 'Yes or no' }, values: [], on: true };
  const editor = dpHtml({ profiles: [{ handle: 'P', name: 'Settings', cover: '', via: [], fields: [coin, zones, words] }, { universal: true, fields: [coin] }] });
  assert.deepStrictEqual([(editor.match(/<select/g) || []).length, (editor.match(/<textarea/g) || []).length, /<i>1\/3<\/i>/.test(editor), /<option value="">None chosen<\/option><option value="5">Dollar<\/option><option value="4">Euro<\/option>/.test(editor)], [3, 1, true, true], 'every field of every profile, each list by name');
  const near = dpField(zones, ['Asia/Tokyo']); assert.ok(near.indexOf('value="3"') < near.indexOf('value="1"') && /<option value="">As Canada has it<\/option>/.test(near) && /<option value="2" selected>/.test(near), 'what is near at hand first, and what holds while nothing is chosen'); const yes = dpField(shut); assert.ok(/data-dpflag checked data-was>/.test(yes) && /<small>Nobody above opens it\.<\/small>/.test(yes), yes); console.log('how a profile is drawn: passed');
}
