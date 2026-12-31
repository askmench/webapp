// #!/usr/bin/env node
// https://mench.com/@3900164 Connectors
// Says whether a file describes a connector that can work (apps/3900164.said.js), and how it is understood: for whoever writes one where mench.com is not at hand, such as Claude Code (apps/3900164.builds.js).
//
//   node tools/connector.js connector.md
//
// It asks nobody anything: no address in the file is called. The names and the words it knows are those of the lists the tests read, so mench.com may know one more; what a key is typed in is checked there. A whole
// example is docs/connector.md. What Mench is, in full: https://mench.com/about
'use strict';
const fs = require('fs'), path = require('path');
const M = require('../apps/3900164.pmsmodel'), Said = require('../apps/3900164.said'), Builds = require('../apps/3900164.builds'), skills = require('../skills'), { KEY } = require('../theirwords');
const low = s => String(s).toLowerCase();

/** What a text says, and what in it cannot work: { d, wrong } @param {string} text */
function look(text) {
  M.take(require('../apps/3900164.pmsmodel.test.json')); const words = require('../theirwords.test.json')[KEY]; skills.put(KEY, words.words, words.refs, true);
  const app = low((/^[ \t]*@ConnectorSpeaksTo[ \t]+@([A-Za-z0-9_]+)/im.exec(text) || [])[1] || ''), asked = new Set([...text.matchAll(/(?:\{\{\s*|^[ \t]*@ConnectorQuestion[ \t]+)@([A-Za-z0-9_]+)/gim)].map(m => low(m[1])));
  const mine = n => Object.hasOwn(Said.PARTS, low(n)) || !!M.keyBorn(n) || !!Said.kindOf(low(n)) || low(n) === app || asked.has(low(n)), d = Said.read(text, n => (mine(n) ? { id: 1, born: low(n) } : null));
  return { d, wrong: [...new Set([...d.wrong, ...Builds.strays(text, mine).map(s => s + ': this is no part of a connector')])] };
}
/** How it is understood, a line for each thing. @param {any} d @param {string} text */
function told(d, text) {
  const names = l => l.map(n => n.join('.') + (n.by ? '/' + n.by : '')).join(' or '), born = k => (M.fieldOf.get(k) || M.choiceOf.get(k) || { handle: k }).handle;
  const said = f => '  ' + born(f.key) + ': ' + names(f.names) + (f.not ? ', where ' + f.not.join(' and ') + ' says nothing' : '') + (f.means ? ', where ' + Object.entries(f.means).map(m => m[0] + ' is "' + m[1] + '"').join(', ') : '');
  const sent = x => (x.body ? ', sent with ' + x.body : ''), next = l => (l.next ? 'in ' + names(l.next) : Said.COUNTS.test(l.path + (l.body || '')) ? 'counted in the question' : 'there is none');
  return ['For: ' + (/@ConnectorSpeaksTo[ \t]+(@\S+)/i.exec(text) || ['', '?'])[1], 'Asked at: ' + d.address, ...(d.pages.length ? ['Said by its maker at: ' + d.pages.join(' ')] : []), ...(d.signin ? ['Whoever connects signs in at: ' + d.signin] : []),
    'Key: ' + ([d.token ? 'a token from ' + d.token + (d.json ? ', asked for with JSON' : '') : '', ...d.keys].filter(Boolean).join('; ') || 'none') + Object.entries(d.begins).map(([b, says]) => ', where ' + b + ' begins with ' + says.join(' or ')).join(''), ...(d.headers.length ? ['Every request says: ' + d.headers.map(h => h.join(': ')).join('; ')] : []),
    'Whoever connects is asked for: ' + (d.needs.map(b => b + (d.questions[b] ? ' (' + d.questions[b].name + (d.questions[b].about ? ': ' + d.questions[b].about : '') + ')' : '')).join(', ') || 'nothing'), ...(d.tries ? ['A key is tried at: ' + d.tries.path + sent(d.tries), ...d.tries.fields.map(said)] : []),
    ...d.lists.flatMap(l => ['List of ' + l.kind + ': ' + l.path + sent(l), ...(l.each || []).map(e => '  asked one at a time, for each of: ' + (e.kind ? 'the ' + e.kind + ' above' : e.path + ', its rows in ' + (e.rows ? names(e.rows) : 'the answer itself') + ', by ' + names(e.id))),
      '  its rows are in: ' + (l.rows ? names(l.rows) : 'the answer itself'), '  one is told from another by: ' + (l.of ? names(l.of) : l.finds ? 'our ' + l.finds.fields.map(born).join(', ') + ' = ' + names(l.finds.names) : l.id ? names(l.id) : '?'),
      '  the next page: ' + next(l), ...l.fields.map(said), ...l.ties.map(t => '  the ' + t.kind + ' it belongs to: ' + names(t.names))]),
    ...d.lookups.map(x => 'Looked up: ' + x.path + sent(x) + ' ' + x.does)];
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
