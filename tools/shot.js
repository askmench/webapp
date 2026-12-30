/* pictures of pages of the local copy: node shot.js <name> <path> [width] [height] [out|in] [js to run first] */
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs');
(async () => {
  const [, , name, path, w = 1280, h = 900, who = 'in', js = ''] = process.argv, b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }), c = await b.newContext({ viewport: { width: +w, height: +h } });
  if (who === 'in') await c.addCookies(fs.readFileSync('/tmp/look.cookie', 'utf8').split('; ').filter(Boolean).map(x => { const i = x.indexOf('='); return { name: x.slice(0, i), value: x.slice(i + 1), url: 'http://127.0.0.1:3999' }; }));
  const p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.goto('http://127.0.0.1:3999' + path, { waitUntil: 'networkidle' }).catch(e => errs.push(String(e).slice(0, 200))); await p.waitForTimeout(900);
  if (js) { const r = await p.evaluate(js).catch(e => 'JS: ' + e); if (r !== undefined) console.log(JSON.stringify(r).slice(0, 1500)); await p.waitForTimeout(1200); }
  await p.screenshot({ path: '/tmp/' + name + '.png' }); console.log(await p.title(), '|', await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.body.innerText.length].join(' ')), '|', [...new Set(errs)].slice(0, 6).join(' || ')); await b.close();
})();
