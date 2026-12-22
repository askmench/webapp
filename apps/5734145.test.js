// Tests for Teams (apps/5734145.page.js, and its server side in apps/3900164.js). Run: node apps/5734145.test.js
// Shervin, 18 December 2026, 5:39 and 5:41 am: teams under teams, five levels deep, moved and renamed only by who runs them.
// (What is written on the ledger is checked against a database, not here.)
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const page = fs.readFileSync(path.join(__dirname, '5734145.page.js'), 'utf8'), server = fs.readFileSync(path.join(__dirname, '3900164.js'), 'utf8'), main = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
let n = 0; const waits = [], test = (name, fn) => { const r = fn(); n++; if (r && r.then) waits.push(r.catch(e => { console.error(name + ': ' + e.message); process.exit(1); })); };

test('the table of connections left Teams', () => {
  assert.ok(!page.includes('wsconns') && !page.includes('data-wsshare') && !page.includes('data-wsunshare'));
});
// Shervin, 22 December 2026, 2:05 pm: "The choice comes back, on each connection's own line in Connectors"
test('the teams of a connection are chosen on its own line in Connectors, and a team it leaves is asked about first', () => {
  const at = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), card = at('3900164.page.js'), win = at('3900164.page.connections.js');
  assert.ok(card.includes('const pmsTeams = c =>') && card.includes(': pmsTeams(c) + pmsCfLine(c)'), 'a connection\'s line does not show its teams');
  assert.ok(win.includes("{ do: 'place', connection: f.dataset.pmsteamsform, teams }") && win.includes('if (r && r.leaves && r.leaves.length)') && win.includes('await send({ confirmed: true })'));
  const act = server.slice(server.indexOf("if (act === 'place') {"), server.indexOf('const w = await workspaceRow(at, body.workspace);'));
  assert.ok(act.length > 500 && act.indexOf('body.confirmed !== true) return { ok: false, leaves }') < act.indexOf('await write('), 'it is taken out of a team before that is asked about');
  assert.ok(act.includes('await mine(me, body.connection)') && act.includes('!(await belongs(me, t.id))'), 'by who made it, into teams they belong to');
});
test('a grip, a plus and a pen only on a team its reader runs', () => {
  assert.ok(page.includes("(w.runs ? '<button type=\"button\" class=\"wsgrip\" data-wsgrip") && page.includes("(w.runs && !full ? '<button type=\"button\" class=\"pmsib wsdo\" data-wsaddunder=") && page.includes("(w.runs ? '<button type=\"button\" class=\"pmsib wsdo\" data-wsedit="));
  assert.ok(page.includes("const line = e.target.closest('.wstree > .wsmine > .wsl1'); if (!line) return;"), 'a line its reader does not run can be carried');
});
test('no team under itself, under a team under it, under one its reader does not run, or too deep', () => {
  const fits = new Function('wsSeen', 'teamsBy', 'return ' + /const teamsFits = ([^\n]+);\n/.exec(page)[1].replace(/teamsUnder\(to, w\)/, '(() => { for (let x = teamsBy(to.under); x; x = teamsBy(x.under)) if (x.id === w.id) return true; return false; })()'));
  const list = [{ id: 1, runs: true, under: 0, level: 1, below: 2 }, { id: 2, runs: true, under: 1, level: 2, below: 1 }, { id: 3, runs: true, under: 2, level: 3, below: 0 }, { id: 4, runs: false, under: 0, level: 1, below: 0 }, { id: 5, runs: true, under: 0, level: 1, below: 0 }];
  const by = id => list.find(x => x.id === id) || null, f = fits({ deepest: 3, list }, by);
  assert.strictEqual(f(by(1), by(3)), false, 'under a team under it');
  assert.strictEqual(f(by(1), by(1)), false, 'under itself');
  assert.strictEqual(f(by(5), by(4)), false, 'under a team its reader does not run');
  assert.strictEqual(f(by(4), by(5)), false, 'a team its reader does not run');
  assert.strictEqual(f(by(5), by(2)), true);
  assert.strictEqual(f(by(5), by(3)), false, 'past the deepest level');
  assert.strictEqual(f(by(3), by(2)), false, 'where it stands already');
  assert.strictEqual(f(by(3), null), true); assert.strictEqual(f(by(5), null), false, 'at the top already');
});
test('a name that begins with @ makes a source that exists a team', () => {
  assert.ok(page.includes("ref = /^@\\S+$/.test(typed)") && page.includes("ref ? { do: 'adopt', user: typed, under, ...more } : { do: 'new', name: typed, under }"));
});
test('the server: five levels, written under @SubTeam, by who runs both teams; who runs a team renames it', () => {
  assert.ok(server.includes('const DEEPEST = 5;') && server.includes("await add(run, site, me.id, at.subteam, { user_in: p.id, user_out: w.id });"));
  assert.ok(/if \(act === 'move'\) \{[\s\S]*?if \(!\(await runs\$\(me, w\)\)\) throw new Refuse/.test(server) && server.includes("if (!(await runs$(me, p))) throw new Refuse("));
  assert.ok(main.includes('(await tasks.ownsWorkspace(me, u)) || (await pms.runsTeam(me, u))'));
});
test('access goes down the tree and members are counted up it', () => {
  // Shervin, 18 December 2026, 5:50 am
  assert.ok(server.includes("const BELONGS = (co, who, adm) => teamTree.sub ? `EXISTS (SELECT 1 FROM ${TEAMS_UP(co, teamTree.sub)} ta(id) WHERE ${BELONGS1('ta.id', who, adm)})` : BELONGS1(co, who, adm);"), 'who is placed in a team no longer opens the teams under it');
  assert.ok(server.includes('members: m.length, direct: w.people.length,') && server.includes('(await setOfEach(at.projectcurrency, [w.id])).get(w.id)), below, subteams,'), 'a team no longer counts the members of the teams under it');
  assert.ok(main.includes('stands = teams.STANDS_WITH(w)') && main.includes('gr.user_in IN ${stands}'), 'a note kept to a team no longer opens to the teams under and above it');      // (who it opens to, reader by reader: teams.test.js)
  const up = require('./3900164').TEAMS_UP('$1', 77), down = require('./3900164').TEAMS_DOWN('p.id', 77);
  assert.ok(/s\.user_out = tu\.id AND s\.type = 77 .* WHERE tu\.n < 5/.test(up) && /s\.user_in = td\.id AND s\.type = 77 .* WHERE td\.n < 5/.test(down), 'the tree is no longer walked five levels at most');
  assert.ok(page.includes("below.map(m => '<li>") && page.includes('data-wsgoto='), 'a team no longer lists the teams under it and their members');
});
test('what the page is sent holds what the page draws the tree by', async () => {
  // 22 December 2026: from 18 December the list went out without its ids, so on the site no team opened, moved, folded or took a
  // team under it, while a page tried against a stand-in did all of it. The function itself is run here, on a list as pms gives it.
  const fn = /async function projectsList\(me, find\) \{[\s\S]*?\n\}/.exec(main)[0];
  const list = await new Function('pms', 'payroll', 'return ' + fn)({ workspaces: async () => ({ ok: true, list: [{ handle: 'personal', personal: true }, { id: 5, handle: 'Ops', under: 0 }, { id: 6, handle: 'Canada', under: 5 }] }) }, { teamCounts: async () => new Map([[5, 3], [6, 0]]) })({ id: 1 }, null);
  assert.deepStrictEqual(list.list.map(w => [w.id, w.under, w.team]), [[undefined, undefined, undefined], [5, 0, 3], [6, 5, 0]]);
  const view = fs.readFileSync(path.join(__dirname, '7687070.js'), 'utf8');
  for (const has of ['project: { id: p.project.id,', 'below: (p.below || [])', 'subteams: p.subteams || []']) assert.ok(view.includes(has), 'an opened team is no longer sent ' + has);
});
Promise.all(waits).then(() => console.log('teams: ' + n + ' tests passed'));
