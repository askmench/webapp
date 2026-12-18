// Tests for Teams (apps/5734145.page.js, and its server side in apps/3900164.js). Run: node apps/5734145.test.js
// Shervin, 18 December 2026, 5:39 and 5:41 am: teams under teams, five levels deep, moved and renamed only by who runs them.
// (What is written on the ledger is checked against a database, not here.)
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const page = fs.readFileSync(path.join(__dirname, '5734145.page.js'), 'utf8'), server = fs.readFileSync(path.join(__dirname, '3900164.js'), 'utf8'), main = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
let n = 0; const test = (name, fn) => { fn(); n++; };

test('the table of connections left Teams', () => {
  assert.ok(!page.includes('wsconns') && !page.includes('data-wsshare') && !page.includes('data-wsunshare'));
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
console.log('teams: ' + n + ' tests passed');
