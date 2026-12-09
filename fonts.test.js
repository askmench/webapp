// Tests for fonts.js: what the ledger's values are read as, the stylesheet as it is sent, and whose choice a page wears. Run: node fonts.test.js
// (The page itself, in a browser against a ledger, is checked apart.)
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path');
const fontsOf = require('./fonts');
const { families, googleHref, cssFamily, scaleOf, scaled, resolve, rules, head, FIELD, GOOGLE, CSS_FAMILY, SIZES } = fontsOf;

let passed = 0;
const test = async (name, fn) => { try { await fn(); passed++; } catch (e) { console.error('FAILED: ' + name + '\n  ' + e.message); process.exitCode = 1; } };

// A ledger: three header fonts, two body fonts (one whose family is no list of names), three sizes, and who sits under what
const OPTIONS = [
  { field: FIELD.head, id: 11, handle: 'DMSerifDisplayHeader', name: 'DM Serif Display Header', google: 'DM+Serif+Display', css: "'DM Serif Display', serif", scale: null, chosen: 2 },
  { field: FIELD.head, id: 12, handle: 'MontserratHeader', name: 'Montserrat Header', google: 'Montserrat:400,700', css: 'font-family: Montserrat, sans-serif !important;', scale: null, chosen: 0 },
  { field: FIELD.head, id: 13, handle: 'SystemHeader', name: 'System Header', google: null, css: 'Georgia, serif', scale: null, chosen: 0 },
  { field: FIELD.body, id: 21, handle: 'InterBody', name: 'Inter Body', google: 'Inter:wght@400;700', css: null, scale: null, chosen: 1 },
  { field: FIELD.body, id: 22, handle: 'BrokenBody', name: 'Broken Body', google: null, css: 'x; } body { display: none', scale: null, chosen: 0 },
  { field: FIELD.size, id: 31, handle: 'LargeFont', name: 'Large Font', google: null, css: null, scale: '1.15', chosen: 3 },
  { field: FIELD.size, id: 32, handle: 'MediumFont', name: 'Medium Font', google: null, css: null, scale: '1', chosen: 0 },
  { field: FIELD.size, id: 33, handle: 'HugeFont', name: 'Huge Font', google: null, css: null, scale: '4', chosen: 0 }];
const UNDER = { 500: [12, 11, 31], 600: [21], 700: [22, 33], 800: [] };      // a member under two header fonts, a site, a user under what cannot be drawn, nobody
const ledger = (pulse = { v: 'a' }) => { const asked = { catalog: 0, under: 0 };
  const q = async (sql, params) => {
    if (/AS chosen/.test(sql)) { asked.catalog++; assert.deepStrictEqual(params.slice(0, 4), [Object.values(FIELD), [4230, 41011], GOOGLE, CSS_FAMILY]); return OPTIONS; }
    if (/l\.user_out = \$1 AND l\.user_in = ANY/.test(sql)) { asked.under++; return (UNDER[params[0]] || []).filter(id => params[1].includes(id)).map(id => ({ id })); }
    return [];                                                // the id of the list of sizes: found or not, the stand-in hands the sizes over
  };
  return { fonts: fontsOf({ q, pulse: async () => pulse.v, log: line => asked.said = (asked.said || []).concat(line) }), asked, pulse }; };

(async () => {
  await test('what Google Fonts is asked for: a family alone, with its styles, several, or a whole address', async () => {
    assert.strictEqual(googleHref('DM+Serif+Display'), 'https://fonts.googleapis.com/css?family=DM+Serif+Display:400,500,700&display=swap');
    assert.strictEqual(googleHref('Montserrat:400,700'), 'https://fonts.googleapis.com/css?family=Montserrat:400,700,500&display=swap');
    assert.strictEqual(googleHref(' Open Sans '), 'https://fonts.googleapis.com/css?family=Open+Sans:400,500,700&display=swap');
    assert.strictEqual(googleHref('Roboto:300,400italic|Bitter'), 'https://fonts.googleapis.com/css?family=Roboto:300,400italic,400,500,700|Bitter:400,500,700&display=swap');
    assert.strictEqual(googleHref('Inter:wght@400;500;700'), 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap');
    assert.strictEqual(googleHref('https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,400;1,700&family=Gugi&display=swap'), 'https://fonts.googleapis.com/css2?family=Source+Sans+3:ital,wght@0,400;1,700&family=Gugi&display=swap');
    assert.strictEqual(googleHref('https://fonts.googleapis.com/css?family=Bitter:400,700|Alike&display=swap'), 'https://fonts.googleapis.com/css?family=Bitter:400,700,500|Alike:400,500,700&display=swap');
    assert.deepStrictEqual(families('PT+Serif:400,700'), [{ name: 'PT Serif', spec: '400,700', v2: false }]);
  });

  await test('a value that names no family is asked of nobody: nothing a ledger holds reaches an address unchecked', async () => {
    for (const v of ['', null, undefined, 'x" onload="alert(1)', 'Pacifico:400;}', 'Roboto&callback=x', '../../etc', 'A'.repeat(700), 'Lato:wght@400;700</style>', 'Lato|<b>', '%E0%A4%A', 'javascript:alert(1)'])
      assert.strictEqual(googleHref(v), '', JSON.stringify(v));
    for (const h of ['DM+Serif+Display', 'Roboto:300,400italic|Bitter', 'Inter:wght@400;500;700']) assert.ok(/^https:\/\/fonts\.googleapis\.com\/css2?\?family=[A-Za-z0-9+:,;@.|&=]+&display=swap$/.test(googleHref(h)), h);
  });

  await test('a CSS family as the ledger writes it is made a list of quoted names, a generic one bare', async () => {
    assert.strictEqual(cssFamily("'DM Serif Display', serif"), '"DM Serif Display", serif');
    assert.strictEqual(cssFamily('font-family: Montserrat, sans-serif !important;'), '"Montserrat", sans-serif');
    assert.strictEqual(cssFamily('"PT Serif", Georgia, Serif'), '"PT Serif", "Georgia", serif');
    assert.strictEqual(cssFamily('Open Sans'), '"Open Sans"');
    assert.strictEqual(cssFamily('system-ui'), 'system-ui');
  });

  await test('a CSS family that is anything but a list of names is not used', async () => {
    for (const v of ['', null, 'x; } body { display: none', 'url(https://x.example/a.woff)', "'unbalanced, serif", 'Lato, </style><script>', 'a\\62', 'expression(1)', 'Lato,,serif', '"Lato" serif', 'var(--x)', 'A'.repeat(300), ','])
      assert.strictEqual(cssFamily(v), '', JSON.stringify(v));
  });

  await test('a size is a number from 0.7 to 1.6, written as a multiple or a percentage', async () => {
    assert.deepStrictEqual([scaleOf('1.15'), scaleOf('115%'), scaleOf('0.9'), scaleOf('.9'), scaleOf(' 1 '), scaleOf(1), scaleOf('1.6'), scaleOf('70 %')], [1.15, 1.15, 0.9, 0.9, 1, 1, 1.6, 0.7]);
    for (const v of ['', null, undefined, '3', '0.5', '1e1', 'large', '1.15;', '-1', '160.5%', '1,15']) assert.strictEqual(scaleOf(v), null, JSON.stringify(v));
  });

  await test('the stylesheet as it is sent: every size of text set in pixels follows --fs, and nothing else moves', async () => {
    const css = '.a { font-size: 19px; } .b{font:500 14px/1.2 var(--mono)} .c { font: 700 13px/20px system-ui, sans-serif; } .d{font-size:13px!important} .e { font: inherit; font-size: .9em; line-height: 20px; width: 14px; border: 1px solid }'
      + ' .f{font:400 16px/1.45 var(--font)} .g { font: 700 clamp(26px, 4.6vw, 40px)/1.15 "Bodoni Moda", Georgia, serif; font-size: min(90px, 20vw) } .h { font: 500 .88em var(--mono); font-size: 12.5px }';
    assert.strictEqual(scaled(css), '.a { font-size: calc(19px * var(--fs)); } .b{font:500 calc(14px * var(--fs))/1.2 var(--mono)} .c { font: 700 calc(13px * var(--fs))/20px system-ui, sans-serif; } .d{font-size:calc(13px * var(--fs))!important}'
      + ' .e { font: inherit; font-size: .9em; line-height: 20px; width: 14px; border: 1px solid } .f{font:400 calc(16px * var(--fs))/1.45 var(--font)} .g { font: 700 clamp(26px, 4.6vw, 40px)/1.15 "Bodoni Moda", Georgia, serif; font-size: min(90px, 20vw) }'
      + ' .h { font: 500 .88em var(--mono); font-size: calc(12.5px * var(--fs)) }');
  });

  await test('the site\'s own stylesheet: sent with its sizes following --fs, the same file once that is undone, and none written that way by hand', async () => {
    const src = fs.readFileSync(path.join(__dirname, 'web', 'styles.css'), 'utf8'), out = scaled(src);
    assert.ok(!/var\(--fs\)/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'web/styles.css writes its sizes plainly (font-size: 14px): the server multiplies them');
    assert.ok(/--fs: 1;/.test(src) && /--head: var\(--font\)/.test(src), 'the stylesheet says what --fs and --head are when nothing is chosen');
    assert.strictEqual(out.replace(/calc\((\d+(?:\.\d+)?px) \* var\(--fs\)\)/g, '$1'), src);
    assert.ok((out.match(/\* var\(--fs\)\)/g) || []).length > 400);
    const left = (out.match(/font(-size)?:[^;}]*\dpx[^;}]*/g) || []).filter(x => !/var\(--fs\)/.test(x));
    for (const x of left) assert.ok(/clamp\(|min\(|max\(/.test(x), 'a size of text that does not follow --fs: ' + x);
    assert.strictEqual(scaled(out), out, 'done twice it is the same');
  });

  await test('the fonts and sizes the ledger offers, each with what it draws; what cannot be drawn is offered as no design', async () => {
    const { fonts } = ledger(), cat = await fonts.catalog();
    assert.deepStrictEqual(cat.head.map(f => [f.handle, f.css, f.href]), [['DMSerifDisplayHeader', '"DM Serif Display", serif', 'https://fonts.googleapis.com/css?family=DM+Serif+Display:400,500,700&display=swap'],
      ['MontserratHeader', '"Montserrat", sans-serif', 'https://fonts.googleapis.com/css?family=Montserrat:400,700,500&display=swap'], ['SystemHeader', '"Georgia", serif', '']]);
    assert.deepStrictEqual(cat.body.map(f => [f.handle, f.css, f.href]), [['InterBody', '"Inter"', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap']]);      // its CSS family is its Google family where the ledger gives no other
    assert.deepStrictEqual(cat.size.map(s => [s.handle, s.scale]), [['LargeFont', 1.15], ['MediumFont', 1]]);
    assert.deepStrictEqual(cat.left.map(x => x.handle), ['BrokenBody', 'HugeFont']);
    const { options } = await fonts.offered();
    assert.deepStrictEqual(Object.keys(options).map(Number).sort(), [11, 12, 13, 21, 31, 32]);
    assert.deepStrictEqual(options[31], { kind: 'size', scale: 1.15 });
    assert.deepStrictEqual(options[13], { kind: 'head', css: '"Georgia", serif', href: '' });
  });

  await test('what a user chose: the first of a field\'s options they sit under, in the field\'s order; nothing where they chose none', async () => {
    const { fonts } = ledger();
    const m = await fonts.pieces(500);
    assert.deepStrictEqual([m.head.handle, m.body, m.size], ['DMSerifDisplayHeader', null, { handle: 'LargeFont', name: 'Large Font', scale: 1.15 }]);
    assert.deepStrictEqual(await fonts.pieces(600), { head: null, body: { handle: 'InterBody', name: 'Inter Body', css: '"Inter"', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap' }, size: null });
    assert.deepStrictEqual(await fonts.pieces(700), { head: null, body: null, size: null }, 'an option that cannot be drawn is nobody\'s design');
    assert.deepStrictEqual(await fonts.pieces(800), { head: null, body: null, size: null });
    assert.deepStrictEqual(await fonts.pieces(0), { head: null, body: null, size: null });
  });

  await test('the ledger is read again when it has changed, and not before', async () => {
    const { fonts, asked, pulse } = ledger();
    await fonts.pieces(500); await fonts.pieces(500); await fonts.pieces(600); await fonts.catalog();
    assert.deepStrictEqual([asked.catalog, asked.under], [1, 2]);
    pulse.v = 'b';
    await fonts.pieces(500);
    assert.deepStrictEqual([asked.catalog, asked.under], [2, 3]);
  });

  await test('whose choice a page wears: the member\'s, the site\'s where the member chose none, each of the three by itself', async () => {
    const { fonts } = ledger(), member = await fonts.pieces(500), site = await fonts.pieces(600);
    const d = resolve(site, member);
    assert.deepStrictEqual([d.head.handle, d.body.handle, d.size.handle], ['DMSerifDisplayHeader', 'InterBody', 'LargeFont']);
    assert.deepStrictEqual(resolve(site, null), site);
    assert.deepStrictEqual(resolve(null, null), { head: null, body: null, size: null });
    assert.deepStrictEqual(resolve(member, { head: null, body: null, size: { handle: 'MediumFont', name: 'Medium Font', scale: 1 } }).size.scale, 1, 'a member who chose the usual size keeps it on a site that chose a larger one');
  });

  await test('the rules a design comes to, and what goes in the head of a page', async () => {
    const { fonts } = ledger(), d = resolve(await fonts.pieces(600), await fonts.pieces(500));
    assert.strictEqual(rules(d), ':root{--head:"DM Serif Display", serif;--font:"Inter", system-ui, -apple-system, "Segoe UI", sans-serif;--fs:1.15;}h1,h2,h3,h4,.text .t{font-synthesis-weight:none}.hero h2,.about h2{font-family:var(--head)}');
    const h = head(d);
    assert.ok(h.startsWith('<link rel="stylesheet" id="design-head" href="https://fonts.googleapis.com/css?family=DM+Serif+Display:400,500,700&amp;display=swap"><link rel="stylesheet" id="design-body" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&amp;display=swap"><style id="design">:root{'));
    assert.ok(h.endsWith('</style>') && (h.match(/</g) || []).length === 4);
    assert.strictEqual(head(resolve(null, null)), '');
    assert.strictEqual(head(null), '');
    assert.strictEqual(rules({ head: null, body: null, size: { scale: 1 } }), '', 'the usual size is no rule at all');
    assert.ok(/pointer:coarse/.test(rules({ head: null, body: null, size: { scale: 0.9 } })) && !/pointer:coarse/.test(rules({ head: null, body: null, size: { scale: 1.15 } })), 'only a size under the usual one looks after a phone\'s typing boxes');
    assert.strictEqual(head({ head: { css: '"Georgia", serif', href: '' }, body: null, size: null }), '<style id="design">:root{--head:"Georgia", serif;}h1,h2,h3,h4,.text .t{font-synthesis-weight:none}.hero h2,.about h2{font-family:var(--head)}</style>');
  });

  await test('the page writes the same rules the server does', async () => {
    const app = fs.readFileSync(path.join(__dirname, 'web', 'app.js'), 'utf8'), m = /const designRules = (d => \{[\s\S]*?\n {6}\+ [^\n]*\}; ?)\n/.exec(app) || /const designRules = (d => \{[\s\S]*?: ''\); \};)/.exec(app);
    assert.ok(m, 'designRules is in web/app.js');
    const page = eval('(' + m[1].replace(/;\s*$/, '') + ')');
    const { fonts } = ledger(), a = await fonts.pieces(500), b = await fonts.pieces(600);
    for (const d of [resolve(b, a), resolve(a, null), resolve(null, b), { head: null, body: null, size: { scale: 0.9 } }, { head: null, body: null, size: { scale: 1 } }, { head: null, body: null, size: null }]) assert.strictEqual(page(d), rules(d));
  });

  await test('what the ledger is asked to hold: the list of sizes, under the list that holds the fonts, and each size it has', async () => {
    const q = have => async (sql, params) => /FROM mench\.users WHERE id = ANY/.test(sql) ? params[0].filter(id => have.includes(id)).map(id => ({ id })) : /l\.user_out = \$1/.test(sql) ? [{ id: 900 }] : [];
    const all = await fontsOf.spec(q([FIELD.size, 13492, 13493, 13494]));
    assert.deepStrictEqual(all.users, [{ ...SIZES, under: [[900, 6]] }]);
    assert.deepStrictEqual(all.place, [['CSSFontSize', 13492, 1, '1'], ['CSSFontSize', 13493, 2, '1'], ['CSSFontSize', 13494, 3, '1.15']]);      // Small draws the text as it is (Shervin, 9 December)
    assert.deepStrictEqual(fontsOf.REVALUE, [['CSSFontSize', 13492, '0.9', '1']], 'a ledger that holds the 0.9 first written is asked to change it, once');
    assert.ok(fontsOf.REWORD[0][0] === 'CSSFontSize' && fontsOf.REWORD[0][1] !== fontsOf.REWORD[0][2] && fontsOf.REWORD[0][2] === fontsOf.SIZES.bio && !/0\.9/.test(fontsOf.SIZES.bio));
    assert.ok(all.place.every(p => scaleOf(p[3]) !== null) && /^[A-Za-z0-9]{2,55}$/.test(SIZES.handle) && !/\n/.test(SIZES.bio));
    assert.deepStrictEqual((await fontsOf.spec(q([FIELD.size, 13493]))).place, [['CSSFontSize', 13493, 1, '1']], 'a size the ledger does not hold is not written');
    assert.strictEqual(await fontsOf.spec(q([])), null, 'a ledger without @FontSize is asked for nothing');
  });

  await test('what the server says at its start names every font and size, and what is not offered', async () => {
    const { fonts, asked } = ledger();
    await fonts.survey();
    assert.strictEqual(asked.said.length, 4);
    assert.ok(/^3 header fonts: @DMSerifDisplayHeader "DM Serif Display", serif \(DM\+Serif\+Display:400,500,700\), chosen by 2; /.test(asked.said[0]), asked.said[0]);
    assert.ok(/@SystemHeader "Georgia", serif \(not from Google\)$/.test(asked.said[0]));
    assert.strictEqual(asked.said[2], '2 sizes: @LargeFont ×1.15, chosen by 3, @MediumFont ×1');
    assert.ok(/^not offered as a design: @BrokenBody \(its family is not a list of names\), @HugeFont \(its size is not a number from 0\.7 to 1\.6\)$/.test(asked.said[3]), asked.said[3]);
  });

  console.log(process.exitCode ? 'fonts: some tests FAILED' : 'fonts: all ' + passed + ' tests passed');
})();
