/* A reference to an app leads to its entity, and a second link beside it loads the app (page/intents.js). */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'intents.js'), 'utf8'), from = src.indexOf('  const REF_AT = '), to = src.indexOf('  // An intent\'s title as it is shown', from);
assert.ok(from > 0 && to > from, 'the part of the page that draws a reference');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const drawAs = ME => new Function('LEDGER', 'ME', 'opensTo', 'esc', 'Hx', 'icon', 'limitSay', src.slice(from, to) + '; return refsIn;')(
  { appsOnIntent: { domains: { to: '/domains?from={intent}', app: 'Domains' }, stats: { to: '/stats', app: 'Stats' }, loginas: { to: '/loginas', app: 'Login As', gated: 'loginas' } } },
  ME, app => !app.gated || !!(ME && (ME.opens || []).includes(app.gated)), esc, (h, t) => t.replace(/[{}]/g, ''), () => '', m => (m === ';@' ? 'Locked' : ''));
const draw = drawAs(null), links = html => [...html.matchAll(/<a class="([^"]+)" href="([^"]+)"/g)].map(m => m[1] + ' ' + m[2]);

assert.deepStrictEqual(links(draw('Start with @Domains now', null, 'MySite')), ['at ref /@Domains', 'appref /domains?from=MySite'], 'the entity first, then the app with the intent');
assert.deepStrictEqual(links(draw('@Stats', null, 'Any')), ['at ref /@Stats', 'appref /stats'], 'an app with a page of its own');
assert.deepStrictEqual(links(draw('@Shervin and #Domains', null, 'Any')), ['at ref /@Shervin', 'tag ref /Domains'], 'what is no app has one link');
assert.deepStrictEqual(links(draw(';@Domains', null, 'Any')), ['at ref /@Domains'], 'a reference with a mark is a limit');
assert.deepStrictEqual(links(draw('@Domains')), ['at ref /@Domains'], 'words that are of no intent');
assert.deepStrictEqual(links(draw('@LoginAs', null, 'Any')), ['at ref /@LoginAs'], 'an app that needs a superpower, to a visitor');
assert.strictEqual(links(drawAs({ handle: 'Boss', opens: ['loginas'] })('@LoginAs', null, 'Any')).length, 2, 'and to whoever may open it');
assert.ok(/<\/a>\. <a class="appref"/.test(draw('See @Domains.', null, 'Any')), 'after the full stop of the sentence');
// a page of the web an intent names: its entity first, then the page itself, by its site
const refsOf = new Function('esc', 'Hx', 'icon', 'limitSay', 'LEDGER', 'ME', src.slice(from, to) + '; return refsOf;')(esc, () => '', () => '', () => '', {}, null), page = refsOf(['@RatesHeld https://www.bank.example/a?b=1&c=2', '@Shervin']);
assert.deepStrictEqual(links(draw('It held @RatesHeld.', page, 'Any')), ['at ref /@RatesHeld', 'appref https://www.bank.example/a?b=1&amp;c=2']);
assert.ok(/target="_blank">bank\.example<\/a>/.test(draw('@ratesheld', page)), 'whatever case it is written in, in a new tab, named by its site');
assert.deepStrictEqual(links(draw('@Shervin @Nobody', page, 'Any')), ['at ref /@Shervin'], 'any other has no address, and a name nobody has is no link');
console.log('a reference to an app or a page of the web: 11 checks passed');
