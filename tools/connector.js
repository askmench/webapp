// #!/usr/bin/env node
// Says whether a file describes a connector that can work (apps/3900164.said.js), and how it is understood: for whoever writes one where mench.com is not at hand, such as Claude Code (apps/3900164.builds.js).
//
//   node tools/connector.js connector.md
//
// It asks nobody anything: no address in the file is called. The names it knows are those of the lists the tests read, so mench.com may know one more; what a key is typed in is checked there. A whole
// example is docs/connector.md. What Mench is, in full: https://mench.com/about
'use strict';
const fs = require('fs'), path = require('path');
const M = require('../apps/3900164.pmsmodel'), Said = require('../apps/3900164.said'), Builds = require('../apps/3900164.builds');
const low = s => String(s).toLowerCase();

/** What a text says, and what in it cannot work: { d, wrong } @param {string} text */
function look(text) {
  M.take(require('../apps/3900164.pmsmodel.test.json'));
  const app = low((/^[ \t]*@ConnectorSpeaksTo[ \t]+@([A-Za-z0-9_]+)/im.exec(text) || [])[1] || ''), asked = new Set([...text.matchAll(/\{\{\s*@([A-Za-z0-9_]+)/g)].map(m => low(m[1])));
  const mine = n => Object.hasOwn(Said.PARTS, low(n)) || !!M.keyBorn(n) || !!Said.kindOf(low(n)) || low(n) === app || asked.has(low(n)), d = Said.read(text, n => (mine(n) ? { id: 1, born: low(n) } : null));
  return { d, wrong: [...new Set([...d.wrong, ...Builds.strays(text, mine).map(s => s + ': this is no part of a connector')])] };
}
/** How it is understood, a line for each thing. @param {any} d @param {string} text */
function told(d, text) {
  const names = l => l.map(n => n.join('.')).join(' or '), born = k => (M.fieldOf.get(k) || M.choiceOf.get(k) || { handle: k }).handle;
  return ['For: ' + (/@ConnectorSpeaksTo[ \t]+(@\S+)/i.exec(text) || ['', '?'])[1], 'Asked at: ' + d.address, 'Key: ' + (d.token ? 'a token from ' + d.token : d.key || 'none'), 'Whoever connects is asked for: ' + (d.needs.join(', ') || 'nothing'),
    ...(d.tries ? ['A key is tried at: ' + d.tries.path] : []),
    ...d.lists.flatMap(l => ['List of ' + l.kind + ': ' + l.path, '  its rows are in: ' + (l.rows ? names(l.rows) : 'the answer itself'), '  one is told from another by: ' + (l.of ? names(l.of) : l.finds ? 'our ' + l.finds.fields.map(born).join(', ') + ' = ' + names(l.finds.names) : l.id ? names(l.id) : '?'),
      '  the next page: ' + (l.next ? 'in ' + names(l.next) : /\{\{(from|page)\}\}/.test(l.path) ? 'counted in the path' : 'there is none'), ...l.fields.map(f => '  ' + born(f.key) + ': ' + names(f.names) + (f.not ? ', where ' + f.not.join(' and ') + ' says nothing' : '')), ...l.ties.map(t => '  the ' + t.kind + ' it belongs to: ' + names(t.names))]),
    ...d.lookups.map(x => 'Looked up: ' + x.path + ' ' + x.does)];
}
module.exports = { look, told };
if (require.main === module) {
  const file = process.argv[2]; if (!file || !fs.existsSync(file)) { console.error('Which file? node tools/connector.js connector.md'); process.exit(2); }
  const text = fs.readFileSync(path.resolve(file), 'utf8').replace(/\r\n?/g, '\n').trim(), { d, wrong } = look(text);
  if (!d.app && !d.lists.length && !d.address) { console.log('This describes no connector. It is taken as the reason why there can be none:\n\n' + text); process.exit(text ? 0 : 1); }
  if (text.length > Builds.LONGEST) wrong.push('it is ' + text.length + ' letters long, and ' + Builds.LONGEST + ' are read');
  console.log(told(d, text).join('\n') + '\n'); if (wrong.length) { console.log('It cannot work yet:\n' + wrong.map(w => '- ' + w).join('\n')); process.exit(1); }
  console.log('It can work.');
}
