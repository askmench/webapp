/* A reference to an app leads to its entity, and a second link beside it loads the app (page/intents.js). */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'intents.js'), 'utf8'), from = src.indexOf('  const REF_AT = '), to = src.indexOf('  // An intent\'s title as it is shown', from);
assert.ok(from > 0 && to > from, 'the part of the page that draws a reference');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const drawAs = ME => new Function('LEDGER', 'ME', 'esc', 'Hx', 'icon', 'limitSay', src.slice(from, to) + '; return refsIn;')(
  { appsOnIntent: { domains: { to: '/domains?from={intent}', app: 'Domains' }, stats: { to: '/stats', app: 'Stats' }, loginas: { to: '/loginas', app: 'Login As', gated: true } } },
  ME, esc, (h, t) => t.replace(/[{}]/g, ''), () => '', m => (m === ';@' ? 'Locked' : ''));
const draw = drawAs(null), links = html => [...html.matchAll(/<a class="([^"]+)" href="([^"]+)"/g)].map(m => m[1] + ' ' + m[2]);

assert.deepStrictEqual(links(draw('Start with @Domains now', null, 'MySite')), ['at ref /@Domains', 'appref /domains?from=MySite'], 'the entity first, then the app with the intent');
assert.deepStrictEqual(links(draw('@Stats', null, 'Any')), ['at ref /@Stats', 'appref /stats'], 'an app with a page of its own');
assert.deepStrictEqual(links(draw('@Shervin and #Domains', null, 'Any')), ['at ref /@Shervin', 'tag ref /Domains'], 'what is no app has one link');
assert.deepStrictEqual(links(draw(';@Domains', null, 'Any')), ['at ref /@Domains'], 'a reference with a mark is a limit');
assert.deepStrictEqual(links(draw('@Domains')), ['at ref /@Domains'], 'words that are of no intent');
assert.deepStrictEqual(links(draw('@LoginAs', null, 'Any')), ['at ref /@LoginAs'], 'an app that needs a superpower, to a visitor');
assert.strictEqual(links(drawAs({ handle: 'Boss', ideation: true })('@LoginAs', null, 'Any')).length, 2, 'and to whoever holds it');
assert.ok(/<\/a>\. <a class="appref"/.test(draw('See @Domains.', null, 'Any')), 'after the full stop of the sentence');
console.log('a reference to an app: 8 checks passed');
