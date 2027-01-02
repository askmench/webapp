// Tests for Spaces: its server side (apps/5734145.js) and its page (apps/5734145.page.js). Run: node apps/5734145.test.js
// Who is in a space and what that opens is spaces.test.js. With a scratch PostgreSQL database named in MENCH_TEST_PG, what is
// written is written on a real database too.
'use strict';
const assert = require('assert'), { writes } = require('../tools/standin'), fs = require('fs'), path = require('path');
const spaces = require('../spaces'), make = require('./5734145'), { CURRENCIES } = require('../ids');
const page = ['', '.move', '.space', '.teammate'].map(x => fs.readFileSync(path.join(__dirname, '5734145.page' + x + '.js'), 'utf8')).join('\n'), main = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
// The tree as the page keeps it (its own functions, cut out of it), over a list the server sent
const tree$ = seen => new Function('wsSeen', page.slice(page.indexOf('  const spacesList = '), page.indexOf('  /* ---------- what is changed: here at once')) + '\nreturn { spacesList, spacesBy, spacesAbove, spacesNext, spacesPut, spacesCount, spacesMoves, spacesFits, spacesSits };')(seen);
let n = 0; const list = [], test = (name, fn) => list.push([name, fn]);
class Refuse extends Error {} class Say extends Error {}

/* A company: Ops, Canada under it, Cleaning under that; HR under Ops, closed to it; USA beside them. boss administers the site,
   fay runs Ops, eve runs Canada, gil runs HR, uma runs USA; cal is in Ops, dee only in Cleaning; lou is in nothing. */
const STARTS = ['maystartspaces'];      // whoever may start one (rights.js)
const P = { boss: 99, fay: 51, eve: 52, gil: 53, uma: 54, cal: 55, dee: 56, lou: 57 }, T = { Ops: 1, Canada: 2, Cleaning: 3, HR: 4, USA: 5 };
const company = () => spaces.stub([
  { id: 1, handle: 'Ops', people: { 51: 'admin', 55: 'member' }, place: { id: 1, num: 0 } },
  { id: 2, handle: 'Canada', up: 1, hung: { id: 201, num: 1000 }, people: { 52: 'admin' } },
  { id: 3, handle: 'Cleaning', up: 2, hung: { id: 202, num: 1000 }, people: { 56: 'member' }, asking: [57] },
  { id: 4, handle: 'HR', up: 1, hung: { id: 203, num: 2000 }, closed: true, people: { 53: 'admin' } },
  { id: 5, handle: 'USA', shows: true, people: { 54: 'admin' }, place: { id: 5, num: 0 } }], { admins: [99] });
/* The app over a Mench that says who somebody is, keeps what is written, and knows nothing else */
function app(more = {}) {
  company(); const wrote = [], ids = { workspaces: 900, teamdefaults: 899, workspace: 901, subteam: 902, teamorder: 903, closedteams: 904, archivedtasks: 905, projectcurrency: 906, projectlanguage: 907, genieuseractivated: 950, timezones: 951, spacesthatshowtheirpeople: 952 };
  let last = 5000;
  const run = async (sql, args = []) => {
    const wrote1 = writes(sql, args, c => { wrote.push({ by: c.by, type: c.type, from: c.entity_in ?? null, to: c.entity_out ?? null, num: c.num ?? null, value: c.value ?? null, replaces: c.replaces ?? null }); return ++last; }); if (wrote1) return wrote1;
    if (/FROM mench\.active_entities u WHERE lower\(u\.handle\) = \$1/.test(sql)) { const at = Object.entries({ ...P, ...T }).find(([h]) => h.toLowerCase() === String(args[0]).toLowerCase()); return at ? [{ id: at[1], handle: at[0], name: at[0], creator: 99 }] : []; }
    if (/^SELECT id, handle, .* FROM mench\.active_entities u WHERE u\.id = ANY/.test(sql)) return Object.entries(P).filter(([, id]) => args[0].includes(id)).map(([handle, id]) => ({ id, handle, name: handle, cover: '' }));
    if (/SELECT name, cover, bio FROM mench\.active_entities/.test(sql)) return [{ name: 'Space', cover: '', bio: '' }];
    if (/l\.entity_in AS list/.test(sql) && args[0].includes(ids.timezones)) return [['Vancouver Time', 'America/Vancouver'], ['Ho Chi Minh City Time', 'Asia/Ho_Chi_Minh'], ['Nowhere Time', 'Nowhere/Land'], ['No Time', null]].map(([name, value], i) => ({ list: ids.timezones, id: 960 + i, handle: 'Z' + i, name, cover: '', value, born: 'z' + i }));
    if (/l\.entity_in AS list/.test(sql)) return args[0].includes(CURRENCIES) ? [{ list: CURRENCIES, id: 77, handle: 'CAD', name: 'Canadian dollar', cover: '', value: 'cad ', born: 'cad' }, { list: CURRENCIES, id: 78, handle: 'PayPalPay', name: 'PayPal Pay', cover: '', value: null, born: 'paypalpay' }] : [];
    if (/^SELECT id, entity_out FROM mench\.active_links l WHERE l\.entity_type = 4230 /.test(sql) && args.includes(spaces.asSpace())) return args.find(Array.isArray).filter(id => (spaces.held().byId.get(id) || {}).up).map(id => ({ id: 4100 + id, entity_out: id }));
    if (/^SELECT id, entity_type AS type, value FROM mench\.active_links/.test(sql)) return [{ id: 4000, value: args[1] === P.lou ? spaces.ROLE.join : spaces.ROLE.member }];
    return []; };
  const pool = { connect: async () => ({ query: async (sql, args) => ({ rows: await run(sql, args) }), release() {} }) };
  // the settings of a space, one of its dynamic profiles as apps/42145.js keeps them: two fields of a list, and the two that keep rules of their own
  const profiles = { Ask: class extends Error {}, shown: x => x, of: async (q, me, u, site, only) => ({ profiles: [{ fields: only === ids.teamdefaults ? [906, 907, 904, 952].map(id => ({ id })) : [] }] }), save: async (run, site, me, u, body, only) => { if (body.fields.gone && !body.sure) throw Object.assign(new profiles.Ask(), { list: ['Currency: CAD'] }); wrote.push({ by: me.id, type: 'profile', to: u.id, only }); return 1; } };
  return { wrote, ...make({ pool, q: run, profiles: () => profiles, pub: { Say, LANGUAGES: 0 }, Refuse, idsOf: async () => ids, freeHandle: async (_, name) => name.replace(/\W/g, ''), bosses: async () => [99], isMember: async id => Object.values(P).includes(id), ...more }) };
}

test('who may do what: every action, for each kind of person, and nothing is written for who may not', async () => {
  const may = [
    ['new', { name: 'New one', under: 'Canada' }, 'boss eve fay'], ['add', { space: 'Canada', member: 'lou' }, 'boss eve fay'], ['role', { space: 'Cleaning', member: 'dee', role: 'admin' }, 'boss eve fay'],
    ['add', { space: 'Ops', member: 'dee', below: 'out' }, 'boss fay'], ['add', { space: 'Canada', member: 'dee', below: 'keep' }, 'boss eve fay'], ['letin', { space: 'Cleaning', member: 'lou' }, 'boss eve fay'], ['decline', { space: 'Cleaning', member: 'lou', confirmed: true }, 'boss eve fay'], ['remove', { space: 'Cleaning', member: 'dee', confirmed: true }, 'boss dee eve fay'],
    ['settings', { space: 'Canada', fields: { 906: { options: [77] } } }, 'boss eve fay'], ['archive', { space: 'Canada' }, 'boss eve fay'], ['duplicate', { space: 'Canada' }, 'boss eve fay'], ['delete', { space: 'Canada', confirmed: true }, 'boss eve fay'],
    // who runs the space it leaves, and the one it joins: a subspace's own administrator does not take it out of the company
    ['move', { space: 'Canada', under: '', confirmed: true }, 'boss fay'], ['move', { space: 'Cleaning', under: 'Ops' }, 'boss fay'], ['move', { space: 'Cleaning', under: 'USA' }, 'boss'], ['move', { space: 'USA', under: 'Ops' }, 'boss'],
    // sorted among the spaces it stands with: by who runs the space above, and at the top of one's own list by whose list it is
    ['move', { space: 'Canada', before: '' }, 'boss eve fay'], ['move', { space: 'Ops', before: '' }, 'cal fay'], ['move', { steps: [{ space: 'Canada', under: 'Ops', before: '' }, { space: 'USA', under: 'Ops', before: 'Canada' }] }, 'boss'],
    // nobody above a closed space does anything in it
    ['add', { space: 'HR', member: 'lou' }, 'boss gil'], ['settings', { space: 'HR', fields: { 906: { options: [77] } } }, 'boss gil'],
    // one's own to do, whoever one is
    ['leave', { space: 'Cleaning', confirmed: true }, 'dee'], ['leave', { space: 'Ops', confirmed: true }, 'cal'], ['join', { space: 'USA' }, 'boss cal dee eve fay gil lou uma'], ['new', { name: 'Of my own' }, 'boss cal dee eve fay gil lou uma']];
  for (const [what, body, who] of may) {
    const did = [];
    for (const [handle, id] of Object.entries(P)) { const a = app(), r = await a.act({ id: 1 }, { id, handle, powers: STARTS }, { do: what, ...body }).catch(e => e); if (r instanceof Error) { assert.ok(r instanceof Refuse || r instanceof Say, r.stack); assert.strictEqual(a.wrote.length, 0, what + ': something was written for ' + handle + ', who may not'); } else if (!r.already) { did.push(handle); assert.ok(a.wrote.length && a.wrote.every(w => w.by === id), what + ': written as somebody else than ' + handle); } else if (what === 'join') did.push(handle); }
    assert.strictEqual(did.sort().join(' '), who, what + ' ' + JSON.stringify(body));
  }
});
test('who is an administrator of a space is said by whoever is in it and was given that as well: of anybody else in it, never of themselves, and nothing besides', async () => {
  const GIVES = ['maymakeadministrators'], says = async (who, body, powers = GIVES) => { const a = app(), r = await a.act({ id: 1 }, { id: P[who], handle: who, powers }, body).catch(e => e); return r instanceof Error ? (assert.ok(!a.wrote.length), r.message) : a.wrote.map(w => [w.from, w.to, w.value, w.by]); }, role = (space, member, as = 'admin') => ({ do: 'role', space, member, role: as });
  assert.deepStrictEqual(await says('cal', role('Cleaning', 'dee')), [[T.Cleaning, P.dee, spaces.ROLE.admin, P.cal]]); assert.deepStrictEqual(await says('cal', role('Canada', 'eve', 'member')), [[T.Canada, P.eve, spaces.ROLE.member, P.cal]], 'and takes it back');
  for (const [who, body, powers] of [['cal', role('Ops', 'cal')], ['cal', role('USA', 'uma', 'member')], ['cal', role('Cleaning', 'dee'), []], ['dee', role('Canada', 'eve', 'member')]]) assert.match(await says(who, body, powers), /^Only whoever runs \w+ does that, and members who were given it/, who); for (const body of [{ do: 'add', space: 'Cleaning', member: 'lou' }, { do: 'remove', space: 'Cleaning', member: 'dee', confirmed: true }]) assert.match(await says('cal', body), /Only an administrator of/, body.do);
  const sees = async (who, powers) => (await app().one({ id: P[who], handle: who, powers }, 'Cleaning')).roles; assert.deepStrictEqual([await sees('cal', GIVES), await sees('cal', []), await sees('eve', [])], [true, undefined, true]);
});
test('starting a space takes a right of its own, whoever runs the one it goes under: a new one, an entity made one and a copy. But whoever signs up on a site that takes companies on begins with one', async () => {
  const no = require('../publish').Refuse, go = async (who, body, { powers = [], site = { id: 1 }, made = 0 } = {}) => { const a = app({ begins: s => s.homeKind === 'genie' }); if (made) spaces.held().byId.get(made).creator = P[who]; const r = await a.act(site, { id: P[who], handle: who, powers }, body).catch(e => e); return r instanceof no ? (assert.ok(!a.wrote.length), 'no') : r instanceof Error ? r.message : !!r.ok && a.wrote.length > 0; };
  for (const body of [{ do: 'new', name: 'Crew' }, { do: 'new', name: 'Crew', under: 'Canada' }, { do: 'duplicate', space: 'Canada' }]) assert.deepStrictEqual([await go('eve', body), await go('eve', body, { powers: STARTS })], ['no', true], JSON.stringify(body));
  assert.deepStrictEqual([await go('fay', { do: 'adopt', entity: 'USA' }), await go('fay', { do: 'adopt', entity: 'USA' }, { powers: STARTS })], ['no', 'Only whoever made @USA, or an administrator, makes it a space']);
  const there = { site: { id: 7, homeKind: 'genie' } }, own = { do: 'new', name: 'Lou Homes' }; assert.deepStrictEqual([await go('lou', own), await go('lou', own, there), await go('uma', own, { ...there, made: T.USA }), await go('eve', { ...own, under: 'Canada' }, there), await go('lou', { do: 'adopt', entity: 'USA' }, there)], ['no', true, 'no', 'no', 'no'], 'one, where a company signs up, and at the top');
});
test('the page offers a new space, an entity made one, a copy and a space under another to whoever may start one: whoever may not finds one there is, asks to join it, and moves the ones they run', () => {
  const all = [{ id: 1, handle: 'Ops', name: 'Ops', level: 1, runs: true }, { id: 2, handle: 'Canada', name: 'Canada', level: 1, runs: true }], cut = page.slice(page.indexOf('  const spacesStarts = '), page.indexOf('  const spacesSugShut = ')), fill = (h, t, ...v) => t.replace(/\{\}/g, () => v.shift()).replace(/[{}]/g, '');
  const at = powers => new Function('given', 'spacesList', 'spacesAbove', 'spacesFits', 'spacesMoves', 'wsSeen', 'spaceWords', 'Tx', 'Hx', 'icon', 'esc', 'longest', 'nameMany', cut + 'return { spacesCan, spacesBox, spacesOffers, spacesSug, wsBox };')(a => powers.includes(a.toLowerCase()), () => all, () => [], () => true, () => true, {}, t => t.toLowerCase(), fill, fill, () => '', String, () => 60, () => require('../numbers.test.json').NamesSuggestedWhileTyping);
  const says = (p, typed, to, found = []) => { Object.assign(p.wsBox, { found, for: typed }); return p.spacesOffers(typed, to).map(o => o.k + ' ' + (o.w ? o.w.name : o.name)); }, box = p => /placeholder="([^"]*)"/.exec(p.spacesBox(null))[1], [may, not] = [STARTS, []].map(at), crew = [{ handle: 'Crew', name: 'Crew' }];
  assert.deepStrictEqual([says(may, 'Cre', null, crew), says(not, 'Cre', null, crew)], [['new Cre', 'join Crew'], ['join Crew']]); assert.deepStrictEqual([says(may, 'can', all[0]), says(not, 'can', all[0])], [['new can', 'put Canada'], ['put Canada']]); assert.deepStrictEqual([says(may, '@Cre', null, crew), says(not, '@Cre', null, crew)], [['adopt Crew', 'adopt @Cre'], []]);
  assert.deepStrictEqual([box(may), box(not)], ['Find a space, or add one', 'Find a space']); assert.deepStrictEqual([may, not].map(p => { const c = p.spacesCan(all[0]); return [c.add, c.duplicate, c.move, c.edit, c.archive, c.delete]; }), [[true, true, true, true, true, true], [false, false, true, true, true, true]]);
  const told = (p, typed, asked) => { const ul = { querySelector: () => null }; p.wsBox.found = []; p.wsBox.for = asked; p.spacesSug({ value: typed, dataset: {}, closest: s => (s === '.wsbox' ? { querySelector: () => ul } : null), setAttribute: () => {} }); return ul.innerHTML.replace(/<[^>]*>/g, ''); };
  assert.deepStrictEqual([told(not, 'Zebra', 'Zebra'), told(not, 'Zebra', 'Zeb'), told(not, '', '')], ['No space is called that.', '', 'Type the name of a space to find it, or to ask to join it.'], 'and is told where there is none of that name');
});
test('a new teammate: whoever runs the space and was given the right gives somebody an account and a place in it; who has one already is named, and nothing is written', async () => {
  const RIGHT = ['mayaddteammates'], maria = { name: 'Maria Lopez', email: 'maria@example.com', phone: '6045550123' };
  const world = (has = [], conns = []) => { const made = [], a = app({ isMember: async () => true, connections: async () => conns, siteOf: async id => id === 1 ? { id: 1, name: 'Ops', host: 'ops.example' } : null, login: () => ({ newcomer: async b => ({ name: b.name, contacts: [[1, 'maria@example.com'], [2, '+16045550123']], has }), account: async (run, site, who) => { made.push(who); return { id: 57, handle: 'lou' }; } }), lead: { whom: async (me, h) => (h === 'Maria' && me.id === P.eve ? 57 : 0), joined: async (run, site, me, id) => { made.push({ joined: id }); } } }); return { ...a, made }; };
  const does = async (who, body = {}, powers = RIGHT, has, conns) => { const a = world(has, conns), r = await a.act({ id: 1, name: 'Mench', host: 'mench.example' }, { id: P[who], handle: who, powers }, { do: 'teammate', space: 'Cleaning', ...maria, ...body }).catch(e => e); return { r, ...a }; };
  const may = []; for (const who of Object.keys(P)) { const { r, made, wrote } = await does(who); if (r.ok) may.push(who); else { assert.ok(r instanceof Refuse || r instanceof Say, r.stack); assert.ok(!made.length && !wrote.length, who); } } assert.strictEqual(may.sort().join(' '), 'boss eve fay');
  assert.ok(!(await does('eve', {}, [])).r.ok, 'to run the space is not enough'); assert.ok((await does('eve', {}, [])).r instanceof require('../publish').Refuse);
  const { r, made, wrote } = await does('eve', { role: 'admin' }); assert.deepStrictEqual(made.map(x => [x.name, x.by, x.contacts.length]), [['Maria Lopez', P.eve, 2]]);
  assert.deepStrictEqual(r, { ok: true, handle: 'lou', name: 'Maria Lopez', space: 'Cleaning', in: 'Cleaning', role: 'admin', contacts: ['maria@example.com', '+1 604 555 0123'], site: { name: 'Mench', host: 'mench.example' } });      // (none of these spaces is a site: they log in where they were added)
  assert.ok(wrote.some(w => w.from === T.Cleaning && w.to === 57 && w.value === spaces.ROLE.admin && w.by === P.eve)); assert.ok((await does('eve')).wrote.some(w => w.to === 57 && w.value === spaces.ROLE.member), 'a member, unless it is said');
  assert.deepStrictEqual([(await does('eve', { lead: 'Maria' })).made.map(x => x.joined || x.is), (await does('fay', { lead: 'Maria' })).made.map(x => x.is)], [[57, 57], [0]], 'a lead is given the account on the entity they are, by whoever may change that lead');
  assert.ok(!wrote.some(w => w.from === 950)); for (const [at, on] of [[T.Canada, true], [T.USA, false]]) { const g = await does('eve', {}, RIGHT, [], [{ id: 800, spaces: [at] }]); assert.strictEqual(g.wrote.some(w => w.from === 950 && w.to === 57 && w.by === P.eve), on, 'Genie is on from the start where a connection is shared with the space, or with one above or under it'); }
  const one = await does('eve', {}, RIGHT, [{ id: P.cal, text: 'maria@example.com' }]); assert.deepStrictEqual([one.r.ok, one.r.there.handle, one.r.already, one.r.ask, one.made.length, one.wrote.length], [false, 'cal', false, 'cal has an account already, with maria@example.com.', 0, 0]);
  assert.strictEqual((await does('eve', {}, RIGHT, [{ id: P.dee, text: 'x@example.com' }])).r.already, true); const two = await does('eve', {}, RIGHT, [{ id: P.cal, text: 'maria@example.com' }, { id: P.lou, text: '+16045550123' }]); assert.match(two.r.message, /belongs to cal \(@cal\) and \+1 604 555 0123 to lou/); assert.ok(!two.wrote.length);
});
test('the teammates People lists: who is in the spaces of a connection, and in those above and under them, of the ones the reader opens', async () => {
  const at = async (who, list) => (await app().mates({ id: P[who], handle: who }, list)).map(m => m.handle + ': ' + m.spaces.join(', ')).sort();
  assert.deepStrictEqual(await at('fay', [T.Canada]), ['cal: Ops', 'dee: Cleaning', 'eve: Canada', 'fay: Ops']); assert.deepStrictEqual(await at('dee', [T.Canada]), ['dee: Cleaning'], 'no more than they open'); assert.deepStrictEqual(await at('fay', []), []); assert.deepStrictEqual(await at('uma', [T.USA]), ['uma: USA']);
  const [dee] = (await app().mates({ id: P.eve, handle: 'eve' }, [T.Cleaning])).filter(m => m.handle === 'dee'); assert.strictEqual(dee.runs, true); assert.deepStrictEqual(dee.places.map(x => [x.handle, x.name, x.role]), [['Cleaning', 'Cleaning', 'member']]); assert.deepStrictEqual(dee.runners.sort(), [P.fay, P.eve, P.boss].sort(), 'whose word on Genie counts'); assert.ok((await app().mates({ id: P.dee, handle: 'dee' }, [T.Cleaning])).every(m => !m.runs));
});
test('the spaces under a space stand in one order for everyone; the ones at the top of a list, in each member\'s own', async () => {
  const places = async who => { const a = app(); await a.act({ id: 1 }, { id: P[who], handle: who }, { do: 'move', space: 'Canada', before: '' }); return a.wrote.map(w => [w.from, w.to, ...(w.value === spaces.asSpace() ? ['under it'] : [w.num])]); };
  assert.deepStrictEqual([await places('fay'), await places('eve')], [[[T.Ops, T.Canada, 'under it']], [[903, P.eve, T.Canada]]], 'eve opens nothing above Canada: she sorts her own list, and nobody else\'s');
});
test('nobody in a space above does anything in a closed space, and somebody always runs a space', async () => {
  const says = async (who, body) => { const r = await app().act({ id: 1 }, { id: P[who], handle: who }, body).catch(e => e); return r instanceof Error ? r.message : 'done'; };
  assert.match(await says('uma', { do: 'leave', space: 'USA', confirmed: true }), /somebody has to run USA/);
  assert.match(await says('uma', { do: 'role', space: 'USA', member: 'uma', role: 'member' }), /somebody has to run USA/);
  assert.strictEqual(await says('eve', { do: 'leave', space: 'Canada', confirmed: true }), 'done', 'Canada is run from Ops, so eve may leave it');
  assert.match(await says('gil', { do: 'leave', space: 'HR', confirmed: true }), /somebody has to run HR/, 'nobody above runs a closed space');
  assert.match(await says('dee', { do: 'leave', space: 'Cleaning' }), /Confirm first/);
  assert.match(await says('fay', { do: 'move', space: 'Cleaning', under: '' }), /Give Cleaning an administrator first/, 'at the top nobody would run it');
});
test('whoever is added to a space and is placed in spaces under it is asked about first: how many, which, and what goes with them', async () => {
  const spread = () => spaces.stub([{ id: 1, handle: 'Ops', people: { 51: 'admin' } }, { id: 2, handle: 'Canada', up: 1, hung: { id: 201, num: 1000 }, people: { 52: 'admin', 56: 'admin' } }, { id: 3, handle: 'Cleaning', up: 2, hung: { id: 202, num: 1000 }, creator: 56, people: { 56: 'member' } },
    { id: 4, handle: 'HR', up: 1, hung: { id: 203, num: 2000 }, closed: true, people: { 53: 'admin', 56: 'member' } }, { id: 5, handle: 'USA', up: 1, hung: { id: 204, num: 3000 }, people: { 54: 'admin' } }], { admins: [99] });
  const go = async (body, who = 'fay') => { const a = app({ paying: async ids => new Set(ids.filter(id => id === 3)) }); spread(); const r = await a.act({ id: 1 }, { id: P[who], handle: who }, { do: 'add', space: 'Ops', ...body }).catch(e => e); return [r, a.wrote.map(w => [w.type, w.from, w.to, w.value, w.replaces])]; };
  const [ask, none] = await go({ member: 'dee' }); assert.deepStrictEqual([ask.ok, none, ask.name], [false, [], 'dee'], 'nothing is written until it is answered');
  assert.deepStrictEqual(ask.places.map(x => [x.handle, x.role, x.shut || false, x.pays || false]), [['Canada', 'admin', false, false], ['Cleaning', 'member', false, true], ['HR', 'member', true, false]], 'every level under it; the closed one apart, since Ops does not open it; and which has a payroll');
  assert.match(ask.ask, /dee is placed in 2 spaces under Ops/);
  const { INCLUDE: IN, BLOCK, REMOVAL } = require('../ids'); assert.deepStrictEqual((await go({ member: 'dee', below: 'keep' })), [{ ok: true, name: 'dee', still: undefined, out: undefined }, [[IN, 1, P.dee, spaces.ROLE.member, 4000]]], 'no: added, and their places stay');
  const [yes, wrote] = await go({ member: 'dee', below: 'out' }); assert.strictEqual(yes.out, 2);
  assert.deepStrictEqual(wrote, [[IN, 1, P.dee, spaces.ROLE.member, 4000], [REMOVAL, null, null, null, 4000], [BLOCK, 3, P.dee, null, 4000]], 'yes: out of Canada; blocked from Cleaning, which they made, or it would be theirs again; and HR is not touched');
  assert.deepStrictEqual((await go({ member: 'uma' }))[0].places.map(x => x.handle), ['USA']); assert.strictEqual((await go({ member: 'gil' }))[0].ok, true, 'only in a closed space: there is nothing to ask'); assert.strictEqual((await go({ member: 'cal' }))[0].ok, true);
  // a place kept then, taken off later: somebody who is in the space already
  const a = app(); spread(); spaces.held().byId.get(1).people.set(P.uma, 'member'); const [r, w] = [await a.act({ id: 1 }, { id: P.fay, handle: 'fay' }, { do: 'add', space: 'Ops', member: 'uma', role: 'member', below: 'out' }), a.wrote.map(x => [x.type, x.replaces])]; assert.deepStrictEqual([r.out, w], [1, [[REMOVAL, 4000]]], 'their place in the space itself is not written again');
});
// 6:21 pm: "show me who is able to access that team because they already have access to the parent team. Also, show me who doesn't have access to that team that belongs to a child team"
test('a space shows who has access from a space above it, and who is only in a space under it and has none', async () => {
  const says = async (who, space) => { const t = await app().one({ id: P[who], handle: who }, space); return [t.members.map(m => m.handle + (m.also ? ' also ' + m.also.handle : '') + (m.places ? ' +' + m.places : '')), t.above.map(m => m.handle + ' ' + m.role + ' ' + m.via.handle), t.below.map(m => m.handle + ' ' + m.via.handle + ' ' + m.places)]; };
  assert.deepStrictEqual(await says('fay', 'Canada'), [['eve'], ['fay admin Ops', 'cal member Ops'], ['dee Cleaning 1']]);
  assert.deepStrictEqual(await says('fay', 'Ops'), [['fay', 'cal'], [], ['eve Canada 1', 'dee Cleaning 1', 'gil HR 1']], 'at the top there is nobody above');
  assert.deepStrictEqual(await says('gil', 'HR'), [['gil'], [], []], 'a closed space is opened by nobody above it');
  assert.deepStrictEqual((await says('dee', 'Cleaning'))[1], [], 'who is above is for whoever runs the space to know');
});
test('a space goes under no space of its own, and no deeper than five', async () => {
  const says = async (body) => { const r = await app().act({ id: 1 }, { id: 99, handle: 'boss' }, { do: 'move', ...body }).catch(e => e); return r instanceof Error ? r.message : r.already ? 'there already' : 'done'; };
  assert.match(await says({ space: 'Ops', under: 'Cleaning' }), /under itself or a space under it/); assert.match(await says({ space: 'Ops', under: 'Ops' }), /under itself/);
  assert.strictEqual(await says({ space: 'Canada', under: 'Ops' }), 'there already');
  const deep = Array.from({ length: 5 }, (_, i) => ({ id: 21 + i, handle: 'L' + (i + 1), up: i ? 20 + i : 0, hung: i ? { id: 300 + i, num: 1000 } : null, people: { 51: 'admin' } }));
  const a = app(); spaces.stub([...deep, { id: 31, handle: 'Two', people: { 51: 'admin' } }, { id: 32, handle: 'Under', up: 31, hung: { id: 310, num: 1000 }, people: {} }], { admins: [99] });
  const at = async (space, under) => { const r = await a.act({ id: 1 }, { id: 51, handle: 'fay' }, { do: 'move', space, under }).catch(e => e); return r instanceof Error ? r.message : 'done'; };
  assert.match(await at('Two', 'L5'), /5 levels/); assert.match(await at('Two', 'L4'), /5 levels/); assert.strictEqual(await at('Two', 'L3'), 'done');
});
test('a place in a list is a number between its neighbours, and they are numbered again only when there is no room', () => {
  const at = (nums, i) => { const s = make.seat(nums, i); return [s.num, s.nums]; };
  assert.deepStrictEqual([at([], 0), at([1000], 1), at([1000], 0), at([1000, 2000], 1)], [[1000, []], [2000, [1000]], [-1, [1000]], [1500, [1000, 2000]]]);
  assert.deepStrictEqual(at([1, 2], 1), [2000, [1000, 3000]], 'no room between the two');
  assert.deepStrictEqual([at([0, 0], 1), at([0, 0], 0), at([5, 0, 0], 1)], [[2000, [1000, 0]], [1000, [0, 0]], [1005, [5, 0, 0]]], 'those with no number stand after the ones that have one: only the ones before its place need one');
});
test('several spaces go together or not at all, and nobody gives a space up without being asked', async () => {
  const go = async (who, body) => { const a = app(), r = await a.act({ id: 1 }, { id: P[who], handle: who }, { do: 'move', ...body }).catch(e => e); return [r instanceof Error ? r.message : r, a.wrote]; };
  const [no, none] = await go('fay', { steps: [{ space: 'Cleaning', under: 'Ops' }, { space: 'USA', under: 'Ops' }] }); assert.match(no, /Only an administrator of USA/); assert.strictEqual(none.length, 0, 'the first was written though the second may not be');
  const [ask, kept] = await go('fay', { space: 'Canada', under: '' }); assert.deepStrictEqual([ask.ok, kept.length], [false, 0]); assert.match(ask.ask, /Canada is run by its own administrators alone. You no longer open it/, 'fay is not in Canada: at the top it is out of her hands');
  const [yes, wrote] = await go('fay', { space: 'Canada', under: '', confirmed: true }); assert.strictEqual(yes.ok, true); assert.deepStrictEqual(wrote.map(w => [w.type, w.replaces]), [[44395, 4102]], 'the one link that put it under Ops is taken back, and nothing else is written');
  // each step stands on the ones before it: two put one before the other
  const [, two] = await go('fay', { steps: [{ space: 'Cleaning', under: 'Ops', before: 'HR' }, { space: 'Canada', before: 'HR' }] }); assert.deepStrictEqual(two.map(w => [w.from, w.to, w.num]), [[1, 2, 1750], [1, 3, 1500]], 'HR stands at 2000, Canada stood at 1000: Cleaning between them, then Canada between Cleaning and HR');
});
test('what the page is sent: a tree in its order, a closed space with nothing but its name and its count, and no space that is not theirs', async () => {
  const a = app({ staff: async (me, ids) => new Map(ids.map(id => [id, id === 2 ? [801, 802] : id === 3 ? [802, 803] : []])) }), of = async who => (await a.list({ id: P[who], handle: who })).list;
  const cal = await of('cal');
  assert.deepStrictEqual(cal.map(w => [w.handle, w.depth, w.level, w.members, w.staff, w.runs || false, w.shut || false]), [['Ops', 0, 1, 5, 3, false, false], ['Canada', 1, 2, 2, 3, false, false], ['Cleaning', 2, 3, 1, 2, false, false], ['HR', 1, 2, 1, undefined, false, true]]);
  assert.ok(cal.every(w => w.id && Number.isInteger(w.under) && !('asking' in w)), 'the page draws the tree by ids, and only who runs a space is told who asks');
  assert.deepStrictEqual((await of('dee')).map(w => [w.handle, w.depth, w.level, w.under]), [['Cleaning', 0, 3, 0]], 'who is only in a subspace sees that space, at the top of their list');
  assert.deepStrictEqual((await of('fay')).map(w => [w.handle, w.runs || false, w.asking]), [['Ops', true, undefined], ['Canada', true, undefined], ['Cleaning', true, 1], ['HR', false, undefined]]);
  await assert.rejects(a.one({ id: P.cal, handle: 'cal' }, 'HR'), /do not belong/); await assert.rejects(a.one({ id: P.dee, handle: 'dee' }, 'Canada'), /do not belong/);
});
test('its settings are a profile of every space: whoever runs it is told what it asks and says it, and so is whoever is in it and was given that, with its name and its picture; closing it takes an administrator placed in it itself, and showing its people whoever runs it', async () => {
  const who = (h, at) => ({ id: P[h], handle: h, ...(at ? { at: { maychangeprojectsettings: { [T[at]]: 'one' } } } : {}) }), asks = async (me, space) => ((await app().one(me, space)).settings || []).map(f => f.id), set = async (me, body) => { const a = app(), r = await a.act({ id: 1 }, me, { do: 'settings', space: 'Canada', fields: { 906: { options: [77] } }, ...body }).catch(e => e); return r instanceof Error ? r.message : r.ask || a.wrote.map(w => [w.to, w.only]); };
  assert.deepStrictEqual([await asks(who('fay'), 'Ops'), await asks(who('cal'), 'Canada'), await asks(who('cal', 'Canada'), 'Canada'), await asks(who('cal', 'Canada'), 'Ops')], [[906, 907, 904, 952], [], [906, 907, 904, 952], []]);
  assert.match(await set(who('cal')), /^Only whoever runs Canada does that, and members who were given it/); assert.deepStrictEqual([await set(who('cal', 'Canada')), await set(who('fay')), await set(who('fay'), { fields: { gone: {} } }), await set(who('fay'), { fields: { gone: {} }, confirmed: true })], [[[T.Canada, 899]], [[T.Canada, 899]], ['Currency: CAD'], [[T.Canada, 899]]]);
  const a = app(), may = async (me, h) => a.changes(me, { id: T[h] }); assert.deepStrictEqual([await may(who('cal'), 'Canada'), await may(who('cal', 'Canada'), 'Canada'), await may(who('fay'), 'Canada'), await may(who('fay'), 'HR'), await a.changes(who('fay'), { id: P.cal })], [0, 899, 899, 0, 0], 'the one profile that goes with what it is called');
  const can = async (space, field) => { const out = []; for (const h of Object.keys(P)) if (!(await a.fixed(who(h, space), { id: T[space] })).has(field)) out.push(h); return out.sort().join(' '); };
  assert.deepStrictEqual([await can('Canada', 904), await can('HR', 904), await can('Ops', 904), await can('USA', 904)], ['boss eve', 'boss gil', '', ''], 'closed, and opened again, by an administrator placed in it itself: and not where nothing is above it');
  assert.deepStrictEqual([await can('Canada', 952), await can('HR', 952), await can('USA', 952)], ['boss eve fay', 'boss gil', 'boss uma'], 'shown to everybody by whoever runs it');
  assert.deepStrictEqual([await a.wrong({ id: T.Cleaning }, 904), await a.wrong({ id: T.Canada }, 904), await a.wrong({ id: T.Cleaning }, 952), await a.wrong({ id: P.cal }, 904), [...await a.fixed(who('fay'), { id: P.cal })]], ['Give Cleaning an administrator of its own first', '', '', '', []]);
});
test('a space says who an intent kept to it reaches: everyone who can read the intent, whoever administers the site too, each once and by where they stand', async () => {
  const a = app(), got = (await a.list({ id: P.eve, handle: 'eve' }, { reads: true })).list.map(w => [w.handle, w.reach, w.used]);
  assert.deepStrictEqual(got, [['Canada', { n: 5, in: 1, under: 1, above: 2, signed: 0, site: 1 }, 0], ['Cleaning', { n: 5, in: 1, under: 0, above: 3, signed: 0, site: 1 }, 0]]);
  assert.deepStrictEqual(await a.reach({ id: P.eve, handle: 'eve' }, ['Canada'], { only: true }), { ok: true, n: 4, in: 1, under: 0, above: 2, signed: 0, site: 1 }, 'no further than the space: whoever opens it');
  assert.deepStrictEqual(await a.reach({ id: P.fay, handle: 'fay' }, ['Ops', 'Cleaning']), { ok: true, n: 6, in: 3, under: 1, above: 1, signed: 0, site: 1 }, 'two spaces: each person once (eve is under one and above the other)');
  assert.deepStrictEqual(await a.reach({ id: P.eve, handle: 'eve' }, ['USA']), { ok: true, n: 0, in: 0, under: 0, above: 0, signed: 0, site: 0 }, 'a space that is not theirs says nothing');
  assert.deepStrictEqual((await a.list({ id: P.lou, handle: 'lou' }, { find: 'cana' })).found.map(t => t.handle), ['Canada']);
});
test('the page moves a space only where the server would, and keeps its own tree', () => {
  const all = [{ id: 1, runs: true, under: 0, level: 1, below: 2, depth: 0 }, { id: 2, runs: true, under: 1, level: 2, below: 1, depth: 1 }, { id: 3, runs: true, under: 2, level: 3, below: 0, depth: 2 }, { id: 4, under: 0, level: 1, below: 1, depth: 0 }, { id: 6, runs: true, under: 4, level: 2, below: 0, depth: 1 }, { id: 5, runs: true, under: 0, level: 1, below: 0, depth: 0 }];
  const seen = { deepest: 3, list: all }, t = tree$(seen), ok = (w, to) => !!t.spacesFits(t.spacesBy(w), to ? t.spacesBy(to) : null), sits = (w, to) => !!t.spacesSits(t.spacesBy(w), to ? t.spacesBy(to) : null);
  assert.deepStrictEqual([ok(1, 3), ok(1, 1), ok(5, 4), ok(4, 5), ok(5, 3), ok(3, 2), ok(5, 0)], Array(7).fill(false), 'under one of its own, itself, one they do not run, one not theirs to move, too deep, where it is');
  assert.deepStrictEqual([ok(6, 0), ok(6, 5)], [false, false], 'who runs a subspace alone does not take it out of the space above');
  assert.deepStrictEqual([ok(5, 2), ok(3, 0), ok(3, 5)], [true, true, true]);
  assert.deepStrictEqual([sits(4, 0), sits(6, 4), sits(3, 2)], [true, false, true], 'a member sorts the top of their own list; under a space, who runs it does');
  const says = () => seen.list.map(w => [w.id, w.under, w.depth, w.level, w.kids, w.below].join(':')).join(' ');
  t.spacesPut(t.spacesBy(2), t.spacesBy(5), null); assert.strictEqual(says(), '1:0:0:1:0:0 4:0:0:1:1:1 6:4:1:2:0:0 5:0:0:1:1:2 2:5:1:2:1:1 3:2:2:3:0:0', 'a space takes the ones under it along');
  t.spacesPut(t.spacesBy(5), null, t.spacesBy(1)); t.spacesPut(t.spacesBy(3), null, t.spacesBy(4)); assert.strictEqual(says(), '5:0:0:1:1:1 2:5:1:2:0:0 1:0:0:1:0:0 3:0:0:1:0:0 4:0:0:1:1:1 6:4:1:2:0:0');
  assert.strictEqual(t.spacesNext(t.spacesBy(5)).id, 1); assert.strictEqual(t.spacesNext(t.spacesBy(6)), null);
});
test('how many spaces somebody has is one number, in the left menu, on the tab of People and over the list: one that is put away, or stands under one that is, is not counted, and neither is one closed to them', async () => {
  const deep = put => spaces.stub([{ id: 1, handle: 'Ops', people: { 51: 'admin', 55: 'member' } }, { id: 2, handle: 'Canada', up: 1, hung: { id: 201, num: 1000 }, people: { 52: 'admin' }, archived: put }, { id: 3, handle: 'Cleaning', up: 2, hung: { id: 202, num: 1000 }, people: { 56: 'member' } }, { id: 4, handle: 'HR', up: 1, hung: { id: 203, num: 2000 }, closed: true, people: { 53: 'admin' } }, { id: 5, handle: 'USA', people: { 54: 'admin' } }], { admins: [99] });
  // the line over the list, as the page writes it, and the lines under it: the ones that are not put away
  const over = page.slice(page.indexOf("const say = (sel, html) => {"), page.indexOf("    say('[data-wsawayh]'")), away = page.slice(page.indexOf('  const spacesAway = '), page.indexOf('  /* At the end of a line, two numbers'));
  const says = async (who, put) => { const a = app(); deep(put); const me = { id: P[who], handle: who }, { list } = await a.list(me), at = {}, T = tree$({ list });
    const rows = new Function('spacesAbove', 'list', away + 'return list.filter(w => !spacesAway(w));')(T.spacesAbove, list);
    new Function('document', 'rows', 'spacesShut', 'Hx', 'n', 'icon', 'pic', over)({ querySelector: s => at[s] = at[s] || {} }, rows, () => new Set(), (h, t, ...v) => t.replace(/\{([^{}]*)\}/g, (all, term) => term || String(v.shift())), String, () => '', () => '');
    return [await a.count(me), Number(/<span>(\d+) spaces?</.exec(at['[data-wshead]'].innerHTML)[1]), rows.length]; };
  assert.deepStrictEqual([await says('fay'), await says('cal'), await says('dee'), await says('gil')], [[3, 3, 4], [3, 3, 4], [1, 1, 1], [1, 1, 1]], 'HR has its line in Ops, and is counted for nobody it is closed to');
  assert.deepStrictEqual([await says('fay', true), await says('dee', true), await says('eve', true)], [[1, 1, 2], [1, 1, 1], [0, 0, 0]], 'Canada is put away, and Cleaning with it, but for whoever opens Cleaning alone'); assert.strictEqual(await app().count(null), 0);
});
test('a line ends in two numbers under their two pictures, each saying what it counts, and its title says whether it is open', () => {
  const seen = [[1, 0, 0, 6, 1, 3], [2, 1, 1, 3, 2], [3, 2, 2, 1, 1], [4, 1, 1, 1, 1, 0, true], [5, 0, 0, 2]].map(([id, under, depth, members, direct, staff, archived]) => ({ id, under, depth, members, direct, staff, archived, handle: 'T' + id, name: 'T' + id })), fill = (h, t, ...v) => require('./7780728').plain(t).replace(/\{\}/g, () => v.shift());
  const nums = new Function('spacesList', 'spacesBy', 'esc', 'n', 'Tx', page.slice(page.indexOf('  const spacesAbove = '), page.indexOf('  function spacesCount()')) + page.slice(page.indexOf('  const spacesAway = '), page.indexOf('  // One line a space:')) + 'return spacesNums;')(() => seen, id => seen.find(w => w.id === id) || null, String, String, fill);
  const says = id => [...nums(seen.find(w => w.id === id)).matchAll(/<span class="wsnum" title="([^"]*)">(\d*)/g)].map(m => m[2] + ': ' + m[1]);
  assert.deepStrictEqual(says(1), ['6: 6 members: 1 in it, 5 only in spaces under it. 3 more from its connections', '2: 2 spaces under it, 1 of them right under it'], 'an archived one is not counted'); assert.deepStrictEqual(says(3), ['1: 1 member', ': No space under it']); assert.deepStrictEqual(says(5), ['2: 2 members', ': No space under it'], 'a space the server said no more of');
  const line = page.slice(page.indexOf('  function spacesLine(w) {'), page.indexOf('\n  }\n', page.indexOf('  function spacesLine(w) {'))); assert.ok(line.endsWith("'</span>') + spacesNums(w) + '</div>';"), 'the numbers are the last of the line'); assert.ok(line.includes('class="wscar"') && line.includes("aria-expanded=\"' + open + '\""));
  assert.strictEqual((page.slice(page.indexOf("say('[data-wshead]'"), page.indexOf("say('[data-wsawayh]'")).match(/class="wsnum"/g) || []).length, 2, 'and the two pictures stand over them');
});
test('whoever adds somebody on the page is asked in a window about their places in the spaces under it: yes, no, or not at all', () => {
  const add = page.slice(page.indexOf('  function spaceAdd(w, o)'), page.indexOf('  document.addEventListener', page.indexOf('  function spaceAdd(w, o)')));
  assert.ok(add.includes('r => spacePlaces(w, o, r)') && add.includes('data-below="out"') && add.includes('data-below="keep"') && add.includes('data-no') && add.includes('r.places.filter(x => !x.shut)')); assert.ok(page.includes("typeof words === 'function' ? await words(r)"), 'what the server asks first is asked by the page in its own window'); assert.ok(page.includes("{ do: 'letin', space: w.handle, member: d.wsletin }), () => toast(Tx('SayLetIn', \"Let in\")), r => spacePlaces("), 'letting somebody in asks the same');
});
test('what is pressed in Spaces shows before the server has answered, and what is refused is read again', () => {
  for (const f of ['spacesGo', 'spacesMake', 'spacesShelve', 'spacesDrop']) { const at = page.search(new RegExp('function ' + f + '\\(')), body = page.slice(at, page.indexOf('\n  }\n', at)), draws = body.indexOf('spacesDraw()'), sends = body.indexOf('spacesSave('); assert.ok(at > 0 && draws > 0 && sends > draws, f + ' sends before it shows'); }
  const save = page.slice(page.indexOf('function spacesSave('), page.indexOf("window.addEventListener('beforeunload'")); assert.ok(save.includes('if (k <= ws.drop) return null;') && save.includes("await ask('/api/spaces')") && save.includes('list: true'));
  assert.ok(!/render\(\)/.test(page), 'a press draws the whole page again');
});
test('every address of Spaces asks this file, and nothing of it is left in Connectors or in Tasks', () => {
  for (const f of ['3900164.js', '3897375.js']) { const src = fs.readFileSync(path.join(__dirname, f), 'utf8'); for (const gone of ['WITH RECURSIVE', 'function newSpace', 'function spaceDo', 'BELONGS']) assert.ok(!src.includes(gone) || (gone === 'WITH RECURSIVE' && !/WITH RECURSIVE t[ud]\b/.test(src)), f + ' works out who is in a space by itself again: ' + gone); }
  assert.ok(!/['"]\/api\/tasks\/(space|member)/.test(main + page), 'Tasks has an address of its own for spaces again');
});

/* On a real database: a company made, sorted, moved, closed and left, each step by who does it, and read again as the page is */
async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const IN = spaces.IN, ENTITY = 12274; await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.interactions_id_seq', 50000)`);
    const add = async (by, type, c = {}) => N((await q(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_replaces => $8) AS id`, [1, by, type, c.in ?? null, c.out ?? null, c.num ?? null, c.value ?? null, c.replaces ?? null]))[0].id);
    const entity = async (handle, by) => { const id = await add(by, ENTITY, { value: '@' + handle + '\n\n' + handle }); return id; };
    const L = {}; for (const h of ['Workspaces', 'SubTeam', 'TeamOrder', 'ClosedTeams', 'ArchivedTasks', 'ProjectCurrency', 'ProjectLanguage', 'PMSCompanyOf', 'PMSConnections', 'OnlyThisTeam', 'OnlyWhoRunsTheTeam', 'Active']) L[h.toLowerCase()] = await entity(h, 1);
    const who = {}; for (const h of ['ada', 'bo', 'cy', 'di']) { const id = await entity(h, 1); who[h] = { id, handle: h, powers: STARTS }; await add(id, IN, { in: L.active, out: id }); }
    let beat = 0; const born = async (_, list) => Object.fromEntries(list.map(h => [h.toLowerCase(), L[h.toLowerCase()] || 0]));
    spaces.use({ q, idsOf: born, admins: new Set(), members: async () => [L.active], domains: 0, pulse: async () => String(beat) });
    const a = make({ pool, q, profiles: () => ({ shown: x => x, of: async () => ({ profiles: [] }) }), pub: { Say, LANGUAGES: 0 }, Refuse, idsOf: born, freeHandle: async (_, name) => name.replace(/\W/g, ''), bosses: async () => [], isMember: async id => Object.values(who).some(w => w.id === id), moved: () => { beat++; } });
    const act = (m, body) => a.act({ id: 1 }, who[m], body), no = async (m, body, why) => assert.rejects(act(m, body), why), tree = async m => (await a.list(who[m])).list.map(w => '  '.repeat(w.depth) + w.handle + (w.shut ? ' (closed)' : '') + ' ' + w.members).join('\n');
    const is = (x, y, why) => { assert.deepStrictEqual(x, y, why); n++; };

    for (const name of ['Company', 'Canada', 'USA', 'Night']) await act('ada', { do: 'new', name });
    await act('ada', { do: 'add', space: 'Canada', member: 'bo', role: 'admin' }); await act('ada', { do: 'add', space: 'Night', member: '@cy' });
    is((await a.brief(who.bo)).map(t => [t.handle, t.runs, t.role]), [['Canada', true, 'admin']]);
    is((await a.one(who.bo, 'Canada')).members.map(m => m.handle + ' ' + m.role), ['ada admin', 'bo admin'], 'whoever made it goes on running it when somebody else is made an administrator');
    const put = await act('ada', { do: 'move', space: 'Canada', under: 'Company' }); is([put.gained, put.lost], [0, 0], 'who is only in Canada gains nothing by it, and whoever runs both had it'); await act('ada', { do: 'move', space: 'USA', under: 'Company', before: 'Canada' }); await act('ada', { do: 'move', space: 'Night', under: 'Canada' });
    is(await tree('ada'), 'Company 3\n  USA 1\n  Canada 3\n    Night 2', 'put before a space, and each counting everyone under it once');
    await act('ada', { do: 'move', space: 'Canada', before: 'USA' }); is(await tree('ada'), 'Company 3\n  Canada 3\n    Night 2\n  USA 1');
    is([await tree('bo'), await tree('cy')], ['Canada 3\n  Night 2', 'Night 2']);
    // each member's own order of the spaces at the top of their list
    await act('bo', { do: 'new', name: 'Mine' }); await act('bo', { do: 'new', name: 'Yours' }); is((await tree('bo')).split('\n').filter(l => !l.startsWith(' ')), ['Yours 1', 'Mine 1', 'Canada 3'], 'the newest first until they are sorted');
    await act('bo', { do: 'move', space: 'Yours', before: '' }); await act('bo', { do: 'move', space: 'Canada', before: 'Mine' }); is((await tree('bo')).split('\n').filter(l => !l.startsWith(' ')), ['Canada 3', 'Mine 1', 'Yours 1']);
    is([(await a.brief(who.bo)).map(t => t.handle), (await a.order(who.bo)).length, await a.order(null)], [['Canada', 'Night', 'Mine', 'Yours'], 3, []], 'every other list of spaces stands in that order too, Tasks\' among them');
    is(await tree('ada'), 'Company 3\n  Canada 3\n    Night 2\n  USA 1', 'and nobody else\'s');
    // a setting that comes down: a space that says no currency goes by that of the space above it, once the field stands on the list of those that do. Its own word comes first, and a setting that is not on the list stays with whoever says it
    { const memory = require('../memory'), at = new Map((await a.brief(who.ada)).map(t => [t.handle, t.id])), cad = await entity('CAD', 1), usd = await entity('USD', 1), english = await entity('English', 1), says = (field, space, what) => add(who.ada.id, IN, { in: L[field], out: at.get(space), num: what });
      await says('projectcurrency', 'Company', cad); await says('projectlanguage', 'Company', english); await says('projectcurrency', 'USA', usd); memory.forget();
      const cur = async (...names) => { const m = await a.money(names.map(h => at.get(h))); return names.map(h => { const c = m.get(at.get(h)); return !c ? '' : c.name + (c.from ? ' of ' + [...at].find(([, id]) => id === c.from)[0] : ''); }); };
      is(await cur('Company', 'Canada', 'Night', 'USA'), ['CAD', '', '', 'USD'], 'where Mench holds no list of what comes down, each space goes by its own word');
      L.settingsthatcomedown = await entity('SettingsThatComeDown', 1); await add(1, IN, { in: L.settingsthatcomedown, out: L.projectcurrency }); memory.forget();
      is(await cur('Company', 'Canada', 'Night', 'USA'), ['CAD', 'CAD of Company', 'CAD of Company', 'USD'], 'the currency comes down to the spaces that say none, and a space that says its own keeps it');
      const mine = new Map((await a.mine(who.ada)).map(t => [t.handle, [t.currency && t.currency.name, t.language && t.language.name]]));
      is(['Company', 'Canada', 'Night', 'USA'].map(h => mine.get(h)), [['CAD', 'English'], ['CAD', null], ['CAD', null], ['USD', null]], 'and a setting that is not on that list stays with whoever says it');
      is([[...await a.unsaid(who.ada, { id: at.get('Night') })].map(([f, w]) => [f === L.projectcurrency, w]), [...await a.unsaid(who.ada, { id: at.get('Company') })], [...await a.unsaid(who.ada, { id: at.get('USA') })].map(([, w]) => w)], [[[true, 'CAD, as Company has it']], [], ['CAD, as Company has it']], 'its window says whose word it goes by, and the one at the top goes by nothing but its own');
    }
    await act('bo', { do: 'new', name: 'Newest' }); is((await tree('bo')).split('\n').filter(l => !l.startsWith(' ')), ['Newest 1', 'Canada 3', 'Mine 1', 'Yours 1'], 'a new space stands first, in a list that was sorted too'); await act('bo', { do: 'delete', space: 'Newest', confirmed: true });
    // asking to join opens nothing until it is answered
    await act('di', { do: 'join', space: 'Night' }); is([await tree('di'), (await a.list(who.di)).asked.map(t => t.handle), (await a.list(who.bo)).list.find(w => w.handle === 'Night').asking], ['', ['Night'], 1]);
    await no('cy', { do: 'letin', space: 'Night', member: 'di' }, Refuse); await act('bo', { do: 'letin', space: 'Night', member: 'di' }); is([await tree('di'), (await a.list(who.di)).asked], ['Night 3', []]);
    // closed to the spaces above: its name and its count, and nothing else
    const shut = await add(who.ada.id, IN, { in: L.closedteams, out: spaces.find(await spaces.now(), 'Canada').id }); beat++;
    is(await tree('ada'), 'Company 4\n  Canada 4\n    Night 3\n  USA 1', 'who is placed in a closed space opens it all the same');
    await act('ada', { do: 'leave', space: 'Canada', confirmed: true }); is(await tree('ada'), 'Company 4\n  Canada (closed) 4\n  USA 1'); await assert.rejects(a.one(who.ada, 'Canada'), /do not belong/);
    await no('ada', { do: 'move', space: 'Night', under: 'USA' }, /Only who runs Canada/); await add(who.bo.id, require('../ids').REMOVAL, { replaces: shut }); beat++; is(await tree('ada'), 'Company 4\n  Canada 4\n    Night 3\n  USA 1');
    // whoever made a space leaves it for good, while somebody runs it from above
    is((await a.one(who.bo, 'Canada')).members.map(m => m.handle), ['bo'], 'ada made Canada, left it, and is not put back');
    // somebody placed in several spaces under one, added to the one above: asked first, then kept there or taken out of every one of them
    const placed = async h => { const p = await spaces.now(); return [...p.byId.values()].filter(t => t.people.has(who[h].id)).map(t => t.handle).sort(); }, was = [await tree('ada'), await placed('cy')];
    const said = await act('ada', { do: 'add', space: 'Company', member: 'cy' }); is([said.ok, said.places.map(x => x.handle), await placed('cy')], [false, ['Night'], was[1]], 'asked, and nothing written');
    is((await act('ada', { do: 'add', space: 'Company', member: 'cy', below: 'keep' })).out, undefined); is(await placed('cy'), ['Company', 'Night']);
    is((await act('ada', { do: 'add', space: 'Company', member: 'cy', below: 'out' })).out, 1); is([await placed('cy'), (await a.one(who.ada, 'Night')).above.map(m => m.handle).includes('cy'), (await a.list(who.cy)).list.some(w => w.handle === 'Night')], [['Company'], true, true], 'out of the one under it, which they open from above');
    await act('ada', { do: 'add', space: 'Night', member: 'cy' }); await act('ada', { do: 'remove', space: 'Company', member: 'cy', confirmed: true }); is([await tree('ada'), await placed('cy')], was, 'and back as it was');
    // a place at the top of a member's own list goes when the space goes under another they open
    const own = async h => N((await q(`SELECT count(*) AS n FROM mench.active_links WHERE entity_type = ${IN} AND entity_in = $1 AND entity_out = $2`, [L.teamorder, who[h].id]))[0].n), had = await own('bo'); await act('bo', { do: 'move', space: 'Yours', under: 'Mine' }); is([had > 0, await own('bo')], [true, had - 1]); await act('bo', { do: 'move', space: 'Yours', under: '', before: '', confirmed: true });
    // taken out of the company, a space is its own again; and deleted, the spaces under it go up to where it stood
    await no('bo', { do: 'move', space: 'Canada', under: '' }, /Only who runs Company/); await act('ada', { do: 'delete', space: 'Canada', confirmed: true }); is(await tree('ada'), 'Company 3\n  Night 3\n  USA 1');
    // what somebody wrote while they ran a space is the space's after they left; what they write afterwards is not
    await act('ada', { do: 'add', space: 'USA', member: 'cy', role: 'admin' }); const before = await add(who.cy.id, IN, { in: L.active, out: who.cy.id }); await act('ada', { do: 'remove', space: 'USA', member: 'cy', confirmed: true }); const after = await add(who.cy.id, IN, { in: L.active, out: who.cy.id });
    const ran = await spaces.ran(spaces.find(await spaces.now(), 'USA').id); is([ran(who.cy.id, before), ran(who.cy.id, after), ran(who.di.id, before), ran(who.ada.id, after)], [true, false, false, true]);
    // the same of every space at once, in one question
    const p$ = await spaces.now(), each = await spaces.ranEach([...p$.byId.keys(), 999999999]); is(each.size, p$.byId.size); for (const id of p$.byId.keys()) { const one = await spaces.ran(id); for (const w of Object.values(who)) for (const at of [1, before, after]) assert.strictEqual(each.get(id)(w.id, at), one(w.id, at)); }
    // an entity made a space
    const old = await entity('OldCrew', who.di.id); await add(who.di.id, IN, { in: old, out: who.cy.id });
    const asks = await act('di', { do: 'adopt', entity: '@OldCrew' }); is([asks.ok, /already holds 1/.test(asks.ask)], [false, true]); await no('cy', { do: 'adopt', entity: 'OldCrew' }, Refuse); await no('di', { do: 'adopt', entity: 'cy' }, /A member is not made a space/);
    await act('di', { do: 'adopt', entity: 'OldCrew', confirmed: true }); is(await tree('cy'), 'OldCrew 2\nNight 3');
    /* Forty spaces and a few hundred moves by three people, chosen by chance: after each, the tree each of them has on their page
       (moved there by the page's own functions, before the server is asked) is the one the server then answers; and every move
       the page would not offer is refused, with nothing changed */
    let seed = 7; const dice = k => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % k; }, some = l => l[dice(l.length)];
    for (let i = 0; i < 34; i++) await act(some(['ada', 'ada', 'bo', 'cy']), { do: 'new', name: 'T' + i }); const everyone = (await a.list(who.ada)).list.filter(w => w.runs && !w.under); await act('ada', { do: 'add', space: some(everyone).handle, member: 'bo', role: 'admin' }); await act('ada', { do: 'add', space: some(everyone).handle, member: 'cy' });
    const shape = l => l.map(w => [w.handle, w.under, w.depth, w.level, w.kids, w.below, !!w.runs].join(':')).join('\n'); let went = 0, refused = 0;
    for (let i = 0; i < 260; i++) {
      const m = some(['ada', 'ada', 'ada', 'bo', 'cy']), r = await a.list(who[m]), seen = { deepest: r.deepest, list: r.list.map(w => ({ ...w })) }, t = tree$(seen), w = some(seen.list), to = dice(4) ? some(seen.list) : null, kids = seen.list.filter(x => x.under === (to ? to.id : 0) && x !== w), before = dice(3) ? some(kids) || null : null;
      const stays = w.under === (to ? to.id : 0), can = t.spacesSits(w, to), had = shape(r.list), body = { do: 'move', steps: [{ space: w.handle, ...(stays ? {} : { under: to ? to.handle : '' }), before: before ? before.handle : '' }] };
      const got = await act(m, { ...body, confirmed: true }).catch(e => e), after = await a.list(who[m]);
      if (!can) { assert.ok(got instanceof Refuse || got instanceof Say, 'step ' + i + ': ' + m + ' did what the page does not offer: ' + JSON.stringify(body)); assert.strictEqual(shape(after.list), had); refused++; continue; }
      assert.ok(got.ok, 'step ' + i + ': ' + m + ' was refused what the page offers: ' + JSON.stringify(body) + ' ' + (got.stack || '')); t.spacesPut(w, to, before); went++;
      if (after.list.some(x => x.id === w.id)) assert.strictEqual(shape(seen.list.map(x => ({ ...x, runs: (after.list.find(y => y.id === x.id) || {}).runs }))), shape(after.list), 'step ' + i + ': the page and the server part ways: ' + JSON.stringify(body)); }
    is([went > 60, refused > 30], [true, true], went + ' moved, ' + refused + ' refused');
  } finally { await pool.end(); }
}
(async () => {
  for (const [name, fn] of list) { try { await fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } }
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG);
  console.log('spaces: ' + n + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to write on a Mench)'));
})().catch(e => { console.error(e); process.exit(1); });
