/* The fonts, sent by Mench itself (apps/42582.fontfiles.js): what Google says is said again with the files here, each asked for once, and nothing else is fetched for anybody. */
'use strict';
const assert = require('assert');
const files = require('./42582.fontfiles'), { own, BASE, HERE } = files;
let n = 0; const test = async (name, fn) => { try { await fn(); n++; } catch (e) { process.exitCode = 1; console.error('FAILED: ' + name + '\n' + (e && e.stack || e)); } };
const face = (family, slug, file, range, weight = 400) => `/* latin */\n@font-face {\n  font-family: '${family}';\n  font-style: normal;\n  font-weight: ${weight};\n  font-display: swap;\n  src: url(https://fonts.gstatic.com/s/${slug}/v30/${file}.woff2) format('woff2');\n  unicode-range: ${range};\n}\n`;
const LATIN = 'U+0000-00FF, U+0131, U+2000-206F', CSS = face('Bodoni Moda', 'bodonimoda', 'bm', LATIN, 700) + face('Rubik', 'rubik', 'cyr-1_a', 'U+0301, U+0400-045F') + face('Rubik', 'rubik', 'lat', LATIN) + face('Rubik', 'rubik', 'lat', LATIN, 700);
const INTER = '/fonts/css2?family=Inter:wght@400;700&display=swap', DM = '/fonts/css?family=DM+Serif+Display:400,500,700|Bitter:400&display=swap';
const world = (over = {}) => {
  const asked = [], said = []; let at = 1e6;
  const ask = async url => { asked.push(url); if (over.down) throw new Error('nobody there'); if (url.startsWith('https://fonts.gstatic.com/')) return { status: 200, body: Buffer.from(over.bad || 'wOF2' + 'x'.repeat(96)) }; return { status: 200, body: Buffer.from(/Inter/.test(url) ? face('Inter', 'inter', 'in', LATIN) : /DM/.test(url) ? face('DM Serif Display', 'dmserifdisplay', 'dm', LATIN) : CSS) }; };
  return { ...files({ offered: async () => [INTER, DM], ask, now: () => at, log: l => said.push(l), most: over.most || 1e6 }), asked, said, over, later: ms => { at += ms; } };
};
(async () => {
  await test('what Google says is said again, shorter and with the files here, and whatever is no face is left out', () => {
    const got = own(CSS + 'body { background: url(https://evil.example/x) } @import "https://evil.example/y";' + "@font-face { font-family: 'X'; font-style: normal; font-weight: 400; src: url(https://evil.example/s/x/v1/x.woff2) format('woff2'); }");
    assert.ok(!/evil|gstatic|import|body/.test(got.css)); assert.deepStrictEqual(got.families, ['bodonimoda', 'rubik']); assert.strictEqual(got.css.split('\n').length, 4);
    assert.strictEqual(got.css.split('\n')[1], '@font-face{font-family:"Rubik";font-style:normal;font-weight:400;unicode-range:U+0301,U+0400-045F;font-display:swap;src:url(/fonts/s/rubik/v30/cyr-1_a.woff2) format("woff2")}');
  });
  await test('a stylesheet is asked for once, however a browser spells its address, and one Mench does not offer never', async () => {
    const w = world(), [a, b] = await Promise.all([w.sheet(INTER.slice(6)), w.sheet(INTER.slice(6).replace(/:/g, '%3A').replace(/;/g, '%3B'))]); assert.ok(/"Inter"/.test(a) && a === b); assert.strictEqual(w.asked.length, 1); assert.strictEqual(w.asked[0], 'https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');
    assert.ok(/DM Serif/.test(await w.sheet(DM.slice(6).replace('|', '%7C')))); assert.strictEqual(await w.sheet('/css2?family=Lobster&display=swap'), null); assert.strictEqual(await w.sheet('/css2'), null); assert.strictEqual(w.asked.length, 2);
  });
  await test('a file comes from here where a stylesheet named its family, is asked for once, and nothing else is fetched', async () => {
    const w = world(); assert.strictEqual(await w.file('/s/rubik/v30/lat.woff2'), null, 'no stylesheet named it yet'); await w.begin(); w.asked.length = 0;
    const [a, b] = await Promise.all([w.file('/s/rubik/v30/lat.woff2'), w.file('/s/rubik/v30/lat.woff2')]); assert.ok(a.length === 100 && a === b && (await w.file('/s/rubik/v30/lat.woff2')) === a); assert.deepStrictEqual(w.asked, ['https://fonts.gstatic.com/s/rubik/v30/lat.woff2']);
    for (const bad of ['/s/rubik/v30/../../x.woff2', '/s/lobster/v1/a.woff2', '/s/rubik/v30/a.ttf', '/s/rubik/a.woff2', '//evil.example/s/rubik/v1/a.woff2']) assert.strictEqual(await w.file(bad), null, bad); assert.strictEqual(w.asked.length, 1);
    const no = world({ bad: '<html>' }); await no.begin(); assert.strictEqual(await no.file('/s/rubik/v30/lat.woff2'), null, 'what is no font is given to nobody');
  });
  await test('no more is kept than there is room for: the one asked for longest ago goes', async () => {
    const w = world({ most: 250 }); await w.begin(); for (const f of ['a', 'b', 'a', 'c']) await w.file('/s/rubik/v30/' + f + '.woff2'); w.asked.length = 0; await w.file('/s/rubik/v30/a.woff2'); assert.deepStrictEqual(w.asked, []); await w.file('/s/rubik/v30/b.woff2'); assert.strictEqual(w.asked.length, 1);
  });
  await test('every page has the faces once they are here, a mark that says so, and the file it is read in ahead of its styles', async () => {
    const w = world(); assert.deepStrictEqual([w.faces(), w.mark(), w.first()], ['', '', '']); await new Promise(r => setTimeout(r, 5)); assert.strictEqual(w.faces().split('\n').length, 4); assert.ok(/^[0-9a-f]{8}$/.test(w.mark())); assert.strictEqual(w.asked.length, 1);
    assert.strictEqual(w.first(), HERE + '/s/rubik/v30/lat.woff2'); assert.strictEqual(w.first(INTER), ''); await w.sheet(INTER.slice(6)); assert.strictEqual(w.first(INTER), HERE + '/s/inter/v30/in.woff2');
  });
  await test('where Google does not answer a page goes without, nobody waits, and it is asked again half a minute later', async () => {
    const w = world({ down: true }); assert.strictEqual(await w.begin(), null); assert.strictEqual(await w.begin(), null); assert.strictEqual(w.asked.length, 1); assert.strictEqual(w.faces(), ''); assert.strictEqual(w.said.length, 1);
    w.over.down = false; w.later(31000); assert.ok(await w.begin()); assert.ok(w.faces());
  });
  await test('the families are the ones the stylesheet names, and no page asks another company for one', () => {
    const fs = require('fs'), path = require('path'), at = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); for (const f of ['Rubik', 'Roboto Mono', 'Bodoni Moda', 'Dancing Script']) assert.ok(at('web/styles.css').includes('"' + f + '"') || fs.readdirSync(__dirname).some(x => /\.css$/.test(x) && at('apps/' + x).includes(f)), f + ' is drawn nowhere');
    assert.ok(BASE.includes('Rubik')); assert.ok(!/fonts\.(googleapis|gstatic)/.test(at('web/index.html') + at('apps/42582.fonts.js')));
  });
  console.log('the fonts sent from here: ' + n + ' tests passed');
})();
