// https://mench.com/@7722704 Mench for Chrome
// The shared endings of the web's addresses, brought up to date for Mench for Chrome (extension/suffixes.js).
//
//   node tools/suffixes.js            reads the list where it is published (publicsuffix.org) and writes the file
//   node tools/suffixes.js <a file>   the same, from a copy of the list
//
// Under some endings every address has another owner: co.uk and bc.ca, and also myshopify.com, github.io and onrender.com.
// Browsers keep one list of them, the Public Suffix List, to tell one owner's site from another's. The extension offers a
// password by the same list. It grows every week: run this before a new version of the extension.
'use strict';
const fs = require('fs'), path = require('path'), { domainToASCII } = require('url');
const FROM = 'https://publicsuffix.org/list/public_suffix_list.dat', TO = path.join(__dirname, '..', 'extension', 'suffixes.js');

// The rules of the list, one name each: an ending (bc.ca), any name before an ending (*.ck), and a name that is one owner's
// all the same (!www.ck). An ending of a single name (com, ca) needs no line: every one of them is shared.
function rulesOf(text) {
  return String(text).split('\n').map(l => l.trim().split(/\s/)[0]).filter(l => l && !l.startsWith('//')).map(l => {
    const [, mark = '', name] = /^(!|\*\.)?(.*)$/.exec(l), ascii = domainToASCII(name); if (!ascii) throw new Error('not a name: ' + l);
    return mark + ascii; }).filter(l => l.replace(/^!/, '').includes('.'));
}
// The rules of one ending on one line: the ending, then the names that stand before it
function pack(rules) {
  const by = new Map(); for (const r of rules) { const at = r.indexOf('.'), end = r.slice(at + 1); by.set(end, [...(by.get(end) || []), r.slice(0, at)]); }
  return [...by].map(([end, names]) => end + ' ' + names.join(' ')).join('\n');
}
module.exports = { rulesOf, pack };

if (require.main === module) (async () => {
  const text = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : await (await fetch(FROM)).text(), rules = rulesOf(text);
  if (rules.length < 8000 || !['bc.ca', 'co.uk', 'github.io', '*.ck', '!www.ck'].every(r => rules.includes(r))) throw new Error('that is not the whole list: ' + rules.length + ' rules');
  fs.writeFileSync(TO, `// The Public Suffix List (${FROM}), as it was on ${new Date().toISOString().slice(0, 10)}, in as few words as say it:
// the ending first on each line, then the names that stand before it. Written by tools/suffixes.js; site.js reads it.
// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
// distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
export default \`${pack(rules)}\`;
`);
  console.log('extension/suffixes.js: ' + rules.length + ' shared endings, ' + Math.round(fs.statSync(TO).size / 1024) + ' KB');
})().catch(e => { console.error(e.message); process.exitCode = 1; });
