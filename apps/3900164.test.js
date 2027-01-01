// Tests for apps/3900164.js: what a preview keeps of what it read, and the spaces of a connection. Run: node apps/3900164.test.js
// (Making a connection, sealing and removal are written through Mench, so they are checked against a database, not here.)
'use strict';
const assert = require('assert');
const { coverage } = require('./3900164'), { writes } = require('../tools/standin');

// the list of Connectors asks of every connection at once, and of none by itself: asked of one after another it took seconds to open
{ const text = require('fs').readFileSync(__dirname + '/3900164.js', 'utf8'), list = text.slice(text.indexOf('  async function state('), text.indexOf('/* ---------- the company a connection imports for')); assert.ok(list.length > 5000 && /openOfEach\(each/.test(list));
  assert.deepStrictEqual([...list.matchAll(/for \(const c of (?:mine|theirs|each)\) \{[\s\S]*?\n {4}\}/g)].filter(m => /\bawait\b/.test(m[0])), []); }

const rows = [
  { _id: 'a1', title: 'Loft', address: { city: 'Vancouver', full: '1 Example St' }, tags: ['x', 'y'], prices: { cleaningFee: 0, currency: 'CAD' }, wifiName: '', owners: [], integrations: [{ platform: 'airbnb2', externalId: '123' }], secretNote: null },
  { _id: 'a2', title: 'House', address: { city: 'Vancouver' }, tags: [], prices: { currency: 'CAD' }, wifiName: 'net', integrations: [{ platform: 'bookingCom' }, { platform: 'airbnb2', externalId: '9' }], byId: { '64a000000000000000000ca1': { n: 1 }, '64a000000000000000000ca2': { n: 2 } } }
];
const got = coverage(rows), of = path => (got.find(f => f.path === path) || {}).filled || 0;

// how many of the rows hold something at each path: an empty text, an empty list and a null hold nothing, a zero does
assert.deepStrictEqual([of('_id'), of('title'), of('address.city'), of('address.full'), of('wifiName'), of('tags[]'), of('owners[]'), of('secretNote')], [2, 2, 2, 1, 1, 1, 0, 0]);
assert.strictEqual(of('prices.cleaningFee'), 1, 'a zero is a value');
// a list of objects is read through: a row counts once for a path, however many of its entries hold it
assert.deepStrictEqual([of('integrations[]'), of('integrations[].platform'), of('integrations[].externalId')], [2, 2, 2]);
// a key that is an id stands for all such keys, so the names of fields never carry one
assert.strictEqual(of('byId.{id}.n'), 1);
assert.ok(!got.some(f => /64a0/.test(f.path)));
// nothing but names and counts leaves: no value of any row is in what is kept
const kept = JSON.stringify(got);
for (const value of ['Loft', 'House', 'Vancouver', 'Example St', 'airbnb2', 'CAD', 'net']) assert.ok(!kept.includes(value), value + ' was kept');
assert.ok(got.every(f => Object.keys(f).join() === 'path,filled' && Number.isInteger(f.filled)));
// a reading the clock started that found nothing new is not written, unless the one before it failed: what is known of the connection would go on being that
{ const run = (o = {}) => ({ state: 'done', interactions: 0, kinds: [{ state: 'done' }], ...o }), same = require('./3900164').reported; assert.deepStrictEqual([same(run(), true, null), same(run(), true, { state: 'done' }), same(run(), false, null), same(run(), true, { state: 'failed' }), same(run({ interactions: 2 }), true, null), same(run({ state: 'failed' }), true, null), same(run({ kinds: [{ state: 'failed' }] }), true, null)], [false, false, true, true, true, true, true]); }
// an app that only answers questions has no kind anybody is asked about: it may be looked at, and changed where it takes a change. Of any other, what was not said is none
{ const { unasked } = require('./3900164'), of = [{ born: 'PMSAccount' }]; assert.deepStrictEqual([unasked(of, 'PMSAccount', false, false), unasked(of, 'PMSAccount', false, true), unasked(of, 'Listings', false, true), unasked([...of, { born: 'Listings' }], 'PMSAccount', true, true), unasked([{ born: 'PMSTexts' }], 'PMSAccount', false, false)], ['read', 'write', 'none', 'none', 'none']); }
// the fullest fields come first
assert.ok(got[0].filled >= got[got.length - 1].filled);
// a list of plain values (tags) is counted as values, and nothing at all gives nothing
assert.deepStrictEqual(coverage(['Downtown', 'House', '']), [{ path: '(value)', filled: 2 }]);
assert.deepStrictEqual(coverage([]), []);
assert.deepStrictEqual(coverage(null), []);
// a very wide object is cut to the fields most often filled
assert.strictEqual(coverage([Object.fromEntries(Array.from({ length: 900 }, (_, i) => ['f' + i, 1]))]).length, 300);
console.log('13 preview checks passed');

/* The spaces of a connection, chosen again from its row. fay runs Ops, cal is in it; under it stands Canada, which eve runs, and
   under that Cleaning, with dee; fay and uma are in USA. The connection is in Canada and USA. */
const spaces = require('../spaces'), P = { fay: 51, eve: 52, uma: 54, cal: 55, dee: 56, boss: 99 }, T = { Ops: 1, Canada: 2, Cleaning: 3, USA: 5 };
class Say extends Error {} class Refuse extends Error {}
function app({ by = 'fay', of = ['Canada', 'USA'], every = null } = {}) {
  spaces.stub([{ id: 1, handle: 'Ops', people: { 51: 'admin', 55: 'member' } }, { id: 2, handle: 'Canada', up: 1, people: { 52: 'admin' } }, { id: 3, handle: 'Cleaning', up: 2, people: { 56: 'member' } }, { id: 5, handle: 'USA', people: { 51: 'member', 54: 'admin' } }], { admins: [99] });
  const wrote = [], named = Object.entries({ ...P, ...T }).map(([handle, id]) => ({ id, handle, name: handle, cover: '' })), born = new Map();
  const run = async (sql, args = []) => {
    const interaction = writes(sql, args, c => { wrote.push(c.replaces ? 'taken back ' + c.replaces : 'placed under ' + c.entity_in + (c.num ? ', for ' + c.num : '')); return 9000 + wrote.length; }); if (interaction) return interaction;
    if (Array.isArray(args[0]) && String(args[0][0]).startsWith('@')) return args[0].map(h => ({ born: h.slice(1), id: born.get(h) || (born.set(h, 1000 + born.size), born.get(h)), live: true }));
    if (/ARRAY\(SELECT k\.num/.test(sql)) return args[3] === P[by] && !/<>/.test(sql.split('c.entity_creator')[3] || '') ? [{ id: 800, handle: 'GuestyNorth', name: 'Guesty North', cover: '', creator: P[by], pms: 700, site: 90, company: T[of[0]] || P[by], companies: of.length ? of.map(h => T[h]) : [P[by]] }] : [];
    if (/^SELECT l\.entity_in AS list/.test(sql)) return [{ list: args[0][0], id: 700, handle: 'Hostaway', born: 'hostaway', name: 'Hostaway', cover: '' }];
    if (/FROM mench\.active_entities u WHERE u\.id = \$1/.test(sql)) return [{ id: args[0], handle: 'PMSApps', born: 'pmsapps', name: 'PMS' }];
    if (/FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return named.filter(u => args[0].includes(u.id));
    if (/^SELECT id, num FROM mench\.active_links/.test(sql)) return (of.length ? of.map(h => T[h]) : [P[by]]).map(num => ({ id: 8000 + num, num }));
    if (/^SELECT id FROM mench\.active_links l WHERE l\.entity_in = \$1 AND l\.entity_out = \$2 AND l\.entity_type/.test(sql)) return [{ id: 8100 + args[0] }];
    return []; };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: await run(sql, args) }), release() {} }) };
  const a = require('./3900164')({ pool, q: run, pub: { Say, Refuse, INCLUDE: 4230, REMOVAL: 44395 }, asks: async me => me.id === 99, home: 1 });
  a.onHome(async () => every);
  return { wrote, place: (to, more = {}, who = by) => a.shareWith({ id: 90 }, { id: P[who], handle: who }, { do: 'place', connection: 'GuestyNorth', spaces: to, ...more }) };
}
// its row: the first space by name and how many more; whoever made it presses it, and somebody who only reads it sees which spaces they read it through
const page = f => require('fs').readFileSync(require('path').join(__dirname, f), 'utf8'), cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
const row = new Function('W', 'esc', 'pic', 'icon', 'n', cut(page('3900164.page.js'), '  const pmsSpaces = (c, shared) => {', '  const pmsCard = (c, r, shared') + 'return pmsSpaces;')(h => ({ Workspaces: 'Spaces', NewNoteJustMe: 'Just me' })[h], String, () => '', () => '', String);
const says = (...c) => { const h = row(...c); return [/^<button[^>]* data-pmsspaces="G"/.test(h) ? 'pressed' : 'read', (h.match(/ title="([^"]*)"/) || [])[1], h.replace(/<[^>]*>/g, ' ').trim().replace(/\s+/g, ' ')]; }, t = name => ({ handle: name, name });
assert.deepStrictEqual([says({ handle: 'G', company: {}, spaces: [t('Canada'), t('USA'), t('Ops')] }), says({ handle: 'G', company: {}, spaces: [t('Canada')] }), says({ handle: 'G', company: {}, spaces: [] }), says({ handle: 'G', spaces: [t('USA')] }, true)],
  [['pressed', 'Spaces: Canada, USA, Ops', 'Canada +2 3'], ['pressed', 'Spaces: Canada', 'Canada 1'], ['pressed', 'Spaces: Just me', 'Just me'], ['read', 'Spaces: USA', 'USA 1']]);
// and the window behind it sends what is ticked, asks where a space is left, and only then says it is confirmed
const sent = cut(page('3900164.page.connections.js'), "f.matches('form[data-pmsspacesform]')", '  let pmsCoAsked = 0;'); assert.ok(sent.indexOf('let r = await send(spaces);') < sent.indexOf('await sure(') && sent.indexOf('await sure(') < sent.indexOf('r = await send(spaces, { confirmed: true });') && sent.includes('go.disabled = false; return; }'));

(async () => {
  let a = app();
  // out of Canada: eve, who runs it, and cal, who reads it from the space above, no longer read it; dee, only in a space under it, never did
  assert.deepStrictEqual(await a.place(['USA']), { ok: false, leaves: [{ handle: 'Canada', name: 'Canada', cover: '' }], lost: 2, names: ['eve', 'cal'], platform: undefined });
  assert.deepStrictEqual(a.wrote, [], 'nothing is written before it is said yes to');
  assert.deepStrictEqual(await a.place(['USA'], { confirmed: true }), { ok: true, spaces: 1, gained: 0, lost: 2 });
  assert.deepStrictEqual(a.wrote, ['taken back 8002', 'taken back 8102'], 'out of Canada, and its place under it');
  // moved up from Canada to Ops: cal still reads it, eve does not
  a = app(); const up = await a.place(['Ops', 'USA']); assert.deepStrictEqual([up.lost, up.names], [1, ['eve']]);
  // into one more space nothing is asked, and it says how many more that is
  a = app({ of: ['USA'] }); assert.deepStrictEqual(await a.place(['USA', 'Canada']), { ok: true, spaces: 2, gained: 2, lost: 0 }); assert.ok(a.wrote.some(x => /, for 2$/.test(x)));
  assert.deepStrictEqual(await app().place(['USA', 'Canada']), { ok: true, already: true });
  // in no space it is its maker's alone, and its maker is never counted
  a = app({ of: ['USA'] }); assert.deepStrictEqual(await a.place([], { confirmed: true }), { ok: true, spaces: 0, gained: 0, lost: 1 }); assert.ok(a.wrote.includes('placed under ' + a.wrote[a.wrote.length - 1].match(/under (\d+)/)[1] + ', for 51'));
  // somebody in a space above that its maker does not open is counted, and not named
  const eve = await app({ by: 'eve', of: ['Canada'] }).place([]); assert.deepStrictEqual([eve.lost, eve.names], [2, []]);
  // by who made it, into spaces they open, and nobody else
  await assert.rejects(app().place(['USA'], {}, 'cal'), Say); await assert.rejects(app({ by: 'eve', of: ['Canada'] }).place(['Canada', 'USA']), Say); await assert.rejects(app().place(['Nowhere']), Say);
  // out of the home site's space: where every site uses it, that is said (an administrator's, which is what every site can use)
  const all = await app({ by: 'boss', of: ['Ops', 'USA'], every: true }).place(['USA']).catch(e => e); assert.strictEqual(all.platform, true);
  console.log('the spaces of a connection: 9 checks passed');
})().catch(e => { console.error(e); process.exitCode = 1; });
