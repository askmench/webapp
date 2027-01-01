// What this server is asked most (6172865.asked.js). Run: node apps/6172865.asked.test.js
// What Mench is, in full: https://mench.com/about
'use strict';
const assert = require('assert'), asked = require('./6172865.asked'), { kindOf, whoOf } = asked;
let passed = 0; const test = (name, fn) => { try { fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + (e && e.stack || e)); process.exitCode = 1; } };
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36';

test('the kind of an address holds the words of this server, and no name, number, file or question', () => {
  const says = { '/': '/', '/?q=a+word': '/', '/app.js?v=12': '/app.js', '/app.43017.js?v=1': '/….js', '/icons/7.3.1/pro-fa-regular-400-0.woff2': '/icons/….woff2', '/api/pulse': '/api/pulse', '/api/me?x=1': '/api/me', '/api/entities/many': '/api/entities/…', '/api/stop/aBc123-secret': '/api/stop/…',
    '/tasks': '/tasks', '/tasks/WorkThroughWhatIsLeft?q=x': '/tasks/…', '/@Shervin': '/@…', '/@Shervin.md': '/@….md', '/RunMenchFromItsOwnIntents': '/…', '/m/s0123456789abcdef0123456789abcdef.JPG': '/m/….jpg', '': '/' };
  for (const [url, kind] of Object.entries(says)) assert.strictEqual(kindOf(url), kind, url);
});
test('what asks goes by the names it gives itself, without their versions', () => {
  assert.deepStrictEqual(['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', MAC.replace('Chrome', 'Claude/20.1 Chrome'), MAC, 'curl/8.7.1', '', 'meta-externalagent/1.1 (+https://x)'].map(whoOf), ['Mozilla Googlebot', 'Mozilla AppleWebKit Claude Chrome Safari', 'Mozilla AppleWebKit Chrome Safari', 'curl', 'who does not say', 'meta-externalagent']);
});
test('the log says who asked more than once a second, with what they asked most, and begins again', () => {
  const a = asked(), one = (host, agent, url, n) => { for (let i = 0; i < n; i++) a.count({ url, headers: { host, 'user-agent': agent } }); };
  one('a.org', MAC, '/icons/7/x.woff2', 900); one('a.org', MAC, '/tasks/One', 40); one('a.org', MAC, '/api/me', 41); one('b.org', MAC, '/api/pulse', 599); assert.strictEqual(a.says(), '981 for a.org by Mozilla AppleWebKit Chrome Safari (/icons/….woff2 900, /api/me 41, /tasks/… 40)'); assert.strictEqual(a.says(), '');
});
test('however many kinds there are, no more than some are kept', () => {
  const a = asked(); for (let i = 0; i < 5000; i++) a.count({ url: '/x' + String.fromCharCode(97 + i % 26, 97 + (i / 26 | 0) % 26, 97 + (i / 676 | 0) % 26), headers: { host: 'a.org' } }); const s = a.says(); assert.ok(s.startsWith('5000 for a.org by who does not say (/x') && s.split(',').length === 6, s);
});
console.log('what is asked most: ' + passed + ' tests passed');
