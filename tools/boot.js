/* Brings the rows and the checks into a page of a legislature: await GO('CA') */
window.GO = async (st, h = 'genie-law-rows') => {
  const g = p => fetch('https://raw.githubusercontent.com/askmench/webapp/' + h + '/' + p + '?' + Date.now()).then(r => r.text())
  const [c, u, ...f] = await Promise.all(['tools/check.js', 'tools/urls.js', 'rows/us-b.tsv', 'rows/us-c.tsv', 'rows/us-d.tsv', 'rows/ca.tsv'].map(g))
  ;(0, eval)(c); const mod = { exports: {} }; new Function('module', u)(mod); window.U = mod.exports.URL
  window.ROWS = f.filter(x => !/^404/.test(x)).join('\n').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('|'))
  const by = (pre, post = '') => (t, s) => { const n = s.split(' ').pop().replace(/[.\-\/:]/g, '\\$&'); let best = ''; for (const m of t.matchAll(new RegExp(pre + n + '(?![\\w-])' + post, 'g'))) { const rest = t.slice(m.index + m[0].length), nx = rest.search(new RegExp(pre + '\\d[\\w.:-]*' + post)); const seg = rest.slice(0, nx < 0 ? 15000 : Math.min(nx, 60000)); if (seg.length > best.length) best = seg } return best }
  const CUT = { CT: by('Sec\\. ', '\\.'), DE: by('§ ', '\\. '), NV: by('NRS ', '\\s'), TX: by('Sec\\. ', '\\.'), SC: by('SECTION ', '\\.'), OR: by('(?:^|\\s)', '\\s+[A-Z“"]') }
  window.CUT = CUT
  const NH = { '78-A':'V', 674:'LXIV', '540-C':'LV', 353:'XXXI', 637:'LXII', 153:'XII', '354-A':'XXXI', '167-D':'XII', 644:'LXII', '359-C':'XXXI', '507-H':'LII', '570-A':'LVIII', '331-A':'XXX', '281-A':'XXIII', 540:'LV' }
  if (st === 'NH') U.NH = s => { const [a, b] = s.split(':'); return `https://gc.nh.gov/rsa/html/${NH[a]}/${a}/${a}-${b}.htm` }
  return JSON.stringify(await LAW.state(st, ROWS.filter(r => r[0] === st), U[st], CUT[st]), null, 0).replace(/","/g, '",\n"')
}
