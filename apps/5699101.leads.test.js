// Tests for Leads, the tab of People for whom a member wants to win (apps/5699101.leads.js, apps/5699101.page.leads.js). Run: node apps/5699101.leads.test.js What Mench is, in full: https://mench.com/about
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const S = require('./5699101.leads'), ID = require('../ids'), N = Number;

if (process.env.MENCH_TEST_PG) test('on a real database: a lead is one intent of whoever adds it, read by the people of its space, with how to reach them beside it; nobody is added twice; its stage, its words and its end', () => whole(process.env.MENCH_TEST_PG));

test('what is typed of one, or stands in a row: each field in its own form, what does not fit it said, and whoever has none of the ways to say who it is left out', () => {
  assert.deepStrictEqual(S.read({ name: ' Ana  Diaz ', email: 'ANA@x.co ', phone: '604 555 0199', link: 'zillow.com/homes/1', next: '1/5/2027', place: 'Kitsilano,\nVancouver', details: 'Ask @Bob\r\n\r\n  see #it ' }),
    { f: { name: 'Ana Diaz', email: 'ana@x.co', phone: '+16045550199', place: 'Kitsilano, Vancouver', link: 'https://zillow.com/homes/1', next: '2027-01-05', details: 'Ask @\u200bBob\nsee #\u200bit' }, bad: [], none: false });
  const r = S.read({ email: 'nope', phone: '12', link: 'see below', next: 'soon', details: 'x' }); assert.deepStrictEqual([r.f, r.bad.map(b => b[0]), r.none], [{ details: 'x' }, ['email', 'phone', 'link', 'next'], true]);
  assert.deepStrictEqual([S.read({}).none, S.read({ place: 'Oslo' }).none, S.read({ phone: '+44 20 7946 0958' }).f.phone], [true, false, '+442079460958']);
});
test('a lead is called by its name, else by where it is, else by its page; its words name nobody that was not meant, and say each thing on a line of its own', () => {
  const at = { Leads: 'Leads', HomeOwners: 'Homeowners', LeadPlace: 'LeadPlace', LeadLink: 'LeadLink', LeadNextStep: 'LeadNextStep', LeadSource: 'LeadSource' };
  assert.deepStrictEqual([{ name: 'Ana', place: 'Oslo' }, { place: 'Oslo' }, { link: 'https://www.zillow.com/a' }].map(S.titleOf), ['Ana', 'Oslo', 'zillow.com']); assert.ok(S.titleOf({ email: 'a@x.co' }));
  const text = S.textOf({ name: 'Ana @Diaz', place: '12 Elm #4', link: 'https://x.co/1', next: '2027-01-05', details: 'Two homes\nCalls back' }, { kind: 'HomeOwners', from: 'owners.csv', at, more: ['@Tag blue'], keeps: [';@Crew'] });
  assert.strictEqual(text, 'Ana @\u200bDiaz\n\nTwo homes\nCalls back\n\n@Leads\n@Homeowners\n@LeadPlace 12 Elm #\u200b4\n@LeadLink https://x.co/1\n@LeadNextStep 2027-01-05\n@LeadSource owners.csv\n@Tag blue\n;@Crew'); assert.deepStrictEqual(S.saidIn(text), { title: 'Ana @\u200bDiaz', details: 'Two homes\nCalls back' });
});
test('somebody is there already by the same address, number or page, however it is written; by name and place alone only where one of the two says no more', () => {
  const x = (title, more = {}) => ({ title, ...more }), f = S.finder([x('Ana', { email: 'ana@x.co' }), x('Ben', { phone: '+16045550199' }), x('Cho', { link: 'https://X.co/Cho/' }), x('Dee', { place: 'Oslo' })]), is = y => (f.find(y) || {}).title;
  assert.deepStrictEqual([x('A. Diaz', { email: 'ANA@x.co' }), x('B', { phone: '(604) 555-0199' }), x('C', { link: 'https://x.co/cho' }), x('dée', { place: 'oslo' }), x('Ana')].map(is), ['Ana', 'Ben', 'Cho', 'Dee', 'Ana']);
  assert.deepStrictEqual([x('Ana', { email: 'other@x.co' }), x('Dee', { place: 'Bergen' }), x('Eve')].map(is), [undefined, undefined, undefined], 'two people may have one name'); f.add(x('Eve')); assert.strictEqual(is(x('eve')), 'Eve');
});

// the page: a sheet as the browser read it, and which of its columns is taken for what
const src = fs.readFileSync(path.join(__dirname, '5699101.page.leads.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const FIELDS = { name: 'Name', email: 'Email address', phone: 'Phone number', place: 'Place', link: 'Web page', next: 'Next step', details: 'Details' };
const P = new Function('menuPairs', 'menuSay', cut('  const PL_JOINS', '  const plWhy = ') + 'return { plSheet, plRows, plGood };')(() => Object.entries(FIELDS), (list, k) => FIELDS[k]);
const took = rows => { const at = { sheets: [{ name: '', rows, at: rows.map((r, i) => i + 1) }] }; P.plSheet(at, 0); return at; };
test('a list says which column holds what: by the name of the column, by the form of what it holds, by a word they share, and the first with words in it is the name', () => {
  assert.deepStrictEqual(took([['Name', 'Phone number', 'Email address', 'Details'], ['Ana', '604 555 0199', 'ana@x.co', 'x']]).map, ['name', 'phone', 'email', 'details']);
  assert.deepStrictEqual(took([['ID', 'Company', 'Mail', 'Cell', 'URL', 'Call on', 'City'], ['17', 'Diaz Homes', 'ana@x.co', '(604) 555-0199', 'https://x.co', '2027-01-05', 'Oslo'], ['18', 'Elm Ltd', 'bo@x.co', '604 555 0111', 'https://y.co', '1/9/2027', 'Oslo']]).map, ['', 'name', 'email', 'phone', 'link', 'next', '']);
  assert.deepStrictEqual(took([['First name', 'Last name', 'Phone'], ['Ana', 'Diaz', '604 555 0199']]).map, ['name', 'name', 'phone'], 'a name in two columns'); assert.deepStrictEqual(took([['Name', 'Last name'], ['Ana Diaz', 'Diaz']]).map, ['name', ''], 'and one that is called so needs no other');
  const at = took([['Leads of 2026'], ['Name', 'Work phone', 'City'], ['Ana', '', 'Oslo']]); assert.deepStrictEqual([at.head, at.map], [1, ['name', '', '']], 'what stands over the head is no part of the list');
});
test('several columns fill a name, a place or the details together, each of the details with the column it came from, and a row keeps its number', () => {
  const at = took([['Name', 'Last', 'Beds', 'Details', 'Email address'], ['Ana', 'Diaz', '3', 'Calls back', 'ana@x.co'], ['', '', '', '', ''], ['', '', '4', '', '']]); at.map = ['name', 'name', 'details', 'details', 'email'];
  assert.deepStrictEqual(P.plRows(at), [{ n: 2, values: { name: 'Ana Diaz', details: 'Beds: 3\nCalls back', email: 'ana@x.co' } }, { n: 4, values: { details: 'Beds: 4' } }]); assert.deepStrictEqual(P.plRows(at).map(P.plGood), [true, false]);
});

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 3 }), q = async (sql, args) => (await pool.query(sql, args)).rows, mench = require('../interactions'), pub = require('../publish'), born = require('../born'), spaces = require('../spaces'), U = {};
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8')); born.forget(); await q(`SELECT setval('mench.interactions_id_seq', (SELECT max(id) FROM mench.interactions))`);
    const site = { id: 12274 }, has = async id => (await mench.entities(q, { id }, 'id')).length > 0, type = async (h, id, mark) => { if (!(await has(id))) await q('SELECT mench.append(12274, 12274, 12274, p_id => $2, p_value => $1)', ['@' + h + '\n' + mark + '\n' + h, id]); await mench.write(q, 12274, 12274, ID.INCLUDE, { entity_in: ID.MENTIONS, entity_out: id }); };
    await type('Mention', ID.MENTION, '@'); await type('IncludesAny', ID.INCLUDES_ANY, ';@'); pub.limitWith({ limits: [ID.INCLUDES_ANY] }); if (!(await has(ID.LISTED_INTENT))) await q(`SELECT mench.append(12274, 12274, 12274, p_id => $1, p_value => E'@ListIntent\\n\\nList Intent')`, [ID.LISTED_INTENT]);
    const entity = async h => (U[h] = N(await born.idOf(q, h)) || await mench.write(q, 12274, 12274, ID.ENTITY, { value: mench.entityOf({ handle: h, name: h }) }));
    for (const h of ['Leads', 'TeamUsers', 'HomeOwners', 'Guests', 'LeadNew', 'LeadContacted', 'LeadInConversation', 'LeadWon', 'LeadNotNow', 'LeadPlace', 'LeadLink', 'LeadNextStep', 'LeadSource', 'LeadEmail', 'LeadPhone', 'Skill', 'Me', 'Ann', 'Stranger', 'Crew', 'Tag']) await entity(h);
    const me = { id: U.Me, handle: 'Me' }, ann = { id: U.Ann, handle: 'Ann' }, stranger = { id: U.Stranger, handle: 'Stranger' }, opens = m => (m.id === U.Stranger ? [] : [{ id: U.Crew, handle: 'Crew', name: 'Crew', runs: m.id === U.Me }]);
    spaces.stub([{ id: U.Crew, handle: 'Crew', name: 'Crew', people: { [U.Me]: 'admin', [U.Ann]: 'member' } }]); require('../zones').stub({ site: 'America/Vancouver' }); let clock = Date.now();
    const removed = [], leads = S({ q, pool, pub, born, now: () => clock, mine: async m => opens(m), reads: m => ({ sql: `(p.creator = :me OR EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = p.id AND g.type = ${ID.INCLUDES_ANY} AND g.entity_in = ANY(:in::bigint[])))`, given: { me: m.id, in: opens(m).map(s => s.id) } }),
      remove: async (s, m, id) => { removed.push(id); const [p] = await mench.intents(q, { id }, 'version'); await mench.takeBack(q, 12274, m.id, [...(await mench.links(q, { intent_in: id }, 'id')).map(l => N(l.id)), N(p.version)]); } });
    const list = async (m, query = {}) => (await leads.page(m, query)).rows.map(x => x.name), no = (p, re) => assert.rejects(p, e => (e instanceof pub.Say || e instanceof pub.Refuse) && re.test(e.message)), add = (m, values, more = {}) => leads.act(site, m, { do: 'add', space: 'Crew', kind: 'HomeOwners', values, ...more });
    assert.deepStrictEqual([(await leads.page(null)).signin, (await leads.page(me)).any, await leads.count(null)], [true, false, null]); assert.deepStrictEqual((await leads.page(me, { view: 'form' })).spaces, [{ h: 'Crew', name: 'Crew', deep: 0 }]);

    // one by one: an intent of whoever adds it, how to reach them beside it, and nobody twice
    const one = await add(me, { name: 'Ana Diaz', email: 'Ana@x.co', phone: '604 555 0199', place: 'Oslo', next: '2027-01-05', details: 'Two homes' }); assert.strictEqual(one.made, 1); const row = async h => (await mench.intents(q, { named: h }, 'id, body, creator'))[0], ana = await row(one.lead);
    assert.strictEqual(N(ana.creator), U.Me); assert.ok(!/x\.co|555/.test(ana.body), 'no address and no number stands in its words'); const beside = async id => (await mench.links(q, { intent_in: id, type: ID.LISTED_INTENT }, 'entity_out, entity_in, value', 'id')).map(l => [N(l.entity_out), N(l.entity_in), l.value]);
    assert.deepStrictEqual(await beside(ana.id), [[U.LeadEmail, U.Crew, 'ana@x.co'], [U.LeadPhone, U.Crew, '+16045550199']]); const again = await add(ann, { name: 'A. Diaz', email: 'ana@x.co' }); assert.deepStrictEqual([again.made, again.lead], [0, one.lead]);
    await no(add(me, { details: 'who?' }), /Write their name/); await no(add(me, { name: 'Bo', email: 'bo' }), /not an email/); await no(add(me, { name: 'Bo' }, { space: 'Elsewhere' }), /Choose a/); await no(add(me, { name: 'Bo' }, { kind: '' }), /Choose what/); await no(add({ ...me, viaKey: 1 }, { name: 'Bo' }), /Sign in/);
    // who reads them, and what: a key is told no way to reach anybody
    assert.deepStrictEqual([await list(me), await list(ann), await list(stranger)], [['Ana Diaz'], ['Ana Diaz'], []]); clock += 9000; const seen = async m => { clock += 9000; const [x] = (await leads.page(m)).rows; return [x.email, x.phone, x.place, x.next]; }; assert.deepStrictEqual([await seen(ann), await seen({ ...me, viaKey: 1 })], [['ana@x.co', '+1 604 555 0199', 'Oslo', '2027-01-05'], [undefined, undefined, 'Oslo', '2027-01-05']]);
    const alone = await add(me, { name: 'Mine' }, { space: '', kind: 'Guests' }); assert.deepStrictEqual([(await list(ann)).includes('Mine'), (await leads.page(me, { lead: alone.lead })).lead.alone], [false, true]);

    // a list
    const got = await leads.act(site, me, { do: 'import', space: 'Crew', kind: 'TeamUsers', from: 'cleaners.csv', rows: [{ n: 2, values: { name: 'Bo', phone: '604 555 0111' } }, { n: 3, values: { email: 'ANA@x.co' } }, { n: 4, values: { details: 'x' } }, { n: 5, values: { name: 'Cy', email: 'cy' } }, { n: 6, values: { name: 'Bo', phone: '+1 604-555-0111' } }] });
    assert.deepStrictEqual([got.made.length, got.had, got.left.map(x => x.n), got.notes.map(x => x.n)], [2, 2, [4], [5]]); const all = await leads.page(me); assert.deepStrictEqual([all.total, all.open, all.kinds, all.stages.new], [4, 4, { TeamUsers: 2, HomeOwners: 1, Guests: 1 }, 4]);
    assert.deepStrictEqual([await list(me, { kind: 'TeamUsers' }), await list(me, { q: 'oslo' }), await list(me, { q: '604 555 0111' }), await list(me, { q: 'cleaners' }), await leads.count(me, 'ana')], [['Cy', 'Bo'], ['Ana Diaz'], ['Bo'], ['Cy', 'Bo'], 1]);

    // how it stands: anybody's to say who reads it, and what they became
    const bo = got.made[0], stage = (m, stage, more = {}) => leads.act(site, m, { do: 'stage', leads: [bo], stage, ...more }); assert.strictEqual((await stage(ann, 'contacted')).changed, 1); assert.strictEqual((await stage(ann, 'contacted')).changed, 0); await stage(me, 'won', { became: 'Ann' });
    const won = (await leads.page(me, { lead: bo })).lead; assert.deepStrictEqual([won.stage, won.became.h, won.mine], ['won', 'Ann', true]); assert.deepStrictEqual([(await list(me)).includes('Bo'), await list(me, { stage: 'won' }), (await beside((await row(bo)).id)).filter(x => x[0] !== U.LeadPhone).length], [false, ['Bo'], 1]); await no(stage(stranger, 'new'), /not here/); await no(stage(me, 'gone'), /Choose how/);

    // its words, by whoever brought it in or runs its space; what somebody wrote in it besides stays, and the way that is no more is taken back
    await pub.writeOne(q, { site, me, text: 'Ana Diaz\n\nTwo homes\n\n@Leads\n@HomeOwners\n@LeadPlace Oslo\n@LeadNextStep 2027-01-05\n@LeadSource by hand\n@Tag blue\n;@Crew', edit: N(ana.id) }); await no(leads.act(site, ann, { do: 'change', lead: one.lead, kind: 'HomeOwners', values: { name: 'X' } }), /Only whoever/);
    await leads.act(site, me, { do: 'change', lead: one.lead, kind: 'Guests', values: { name: 'Ana', email: 'ana@y.co', next: '2026-01-05', details: 'Three homes' } }); const now$ = (await leads.page(ann, { lead: one.lead })).lead; assert.deepStrictEqual([now$.name, now$.kind, now$.email, now$.phone, now$.place, now$.details, now$.from], ['Ana', 'Guests', 'ana@y.co', undefined, undefined, 'Three homes', 'by hand']);
    assert.ok(new RegExp('@' + U.Tag + ' blue').test((await row(one.lead)).body)); assert.deepStrictEqual(await beside(ana.id), [[U.LeadEmail, U.Crew, 'ana@y.co']]); const first = (await leads.page(me)).rows[0]; assert.deepStrictEqual([first.name, first.due], ['Ana', true], 'whose next step is due stands first');

    // and its end
    await no(leads.act(site, me, { do: 'remove', leads: got.made }), /Confirm/); await no(leads.act(site, ann, { do: 'remove', leads: [one.lead], confirmed: true }), /Only whoever/); assert.deepStrictEqual(await leads.act(site, me, { do: 'remove', leads: got.made, confirmed: true }), { ok: true, removed: 2, left: 0 });
    assert.deepStrictEqual([removed.length, (await list(me, { stage: 'all' })).sort()], [2, ['Ana', 'Mine']]); assert.deepStrictEqual((await q('SELECT * FROM mench.compare()')).filter(r => N(r.held) !== N(r.same)), []);
  } finally { born.forget(); await q('DROP SCHEMA IF EXISTS mench CASCADE').catch(() => {}); await pool.end(); }
}
