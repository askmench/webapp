// https://mench.com/@6287 Apps
/* A reference to an app leads to its entity, and a second link beside it loads the app (page/intents.js). */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'intents.js'), 'utf8'), from = src.indexOf('  const REF_AT = '), to = src.indexOf('  // An intent\'s title as it is shown', from);
assert.ok(from > 0 && to > from, 'the part of the page that draws a reference');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cut = (t, most) => ({ text: t.length <= most ? t : t.slice(0, most).replace(/\s+\S*$/, '') + '…' });      // (shortOf, which stands under this part of the page)
const drawAs = ME => new Function('LEGEND', 'ME', 'opensTo', 'esc', 'Hx', 'icon', 'limitSay', 'shortOf', 'plainly', src.slice(from, to) + '; return refsIn;')(
  { appsOnIntent: { domains: { to: '/domains/{intent}', app: 'Domains' }, stats: { to: '/stats', app: 'Stats' }, loginas: { to: '/loginas', app: 'Login As', gated: 'loginas' } } },
  ME, app => !app.gated || !!(ME && (ME.opens || []).includes(app.gated)), esc, (h, t) => t.replace(/[{}]/g, ''), () => '', m => (m === ';@' ? 'Locked' : ''), cut, String);
const draw = drawAs(null), links = html => [...html.matchAll(/<a class="([^"]+)" href="([^"]+)"/g)].map(m => m[1] + ' ' + m[2]);

assert.deepStrictEqual(links(draw('Start with @Domains now', null, 'MySite')), ['at ref /@Domains', 'appref /domains/MySite'], 'the entity first, then the app with the intent');
assert.deepStrictEqual(links(draw('@Stats', null, 'Any')), ['at ref /@Stats', 'appref /stats'], 'an app with a page of its own');
assert.deepStrictEqual(links(draw('@Shervin and #Domains', null, 'Any')), ['at ref /@Shervin', 'tag ref /Domains'], 'what is no app has one link');
assert.deepStrictEqual(links(draw(';@Domains', null, 'Any')), ['at ref /@Domains'], 'a reference with a mark is a limit');
assert.deepStrictEqual(links(draw('@Domains')), ['at ref /@Domains'], 'words that are of no intent');
assert.deepStrictEqual(links(draw('@LoginAs', null, 'Any')), ['at ref /@LoginAs'], 'an app that needs a superpower, to a visitor');
assert.strictEqual(links(drawAs({ handle: 'Boss', opens: ['loginas'] })('@LoginAs', null, 'Any')).length, 2, 'and to whoever may open it');
assert.ok(/<\/a>\. <a class="appref"/.test(draw('See @Domains.', null, 'Any')), 'after the full stop of the sentence');
// a page of the web an intent names: its entity first, then the page itself, by its site
const refsOf = new Function('esc', 'Hx', 'icon', 'limitSay', 'LEGEND', 'ME', src.slice(from, to) + '; return refsOf;')(esc, () => '', () => '', () => '', {}, null), page = refsOf(['@RatesHeld https://www.bank.example/a?b=1&c=2', '@Shervin']);
assert.deepStrictEqual(links(draw('It held @RatesHeld.', page, 'Any')), ['at ref /@RatesHeld', 'appref https://www.bank.example/a?b=1&amp;c=2']);
assert.ok(/target="_blank">bank\.example<\/a>/.test(draw('@ratesheld', page)), 'whatever case it is written in, in a new tab, named by its site');
assert.deepStrictEqual(links(draw('@Shervin @Nobody', page, 'Any')), ['at ref /@Shervin'], 'any other has no address, and a name nobody has is no link');
// an intent that wears a code in place of a hashtag: called by what it says first, where its reader may read it
const coded = refsOf(['#S8565687932ba79 Cleaners are paid by the home, <not> by the hour, however long the stay before it was', '#S9e46fe34bb24ae']);
assert.match(draw('As you said, +#S8565687932ba79.', coded), /^As you said, <a class="tag ref" href="\/S8565687932ba79" title="#S8565687932ba79">Cleaners are paid by the home, &lt;not&gt; by the hour, however…<\/a>\.$/);
assert.match(draw('And #S9e46fe34bb24ae', coded), />#S9e46fe34bb24ae<\/a>$/, 'one its reader may not read keeps its code');
console.log('a reference to an app, a page of the web or an intent with a code: 13 checks passed');
