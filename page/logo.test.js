// https://mench.com/@3898679 Interface
// Tests for how a site's own logo is drawn (siteLogo in page/renderers.js) and dressed (web/styles.css): an emoji by itself, anything else on its ground, and never a line around it; and for what is read over a picture.
// The functions are cut out of the page's code. Run: node page/logo.test.js. What Mench is: https://mench.com/about
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = require('../pageparts').code(), i = src.indexOf('  const isEmoji = c =>'), j = src.indexOf('  const MEDIA = ', i);
assert(i > 0 && j > i, 'they stand one after another');
const draw = (logo, name = 'Talk To Genie', size = 'b') => new Function('SITE', 'esc', 'icon', 'isVideo', 'isOrg', 'ICON_CLASS', 'kit', 'iconBy', src.slice(i, j) + '; return siteLogo(' + JSON.stringify(size) + ');')({ logo, name }, String, k => '<i>' + k + '</i>', () => false, () => false, /^fa[rs] fa-/, true, c => '<i class="' + c + '"></i>');
assert.strictEqual(draw('\u{1F9DE}\u200D\u2642\uFE0F'), '<span class="av b logo emoji">\u{1F9DE}\u200D\u2642\uFE0F</span>', 'an emoji says that it is one');
assert.strictEqual(draw('far fa-house-heart'), '<span class="av b logo"><i class="far fa-house-heart"></i></span>', 'an icon does not');
assert.strictEqual(draw('', 'Mench', 'l'), '<span class="av l logo">M</span>', 'nor does a letter');
assert(/^<span class="av b logo"><img src="https:\/\/x\.example\/a\.png"/.test(draw('https://x.example/a.png')), 'nor a picture');
const css = fs.readFileSync(path.join(__dirname, '..', 'web', 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), rule = what => (css.split('\n').find(l => l.startsWith(what)) || '').slice(what.length);
assert(/box-shadow: none/.test(rule('.av.logo, .hero .av.logo {')) && /border: 0/.test(rule('.av.logo, .hero .av.logo {')), 'no line around it');
assert(/background: none/.test(rule('.av.logo.emoji, .hero .av.logo.emoji {')), 'and no ground behind an emoji');
assert(!/body\.lit \.(rail|nav|hero|trail)[^{]*\{[^}]*text-shadow: (?!none)/.test(css), 'over a picture the shade is one halo for all that holds the words (--halo), never the shadow of each word');
assert(/background: none/.test(rule('body.lit .sheet figure.media figcaption {')), 'what a picture is called stands on the pane there, whose words are white, and not on the ground of the page');
console.log('logo: 8 checks passed');
