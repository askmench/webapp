// Who may see a photo (found 22 December 2026: every photo sent in a private task or a limited note was listed under @Image and
// found by a search, signed in or not). A photo is a source of its own, read by whoever may open a note that shows it.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const server = ['server.js', 'apps/5736774.js', 'apps/7256.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('');      // the server, a source's page, and Search
const cut = (from, to) => { const i = server.indexOf(from); assert.ok(i >= 0, 'not found in the server: ' + from); return server.slice(i, server.indexOf(to, i)); };
// the rule as the server makes it, with stand-ins for what it is made of
const seen = new Function('LIMITS', 'OPEN', 'GRANTED', 'IS_FILE', cut('const FILE_SEEN = ', 'const fileShut') + '; return FILE_SEEN;')([1, 2], 'open(p, $L)', (a, w) => 'granted(' + a + ', ' + w + ')', 'file(u.id)');
test('a visitor sees a photo an open note shows, and no other', () => {
  const sql = seen('x', 0);
  assert.ok(sql.includes('NOT file(x.id)'), 'a source that is no file is not held to the rule');
  assert.ok(sql.includes("open(p, '{1,2}'::bigint[])"), 'an open note shows it');
  assert.ok(!sql.includes('granted(') && !/p\.creator/.test(sql), 'nothing is granted to somebody who is not signed in');
  assert.ok(sql.includes('fs.user_in = x.id'), 'read for the source it is asked about');
});
test('a member sees their own, and those of the notes they may open', () => {
  const sql = seen('u', 42);
  assert.ok(sql.includes('u.creator = 42') && sql.includes('p.creator = 42') && sql.includes('granted(p, 42)'));
  assert.ok(!/drop|;/.test(seen('u', '1; drop table x')), 'the reader is a number and nothing else');
});
test('every list of sources asks it: a source\'s page and its lists, a search, a suggestion, names, a glance', () => {
  const user = cut('const [u] = await q(`SELECT id, handle, name, cover, bio, creator FROM mench.users WHERE lower(handle) = lower($1)`', '// Every entry is open to everyone');
  assert.ok(/await fileShut\(u\.id, me\)\) return null;/.test(user), 'its page');
  for (const [list, alias] of [['LEDGER.users', 'x'], ['LEDGER.followers', 'o'], ['K.follows', 'o']]) { const at = user.indexOf('[' + list + ']:'); assert.ok(user.slice(at, user.indexOf('\n', at)).includes("${FILES('" + alias + "')}"), list + ' lists photos its reader may not see'); }
  assert.ok(/\+ \(admin \? '' : ` AND \$\{FILE_SEEN\(alias, mine\)\}`\);/.test(cut('const quietUsers = ', 'const MENU_ENTRIES')), 'a search and a suggestion');
  assert.strictEqual((server.match(/quietUsers\('u', raw, admin, mine\)/g) || []).length, 2, 'a search says who asks');
  assert.ok(/quietUsers\('u', arg\('q'\), false, me \? me\.id : 0\)/.test(server), 'a suggestion says who asks');
  const names = cut("const FILES = admin ? '' : ' AND ' + FILE_SEEN('u', mine);", 'out.users = {');
  assert.strictEqual((names.match(/\$\{FILES\}/g) || []).length, 2, 'the names already taken: counted and listed');
  assert.ok(/if \(!u \|\| \(.*await fileShut\(u\.id, me\)\)\) return null;/.test(server), 'a glance');
});
console.log(passed + ' who may see a photo tests passed');
