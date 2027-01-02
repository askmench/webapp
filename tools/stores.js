// Makes the two folders the stores are filled from, of what the site of an app says of it on Mench, as fastlane reads them (deliver for Apple, supply for Google). What Mench is, in full: https://mench.com/about
//   node tools/stores.js apps/superhost made/stores/superhost      (it needs ImageMagick)
// What both stores say is an intent on Mench (@StorePage), and `GET /api/phone/store` of the site gives it only as somebody who may say so has read it (apps/3901682.stores.js on main). So nothing goes to a store that waits for a yes.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const [kit, to] = process.argv.slice(2), LANG = 'en-US', read = f => JSON.parse(fs.readFileSync(path.join(kit, f), 'utf8'));
const APPLE = [1320, 2868], SMALLER = '1206x2622!', BANNER = [1024, 500];      // (Apple wants pictures of two of its iPhones: what was drawn for the large one is made smaller for the other)
(async () => {
  if (!to) throw new Error('which app, and where do the folders go?'); const app = read('app.json'), site = read('site.json'), r = await (await fetch(app.site + '/api/phone/store')).json(), p = r.page;
  if (!p) throw new Error([r.waits && 'what the stores say waits for a yes, on Mench', ...Object.entries(r.long || {}).map(([k, [has, fits]]) => `${k} has ${has} characters, and ${fits} fit`)].filter(Boolean).join('; ') || 'nothing is said of this app on Mench yet (@StorePage)');
  const s = p.says, put = (f, v) => { if (!v) return; const at = path.join(to, f); fs.mkdirSync(path.dirname(at), { recursive: true }); if (typeof v === 'string') fs.writeFileSync(at, v.trim() + '\n'); else v(at); }, now = (p.news[p.news.length - 1] || {}).words, name = s.storename || site.name;
  fs.rmSync(to, { recursive: true, force: true });
  for (const [f, v] of Object.entries({ name, subtitle: s.storesubtitle, keywords: s.storekeywords, description: p.text, release_notes: now, support_url: app.site, marketing_url: app.site, privacy_url: app.site + '/' + site.policy })) put(`metadata/${LANG}/${f}.txt`, v);
  put('metadata/primary_category.txt', (s.storecategory || '').toUpperCase().replace(/[^A-Z]+/g, '_'));
  for (const [f, v] of Object.entries({ title: name, short_description: s.storesummary, full_description: p.text, 'changelogs/default': now })) put(`metadata/android/${LANG}/${f}.txt`, v);
  put(`metadata/android/${LANG}/images/icon.png`, at => execFileSync('convert', [path.join(kit, 'Icon.xcassets/AppIcon.appiconset/icon.png'), '-resize', '512x512', '-strip', at]));
  // each picture goes where its size is taken, in the order it has on Mench
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stores-')), n = { apple: 0, google: 0 }; try {
    for (const [i, url] of p.pictures.entries()) {
      const a = await fetch(new URL(url, app.site)); if (!a.ok) throw new Error('a picture is not there: ' + url); const f = path.join(tmp, String(i)); fs.writeFileSync(f, Buffer.from(await a.arrayBuffer()));
      const [w, h] = execFileSync('identify', ['-format', '%w %h', f]).toString().split(' ').map(Number), draw = (...more) => at => execFileSync('convert', [f, ...more, '-alpha', 'off', '-strip', '-quality', '92', at]), no = k => String(++n[k]).padStart(2, '0');
      if (w === BANNER[0] && h === BANNER[1]) put(`metadata/android/${LANG}/images/featureGraphic.jpg`, draw());
      else if (w === APPLE[0] && h === APPLE[1]) { const k = no('apple'); put(`screenshots/${LANG}/${k}-large.jpg`, draw()); put(`screenshots/${LANG}/${k}-medium.jpg`, draw('-resize', SMALLER)); }
      else if (w >= 320 && h <= 3840 && h <= w * 2.3) put(`metadata/android/${LANG}/images/phoneScreenshots/${no('google')}.jpg`, draw());
      else throw new Error(`no store takes a picture of ${w} by ${h}: ${url}`);
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(`${name}, as it was read on ${p.yes.slice(0, 10)} (#${p.at}): ${n.apple} pictures for Apple, ${n.google} for Google, in ${to}`);
})().catch(e => { console.error(e.message); process.exit(1); });
