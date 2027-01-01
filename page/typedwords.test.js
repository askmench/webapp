// https://mench.com/@3904955 Mench Tests
// Tests for how typed words reach the server (page/start.js: question, typedTo, typedAt): never in an address, which the host's
// log keeps. Run: node page/typedwords.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = require('../pageparts').code(), server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const cut = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); assert(i > 0 && j > i, from); return src.slice(i, j); };
let n = 0; const same = (a, b, why) => { assert.deepStrictEqual(a, b, why); n++; }, ok = (a, why) => { assert.ok(a, why); n++; };

const code = cut('  const question = path => {', '  // '), at = { hash: '' };
const { question, typedAt, typedTo } = new Function('location', cut('  const plainly = v => ', '  const appOn = ') + code + '; return { question, typedAt, typedTo };')(at);
// a question that carries typed words sends all that follows its ? in a header, as it was
same(question('/api/search?full=1&q=%2B1%20604%20555%200100'), ['/api/search', { 'x-asked': 'full=1&q=%2B1%20604%20555%200100' }]);
same(question('/api/spaces?find=genie'), ['/api/spaces', { 'x-asked': 'find=genie' }]);
same(question('/api/handle?name=Ann%20Lee'), ['/api/handle', { 'x-asked': 'name=Ann%20Lee' }]);
// one that carries none goes as ever
for (const p of ['/api/feed?before=2', '/api/search?q=', '/api/me', '/api/entity/Shervin?tab=intents&type=3', '/api/x?seq=4']) same(question(p), [p, {}], p);
// the words of Search and of History stand after a #, whatever they hold
for (const words of ['shervin test', 'a#b&c=d?e', 'é ملا', '50%']) { at.hash = typedTo(words); ok(/^#q=[^\s]+$/.test(at.hash), words); same(typedAt(), words); }
at.hash = ''; same([typedAt(), typedTo('')], ['', '']);
at.hash = typedTo('@Ann, #plan'); same([at.hash, typedAt()], ['#q=@Ann,%20%23plan', '@Ann, #plan'], 'a @ stands in an address as it is');
at.hash = '#q=%'; same(typedAt(), '', 'a broken address is no words');
// no page writes the words of a search into its own address, and none asks by itself past the two functions that move them
ok(!/urlOf\('explore'\) \+ '\?q=|['"]\/search\?q=/.test(src), 'an address of Search carries its words after a ?');
ok(!/fetch\([^)]*[?&](q|find|name|look)=/.test(src), 'a question with typed words goes past question()');
same((src.match(/question\(path\)/g) || []).length, 2, 'get and ask both send typed words in a header');
// the server puts them back before it reads the address, keeps no such answer, and logs no address with what follows its ?
const start = server.indexOf("String(req.headers['x-asked'] || '')"), read = server.indexOf("new URL(req.url || '/', 'http://x')", start);
ok(start > 0 && read > start && read - start < 400, 'the words are put back before the address is read');
ok(!/console\.(log|error)\([^\n]*req\.url[^\n]*\)/.test(server.replace(/String\(req\.url\)\.split\('\?'\)\[0\]/g, '')), 'an address is logged with what follows its ?');
console.log('typedwords: ' + n + ' checks passed');
