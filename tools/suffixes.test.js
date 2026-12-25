// The list of shared endings (tools/suffixes.js, extension/suffixes.js). Run: node tools/suffixes.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { rulesOf, pack } = require('./suffixes');

const text = '// a comment\n\ncom\nbc.ca\n*.ck\n!www.ck\ngithub.io  // what follows a space is a remark\n\u516c\u53f8.cn\n';
assert.deepStrictEqual(rulesOf(text), ['bc.ca', '*.ck', '!www.ck', 'github.io', 'xn--55qx5d.cn'], 'an ending of one name needs no line');
assert.strictEqual(pack(['bc.ca', '*.ck', '!www.ck', 'on.ca']), 'ca bc on\nck * !www');

// the file the extension carries: the whole list, nothing in it but names, and its licence kept
const file = fs.readFileSync(path.join(__dirname, '..', 'extension', 'suffixes.js'), 'utf8'), body = /`([^`]*)`;\n$/.exec(file)[1], lines = body.split('\n');
assert.ok(/Mozilla Public License, v\. 2\.0/.test(file) && /publicsuffix\.org/.test(file));
assert.ok(lines.length > 1000 && lines.every(l => /^[a-z0-9.-]+( (\*|!?[a-z0-9_-]+))+$/.test(l)), 'every line is an ending and the names before it');
for (const [end, name] of [['ca', 'bc'], ['uk', 'co'], ['io', 'github'], ['com', 'myshopify'], ['com', 'onrender'], ['ck', '!www']]) assert.ok(lines.find(l => l.startsWith(end + ' ')).split(' ').includes(name), name + '.' + end);
console.log('suffixes: 3 tests passed');
