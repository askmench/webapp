// https://mench.com/@3904955 Mench Tests
// server.js, callerOf: the address a visitor is counted by is the one Cloudflare says, never one the visitor typed; and every
// place that counts by address asks callerOf. What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert');
const text = require('fs').readFileSync(require('path').join(__dirname, 'server.js'), 'utf8');
const line = /^const callerOf = (req => .*);$/m.exec(text);
assert.ok(line, 'callerOf is one line');
const callerOf = new Function('return ' + line[1])(), of = (headers, remoteAddress = '10.0.0.1') => callerOf({ headers, socket: { remoteAddress } });
assert.strictEqual(of({ 'cf-connecting-ip': '203.0.113.9', 'x-forwarded-for': '1.2.3.4, 203.0.113.9, 172.68.0.1' }), '203.0.113.9');
assert.strictEqual(of({ 'x-forwarded-for': '203.0.113.9, 10.0.0.2' }), '203.0.113.9', 'with no Cloudflare in front, as before');
assert.strictEqual(of({}), '10.0.0.1');
assert.strictEqual(text.split("req.headers['x-forwarded-for']").length, 2, 'read in one place only');
console.log('caller: 4 tests passed');
