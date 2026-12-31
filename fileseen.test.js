// https://mench.com/@3904955 Test Cases
// Who may see a photo. A photo is an entity of its own, read by whoever may open an intent that shows it.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
let passed = 0;
const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n', e); process.exitCode = 1; } };
const server = ['server.js', 'apps/5736774.js', 'apps/7256.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('');      // the server, an entity's page, and Search
const cut = (from, to) => { const i = server.indexOf(from); assert.ok(i >= 0, 'not found in the server: ' + from); return server.slice(i, server.indexOf(to, i)); };
// the rule as the server makes it, with stand-ins for what it is made of
const seen = new Function('LIMITS', 'OPEN', 'GRANTED', 'IS_FILE', 'webPages', cut('const FILE_SEEN = ', 'const fileShut') + '; return FILE_SEEN;')([1, 2], 'open(p, $L)', (a, w) => 'granted(' + a + ', ' + w + ')', () => 'file(u.id)', { SEEN: (a, w, shown) => 'page(' + a + ', ' + w + ') OR ' + shown });
test('a visitor sees a photo an open intent shows, and no other', () => {
  const sql = seen('x', 0);
  assert.ok(sql.includes('NOT file(x.id)'), 'an entity that is no file is not held to the rule');
  assert.ok(sql.includes("open(p, '{1,2}'::bigint[])"), 'an open intent shows it');
  assert.ok(!sql.includes('granted(') && !/p\.entity_creator/.test(sql), 'nothing is granted to somebody who is not signed in');
  assert.ok(sql.includes('fs.entity_in = x.id'), 'read for the entity it is asked about');
  assert.ok(sql.includes(') AND page(x, 0) OR EXISTS (') && sql.startsWith('((') && sql.endsWith('))'), 'a page an AI model looked up is asked the same, and the whole can be denied');
});
test('a member sees their own, and those of the intents they may open', () => {
  const sql = seen('u', 42);
  assert.ok(sql.includes('u.entity_creator = 42') && sql.includes('p.entity_creator = 42') && sql.includes('granted(p, 42)'));
  assert.ok(!/drop|;/.test(seen('u', '1; drop table x')), 'the reader is a number and nothing else');
});
test('every list of entities asks it: an entity\'s page and its lists, a search, a suggestion, names, a glance', () => {
  const entity = cut("const [u] = await mench.entities(q, { named: handle }, 'id, handle, name, cover, bio, entity_creator AS creator')", '// Every entry is open to everyone');
  assert.ok(/await fileShut\(u\.id, me\)\) return null;/.test(entity), 'its page');
  for (const [list, alias] of [['LEGEND.entities', 'x'], ['LEGEND.followers', 'o'], ['K.follows', 'o']]) { const at = entity.indexOf('[' + list + ']:'); assert.ok(entity.slice(at, entity.indexOf('\n', at)).includes("${FILES('" + alias + "')}"), list + ' lists photos its reader may not see'); }
  assert.ok(/\+ \(opensAny\(me\) \? '' : ` AND \$\{FILE_SEEN\(alias, me \? me\.id : 0\)\}`\);/.test(cut('const quietEntities = ', 'const MENU_ENTRIES')), 'a search and a suggestion');
  assert.strictEqual((server.match(/quietEntities\('u', raw, me\)/g) || []).length, 2, 'a search says who asks');
  assert.ok(/quietEntities\('u', typed, me && \{ id: me\.id \}\)/.test(cut('const suggested = async', 'const listBar = ')) && (server.match(/pub\.suggest\(/g) || []).length === 1, 'a suggestion says who asks, and there is one way to make it');
  const names = cut("const FILES = any ? '' : ' AND ' + FILE_SEEN('u', mine);", 'out.entities = {');
  assert.strictEqual((names.match(/\$\{FILES\}/g) || []).length, 2, 'the names already taken: counted and listed');
  assert.ok(/if \(!u \|\| \(.*await fileShut\(u\.id, me\)\)\) return null;/.test(server), 'a glance');
});
console.log(passed + ' who may see a photo tests passed');
