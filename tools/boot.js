/* Brings the rows and the checks into a page of a legislature: await GO('CA') */
window.GO = async (st, h = 'genie-law-rows') => {
  const all = JSON.parse(window.name), c = all['tools/check.js'], u = all['tools/urls.js'], f = Object.keys(all).filter(k => /^rows/.test(k)).map(k => all[k])
  ;(0, eval)(c); const mod = { exports: {} }; new Function('module', u)(mod); window.U = mod.exports.URL
  window.ROWS = f.filter(x => !/^404/.test(x)).join('\n').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|'))
  const by = (pre, post = '') => (t, s) => { const n = s.split(' ').pop().replace(/[.\-\/:]/g, '\\$&'); let best = ''; for (const m of t.matchAll(new RegExp(pre + n + '(?![\\w-])' + post, 'g'))) { const rest = t.slice(m.index + m[0].length), nx = rest.search(new RegExp(pre + '\\d[\\w.:-]*' + post)); const seg = rest.slice(0, nx < 0 ? 15000 : Math.min(nx, 60000)); if (seg.length > best.length) best = seg } return best }
  const dash = by('§', '\\.'); const CUT = { MD: (t, s) => dash(t.replace(/(\d[A-Z]?)–(?=\d)/g, '$1-'), s), CT: by('Sec\\. ', '\\.'), DE: by('§ ', '\\. '), NV: by('NRS ', '\\s'), TX: by('Sec\\. ', '\\.'), SC: by('SECTION ', '\\.'), IN: (t, s) => { const h = 'IC ' + s.replace(/[.\-]/g, '\\$&') + '(?=[A-Z"“(])'; let best = ''; for (const m of t.matchAll(new RegExp(h, 'g'))) { const r = t.slice(m.index + m[0].length), nx = r.search(/IC \d+(\.\d+)?-\d+(\.\d+)?-\d+(\.\d+)?-\d+(\.\d+)?(?=[A-Z"“(])/), g = r.slice(0, nx < 0 ? 9000 : nx); if (g.length > best.length) best = g } return best }, OR: by('(?:^|\\s)', '\\s+[A-Z“"]') }
  window.CUT = CUT
  const NH = { '78-A':'V', 674:'LXIV', '540-C':'LV', 353:'XXXI', 637:'LXII', 153:'XII', '354-A':'XXXI', '167-D':'XII', 644:'LXII', '359-C':'XXXI', '507-H':'LII', '570-A':'LVIII', '331-A':'XXX', '281-A':'XXIII', 540:'LV' }
  window.MORE = null; window.AT_ONCE = 6
  if (st === 'DE') { window.AT_ONCE = 2; window.MORE = async (u, d) => { const subs = [...new Set([...d.querySelectorAll('a')].map(a => a.getAttribute('href') || '').filter(h => /sc\w+\/index\.html$/.test(h)).map(h => new window.URL(h, u).href))]; let t = ''; for (const x of subs) { const r = await fetch(x); t += ' ' + new DOMParser().parseFromString(await r.text(), 'text/html').body.textContent } return t.replace(/\s+/g, ' ') } }
  if (st === 'UT') { window.AT_ONCE = 3; window.MORE = async (u, d) => { const v = /C[\w.-]+_\d{10,}/.exec(d.documentElement.innerHTML); if (!v) return ''; const r = await fetch(new window.URL(v[0] + '.html', u).href); return r.ok ? new DOMParser().parseFromString(await r.text(), 'text/html').body.textContent.replace(/\s+/g, ' ') : '' } }
  if (st === 'NH') U.NH = s => { const [a, b] = s.split(':'); return `https://gc.nh.gov/rsa/html/${NH[a]}/${a}/${a}-${b}.htm` }
  if (st === 'SD' ) U.SD = s => `https://sdlegislature.gov/api/Statutes/${s}.html`
  if (['IA', 'ND', 'KY', 'IN', 'AL', 'OK'].includes(st) && !window.pdfjs) { try { window.pdfjs = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs' } catch (e) { window.pdfjs = null } }
  window.SEE = async (...specs) => { const out = {}; for (const x of specs) { const [s, rx, n = 170] = x.split('~'); try { let t = await LAW.text(U[st](s)); if (CUT[st]) t = CUT[st](t, s) || 'NOT CUT'; const m = rx ? new RegExp(rx, 'i').exec(t) : { index: 0 }; out[s + (rx ? '~' + rx.slice(0, 14) : '')] = m ? t.slice(Math.max(0, m.index - 60), m.index + +n) : 'NO MATCH ' + t.slice(0, 90) } catch (e) { out[s] = String(e) } } return out }
  if (h === 'see') return 'ready'
  return JSON.stringify(await LAW.state(st, ROWS.filter(r => r[0] === st), U[st], CUT[st]), null, 0).replace(/","/g, '",\n"')
}
