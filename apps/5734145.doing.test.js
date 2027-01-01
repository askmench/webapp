// What an AI model may propose about projects (apps/5734145.doing.js). Run: node apps/5734145.doing.test.js
// With a scratch PostgreSQL database named in MENCH_TEST_PG (e.g. "postgres:///mench_scratch") it is proposed and carried out on a Mench; the database is emptied.
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const spaces = require('../spaces'), doing = require('./5734145.doing'), make = require('./5734145');
class Say extends Error {} class Refuse extends Error {}
const STARTS = ['maystartspaces'];      // whoever may start one (rights.js)
let passed = 0; const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };

(async () => {
  await test('each is a skill of its own, is shown before it is done, and is done by nobody without a press', () => {
    const acts = doing({ q: async () => [], named: {}, act: async () => ({}), isMember: async () => true, Say, Refuse }); assert.deepStrictEqual(acts.map(a => [a.key, a.is, typeof a.plan, typeof a.run, a.soon]), [
      ['change_project_people', 'ChangeWhoIsInAProjectOnceApproved', 'function', 'function', undefined], ['move_project', 'MoveAProjectOnceApproved', 'function', 'function', undefined], ['start_project', 'StartAProjectOnceApproved', 'function', 'function', undefined]]);
  });
  if (process.env.MENCH_TEST_PG) await whole(process.env.MENCH_TEST_PG).catch(e => { console.error('FAILED: on a real database\n', e); process.exitCode = 1; });
  if (!process.exitCode) console.log('what a model may propose about projects: ' + passed + ' tests passed' + (process.env.MENCH_TEST_PG ? '' : ' (set MENCH_TEST_PG to a scratch database to carry it out on a Mench)'));
})();

async function whole(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4 }), q = async (sql, args) => (await pool.query(sql, args)).rows, N = Number;
  try {
    await q('DROP SCHEMA IF EXISTS mench CASCADE'); for (const f of ['schema.sql', 'first.sql']) await q(fs.readFileSync(path.join(__dirname, '..', 'db', f), 'utf8'));
    const ENTITY = 12274, IN = spaces.IN; await q(`SELECT mench.append(12274, 12274, 12274, p_id => 1, p_value => E'@Site\\n\\nSite')`); await q(`SELECT setval('mench.interactions_id_seq', 50000)`);
    const add = async (by, type, c = {}) => N((await q('SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_replaces => $8) AS id', [1, by, type, c.in ?? null, c.out ?? null, c.num ?? null, c.value ?? null, c.replaces ?? null]))[0].id);
    const L = {}; for (const h of ['Workspaces', 'SubTeam', 'TeamOrder', 'ClosedTeams', 'ArchivedTasks', 'Active']) L[h.toLowerCase()] = await add(1, ENTITY, { value: '@' + h + '\n\n' + h });
    const who = {}; for (const [h, name] of [['ada', 'Ada Lee'], ['bo', 'Bo Chen'], ['cy', 'Cy Diaz'], ['di', 'Di Park'], ['eve', 'Eve Ray']]) { const id = await add(1, ENTITY, { value: '@' + h + '\n\n' + name }); who[h] = { id, handle: h, name, powers: h === 'eve' ? [] : STARTS }; await add(id, IN, { in: L.active, out: id }); }
    let beat = 0; const idsOf = async (_, list) => Object.fromEntries(list.map(h => [h.toLowerCase(), L[h.toLowerCase()] || 0])), isMember = async id => Object.values(who).some(w => w.id === N(id));
    spaces.use({ q, idsOf, admins: new Set(), members: async () => [L.active], domains: 0, pulse: async () => String(beat) });
    const app = make({ pool, q, profiles: () => ({ shown: x => x, of: async () => ({ profiles: [] }) }), pub: { Say, LANGUAGES: 0 }, Refuse, idsOf, freeHandle: async (_, name) => name.replace(/\W/g, ''), bosses: async () => [], isMember, moved: () => { beat++; } }), site = { id: 1 }, press = (m, body) => app.act(site, who[m], body);
    const acts = doing({ q, named: require('./5699954.named')({ q }), act: app.act, isMember, Say, Refuse }), of = k => acts.find(a => a.key === k), plan = (m, k, g) => of(k).plan(null, g, { me: who[m], site }), run = (m, k, w) => of(k).run(null, w, { me: who[m], site }), does = async (m, k, g) => run(m, k, (await plan(m, k, g)).with);
    const lines = p => p.shows[0].lines, folk = async h => (await app.one(who.ada, h)).members.map(x => x.handle + ' ' + x.role).sort(), refused = (p, re) => assert.rejects(p, e => e.kind === 'asked' && re.test(e.message));
    for (const name of ['Company', 'Canada', 'Night Crew', 'Elsewhere']) await press('ada', { do: 'new', name }); await press('ada', { do: 'add', space: 'Company', member: 'cy' }); await press('ada', { do: 'move', space: 'NightCrew', under: 'Canada' });

    await test('who is in a project: put in, made an administrator, taken out, each in a line with what follows from it, and nothing before the yes', async () => {
      const p = await plan('ada', 'change_project_people', { space: 'Canada', members: '@bo', administrators: 'Cy Diaz' }); assert.deepStrictEqual([p.on, p.says, lines(p)], ['Canada', 'Change who is in Canada', ['+Cy Diaz (@cy), administrator', '+Bo Chen (@bo), member', 'Bo Chen, Cy Diaz will see what is kept to it, and to the space under it']]);
      assert.deepStrictEqual(await folk('Canada'), ['ada admin']); assert.deepStrictEqual(await run('ada', 'change_project_people', p.with), { said: '', address: '/@Canada' }); assert.deepStrictEqual(await folk('Canada'), ['ada admin', 'bo member', 'cy admin']);
      const r = await plan('ada', 'change_project_people', { space: '@canada', administrators: ['bo'], members: ['cy'], out: 'me' }); assert.deepStrictEqual(lines(r), ['-Bo Chen (@bo), member', '+Bo Chen (@bo), administrator', '-Cy Diaz (@cy), administrator', '+Cy Diaz (@cy), member', '-Ada Lee (@ada), administrator', 'Ada Lee stays in Night Crew']);
      await run('ada', 'change_project_people', r.with); assert.deepStrictEqual((await app.one(who.bo, 'Canada')).members.map(x => x.handle + ' ' + x.role).sort(), ['bo admin', 'cy member']); await does('bo', 'change_project_people', { space: 'Canada', administrators: 'ada' });
    });
    await test('only of a project they run, by names that are one person each, and never without somebody who runs it', async () => {
      await refused(plan('cy', 'change_project_people', { space: 'Canada', members: 'di' }), /Only an administrator of Canada does that/); await refused(plan('di', 'change_project_people', { space: 'Canada', members: 'di' }), /No space of yours is called Canada/);
      await refused(plan('ada', 'change_project_people', { space: 'Canada', members: 'Zoe' }), /Nobody you share a space with is called Zoe/); await refused(plan('ada', 'change_project_people', { space: 'Canada', members: 'cy' }), /who is not already/); await refused(plan('ada', 'change_project_people', { space: 'Canada', out: 'di' }), /Di Park is not in Canada|Nobody you share/);
      await refused(plan('ada', 'change_project_people', { space: 'Elsewhere', out: 'me' }), /somebody has to run Elsewhere/); await refused(plan('ada', 'change_project_people', { space: 'Canada', members: 'Canada' }), /Nobody you share/);
    });
    await test('where a project stands: under another or at the top, with whom it opens to and whom it closes to', async () => {
      const p = await plan('ada', 'move_project', { space: 'Elsewhere', under: 'Company' }); assert.deepStrictEqual([p.says, lines(p)], ['Move Elsewhere under Company', ['-At the top', '+Under Company', 'Cy Diaz will see it']]); await run('ada', 'move_project', p.with); assert.ok((await spaces.of(who.cy)).opens.has((await spaces.find(await spaces.now(), 'Elsewhere')).id));
      const back = await plan('ada', 'move_project', { space: 'Elsewhere', under: 'top' }); assert.deepStrictEqual(lines(back), ['-Under Company', '+At the top', 'Cy Diaz will not see it any more']); await run('ada', 'move_project', back.with); assert.ok(!(await spaces.of(who.cy)).opens.has((await spaces.find(await spaces.now(), 'Elsewhere')).id));
      await refused(plan('ada', 'move_project', { space: 'Elsewhere', under: 'top' }), /at the top already/); await refused(plan('ada', 'move_project', { space: 'Canada', under: 'Night Crew' }), /does not go under itself/); await refused(plan('bo', 'move_project', { space: 'Canada', under: 'Company' }), /No space of yours is called Company/); await refused(plan('ada', 'move_project', { space: 'Canada' }), /Say which space it goes under/);
    });
    await test('a new project, with the one it goes under, what it is for and who is in it from the start', async () => {
      const p = await plan('ada', 'start_project', { name: 'Spring Clean', under: 'Company', about: 'The homes that are cleaned in April', members: 'di, bo', administrators: 'cy' }); assert.deepStrictEqual(lines(p), ['+Spring Clean', '+Under Company', '+The homes that are cleaned in April', '+You run it', '+Cy Diaz (@cy), administrator', '+Di Park (@di), member', '+Bo Chen (@bo), member']);
      assert.deepStrictEqual(await run('ada', 'start_project', p.with), { said: '', address: '/@SpringClean' }); assert.deepStrictEqual(await folk('SpringClean'), ['ada admin', 'bo member', 'cy admin', 'di member']); await refused(plan('ada', 'start_project', { name: 'spring clean' }), /is there already: @SpringClean/);
      await refused(plan('eve', 'start_project', { name: 'Mine' }), /who were given that/); await refused(plan('ada', 'start_project', { name: 'x' }), /a name/);
    });
    await test('what Projects refuses at the press is said, and not done', async () => { const p = await plan('bo', 'change_project_people', { space: 'Canada', members: 'di' }); await press('ada', { do: 'role', space: 'Canada', member: 'bo', role: 'member' }); await refused(run('bo', 'change_project_people', p.with), /Only an administrator of Canada does that/); assert.ok(!(await folk('Canada')).some(x => x.startsWith('di'))); });
  } finally { await pool.end(); }
}
