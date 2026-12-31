// apps/31912.refnames.js: whom a text names, after a rename. On a scratch PostgreSQL database named in MENCH_TEST_PG: a description keeps whom it names by number, a rename is one
// interaction, and everything that references what was renamed shows its new name. Run: node apps/31912.refnames.test.js      What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), refnames = require('./31912.refnames'), { ENTITY, INTENT, INCLUDE } = require('../ids'), mench = require('../interactions'), N = Number;
const at = f => fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8');
// what is looked through is what the index holds, in the same words: else a rename reads every entity there is
const index = /CREATE INDEX active_entities_naming ON mench\.active_entities \(id\) WHERE (.*?);\s/.exec(at('schema.sql'));
assert.ok(index && refnames.NAMING('u').replace(/u\./g, '') === index[1], 'the question and the index say who names somebody in the same words');

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url }), q = async (sql, args) => (await pool.query(sql, args)).rows;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(at(f)); await q(`SELECT setval('mench.interactions_id_seq', 4000000)`);
    const site = 12274, put = (type, value, id, replaces) => mench.write(q, site, site, type, { [type === ENTITY ? 'entity_in' : 'intent_in']: id, value, replaces });
    const count = async () => N((await q('SELECT count(*) AS n FROM mench.interactions'))[0].n), row = async id => (await mench.entities(q, { id }, 'handle, name, coalesce(cover, \'\') AS cover, coalesce(bio, \'\') AS bio, version'))[0];
    const said = async id => (await mench.interactions(q, { id }, 'value'))[0].value, right = async why => assert.deepStrictEqual((await q('SELECT cache FROM mench.compare() WHERE held <> same')).map(r => r.cache), [], why);
    const again = async (id, type, change) => { const [c] = await q(`SELECT version FROM mench.${type === ENTITY ? 'active_entities' : 'active_intents'} WHERE id = $1`, [id]); return put(type, change, id, N(c.version)); };

    const spaces = await put(ENTITY, '@Spaces\nfar fa-people\nSpaces'), photo = await put(ENTITY, '@Image0ab\nhttps://x.test/a.jpg\nA photo'), far = await put(ENTITY, '@Instagram.ada\nA\nAda there'), rule = await put(INTENT, '#ShareASpace\nShare a space');
    const lobby = await put(ENTITY, '@Lobby\n@image0AB\nNew Space\nStands in @spaces, (@Spaces) and *@Spaces\'s own; see #shareaspace and @Instagram.ada.\nNot a@Spaces.com, @Spaces2, @SpacesToo, room #1205, @2 or @nobody. {@Spaces} and {space} are words of the site');

    // whom it names is kept by number, and read by the name of today
    assert.strictEqual(await said(lobby), `@Lobby\n@{${photo}}\nNew Space\nStands in @{${spaces}}, (@{${spaces}}) and *@{${spaces}}'s own; see #{${rule}} and @{${far}}.\nNot a@Spaces.com, @Spaces2, @SpacesToo, room #1205, @2 or @nobody. {@Spaces} and {space} are words of the site`);
    assert.deepStrictEqual([(await row(lobby)).cover, (await row(lobby)).bio], ['@Image0ab', "Stands in @Spaces, (@Spaces) and *@Spaces's own; see #ShareASpace and @Instagram.ada.\nNot a@Spaces.com, @Spaces2, @SpacesToo, room #1205, @2 or @nobody. {@Spaces} and {space} are words of the site"]);
    await right('the caches are what the interactions say');

    // a rename is one interaction: of what is renamed, and of nothing else
    const one = async (what, work) => { const n = await count(), before = await row(lobby); await work(); assert.strictEqual(await count(), n + 1, what + ' is one interaction'); const now = await row(lobby); assert.deepStrictEqual([now.handle, now.name, now.version], [before.handle, before.name, before.version], 'and what names it is as it was'); await right(what); return now; };
    let now = await one('a new name of an entity', () => again(spaces, ENTITY, '@Projects\nfar fa-people\nProjects'));
    assert.strictEqual(now.bio, "Stands in @Projects, (@Projects) and *@Projects's own; see #ShareASpace and @Instagram.ada.\nNot a@Spaces.com, @Spaces2, @SpacesToo, room #1205, @2 or @nobody. {@Spaces} and {space} are words of the site"); assert.strictEqual(now.name, 'New Space', 'a name that says the word is a name of its own');
    now = await one('a new name of an intent', () => again(rule, INTENT, '#ShareAProject\nShare a space')); assert.ok(now.bio.includes('see #ShareAProject and'));
    now = await one('a new name of a photo', () => again(photo, ENTITY, '@Sunset\nhttps://x.test/a.jpg\nA photo')); assert.strictEqual(now.cover, '@Sunset');
    now = await one('other capitals', () => again(spaces, ENTITY, '@PROJECTS\nfar fa-people\nProjects')); assert.ok(now.bio.startsWith('Stands in @PROJECTS, (@PROJECTS)'));
    await one('a new title alone', () => again(spaces, ENTITY, '@PROJECTS\nfar fa-people\nTeams'));

    // an entity that names itself; one that is gone, by the last name it had; and one merged into another, by the other's
    const self = await put(ENTITY, '@Mirror\nM\nMirror'); await again(self, ENTITY, '@Mirror\nM\nMirror\nI am @Mirror'); await again(self, ENTITY, '@Glass\nM\nMirror\nI am @mirror'); assert.strictEqual((await row(self)).bio, 'I am @Glass'); await right('one that names itself');
    await mench.takeBack(q, site, site, (await row(far)).version); assert.ok((await row(lobby)).bio.includes('and @Instagram.ada.')); await right('one that is gone');
    const team = await put(ENTITY, '@Team\nT\nTeam'); await mench.write(q, site, site, INCLUDE, { entity_in: spaces, entity_out: team, value: '@PROJECTS merged into @Team', replaces: (await row(spaces)).version });
    assert.ok((await row(lobby)).bio.startsWith("Stands in @Team, (@Team) and *@Team's own")); await right('one merged into another'); const crew = await again(team, ENTITY, '@Crew\nT\nTeam'); assert.ok(crew && (await row(lobby)).bio.startsWith('Stands in @Crew,'), 'and follows that one from then on'); await right('the other renamed');

    // the caches made again from the interactions alone say the same
    const snap = async () => JSON.stringify(await mench.entities(q, {}, '*', 'id')), before = await snap(); await q('SELECT mench.rebuild()'); assert.strictEqual(await snap(), before);

    // a description from before names were kept by number, and one that names somebody who took the name since, are given it once; what nobody goes by stays words
    await pool.query(`BEGIN; SET LOCAL mench.bulk = 'on'; SELECT mench.append(12274, 12274, 12274, p_value => E'@Old\\nO\\nOld\\nWritten to @crew and @later, long ago'); COMMIT`); const [old] = await mench.entities(q, { named: 'Old' }, 'id');
    assert.ok((await said(N(old.id))).endsWith('Written to @crew and @later, long ago'));
    const lines = [], refs = refnames({ q, pool, log: l => lines.push(l) }), found = await refs.sweep({ domain: site, by: site }); assert.deepStrictEqual([found, (await row(N(old.id))).bio], [{ found: 1, written: 1 }, 'Written to @Crew and @later, long ago']);
    assert.match(lines[0], /named somebody by a name: 1\. 1 name them by number now/); assert.deepStrictEqual([await refs.sweep({ domain: site, by: site }), lines.length], [{ found: 0, written: 0 }, 1], 'and nothing is found from then on');
    const later = await put(ENTITY, '@Later\nL\nLater'); assert.deepStrictEqual([(await refs.sweep({ domain: site, by: site, most: 0 })).written, (await refs.sweep({ domain: site, by: site })).written], [0, 1]); await right('the sweep');

    // which entities read otherwise since a rename, by the name of what was renamed: what the server's memory is told (apps/4341.pulse.js)
    assert.deepStrictEqual((await Promise.all([['@crew'], ['@Later', '#ShareAProject'], ['@Nowhere'], []].map(names => refs.naming(names)))).map(l => l.sort((a, b) => a - b)), [[lobby, N(old.id)], [lobby, N(old.id)], [], []]);
    let clock = 5000; const told = [], { pulse } = require('./4341.pulse')({ q, naming: refs.naming, changed: list => told.push(...list), now: () => clock }); await pulse(); told.length = 0;
    await again(later, ENTITY, '@Soon\nL\nLater'); await again(rule, INTENT, '#ShareIt\nShare a space'); clock += 5000; await pulse();
    assert.deepStrictEqual(told.map(x => x[0]).filter((x, i, all) => all.indexOf(x) === i).sort((a, b) => a - b), [lobby, N(old.id), later].sort((a, b) => a - b));

    // words a change of the code adds to a description (tray.js) are added once, whatever name they name somebody by
    require('../born').forget(); const lay = () => require('../registry').write(pool, { domain: site, creator: site, by: '', changes: [{ handle: 'Lobby', was: 'are words of the site', now: 'are words of the site, beside @spaces' }] });
    assert.deepStrictEqual([(await lay()).changes, (await row(lobby)).bio.split('are words of the site')[1], (await lay()).changes, (await row(lobby)).bio.split('are words of the site').length], [1, ', beside @Crew', 0, 2]); await right('what the tray adds');
    return 1;
  } finally { await pool.end(); }
}
(async () => { const n = process.env.MENCH_TEST_PG ? await whole(process.env.MENCH_TEST_PG) : 0; console.log('refnames: ' + (1 + n) + ' tests passed' + (n ? '' : ' (set MENCH_TEST_PG to a scratch database for the renames)')); })().catch(e => { console.error(e); process.exitCode = 1; });
