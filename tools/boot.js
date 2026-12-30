/* Brings the rows and the checks into a page of a legislature: await GO('CA') */
window.GO = async (st, h = 'genie-law-rows') => {
  const all = JSON.parse(window.name), c = all['tools/check.js'], u = all['tools/urls.js'], f = Object.keys(all).filter(k => /^rows/.test(k)).map(k => all[k])
  ;(0, eval)(c); const mod = { exports: {} }; new Function('module', u)(mod); window.U = mod.exports.URL
  window.ROWS = f.filter(x => !/^404/.test(x)).join('\n').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|'))
  const by = (pre, post = '') => (t, s) => { const n = s.split(' ').pop().replace(/[.\-\/:]/g, '\\$&'); let best = ''; for (const m of t.matchAll(new RegExp(pre + n + '(?![\\w-])' + post, 'g'))) { const rest = t.slice(m.index + m[0].length), nx = rest.search(new RegExp(pre + '\\d[\\w.:-]*' + post)); const seg = rest.slice(0, nx < 0 ? 15000 : Math.min(nx, 60000)); if (seg.length > best.length) best = seg } return best }
  const dash = by('§', '\\.'); const CUT = { MD: (t, s) => dash(t.replace(/(\d[A-Z]?)–(?=\d)/g, '$1-'), s), CT: by('Sec\\. ', '\\.'), DE: by('§ ', '\\. '), NV: by('NRS ', '\\s'), TX: by('Sec\\. ', '\\.'), SC: by('SECTION ', '\\.'), OR: by('(?:^|\\s)', '\\s+[A-Z“"]') }
  window.CUT = CUT
  const NH = { '78-A':'V', 674:'LXIV', '540-C':'LV', 353:'XXXI', 637:'LXII', 153:'XII', '354-A':'XXXI', '167-D':'XII', 644:'LXII', '359-C':'XXXI', '507-H':'LII', '570-A':'LVIII', '331-A':'XXX', '281-A':'XXIII', 540:'LV' }
  window.MORE = null; window.AT_ONCE = 6
  if (st === 'DE') { window.AT_ONCE = 2; window.MORE = async (u, d) => { const subs = [...new Set([...d.querySelectorAll('a')].map(a => a.getAttribute('href') || '').filter(h => /sc\w+\/index\.html$/.test(h)).map(h => new window.URL(h, u).href))]; let t = ''; for (const x of subs) { const r = await fetch(x); t += ' ' + new DOMParser().parseFromString(await r.text(), 'text/html').body.textContent } return t.replace(/\s+/g, ' ') } }
  if (st === 'NH') U.NH = s => { const [a, b] = s.split(':'); return `https://gc.nh.gov/rsa/html/${NH[a]}/${a}/${a}-${b}.htm` }
  return JSON.stringify(await LAW.state(st, ROWS.filter(r => r[0] === st), U[st], CUT[st]), null, 0).replace(/","/g, '",\n"')
}
