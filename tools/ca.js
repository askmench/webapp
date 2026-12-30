/* In the browser on an official Canadian site: await CA('QC') checks each row against the whole act: is the section there, is what the row says in it */
window.CA = async st => {
  const all = JSON.parse(window.name); if (!window.LAW) (0, eval)(all['tools/check.js']); const m = { exports: {} }; new Function('module', all['tools/acts.js'])(m); const A = m.exports.ACTS[st]
  const rows = all['rows/ca.tsv'].split('\n').filter(l => l.startsWith(st + '|')).map(l => l.split('|')), T = {}, out = [], ok = []
  if (Object.values(A).some(a => /\.pdf$/.test(a[2])) && !window.pdfjs) { window.pdfjs = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.mjs' }
  const get = async k => { if (k === 'HST') return ' '.repeat(500); if (T[k] !== undefined) return T[k]; let u = A[k][2]; try { if (st === 'ON') { const r = await fetch(u.replace('/laws/', '/laws/api/v2/legislation/en/doc-search/')); if (!r.ok) return T[k] = 'HTTP' + r.status; const j = await r.text(); return T[k] = new DOMParser().parseFromString(JSON.parse(j).content || j, 'text/html').body.textContent.replace(/\s+/g, ' ') } if (/_multi$/.test(u)) { let t = ''; for (let i = 1; i < 26; i++) { const r = await fetch(u.replace('00_multi', String(i).padStart(2, '0'))); if (!r.ok) { if (i > 3) break; continue } t += ' ' + new DOMParser().parseFromString(await r.text(), 'text/html').body.textContent } return T[k] = t.replace(/\s+/g, ' ') } return T[k] = await LAW.text(u) } catch (e) { return T[k] = 'ERR ' + e } }
  for (const [, key, list, v] of rows) {
    const why = []
    let seg = ''
    for (const s of list.split(';')) { const [k, n] = s.split(' '); if (k === 'HST') continue; const t = await get(k); if (t.length < 400) { why.push('no page ' + k + ' ' + t.slice(0, 30)); continue } let best = ''; for (const x of t.matchAll(new RegExp((st === 'QC' ? '(?:^|[^\\d]|\\.)' : '(?:^|[^\\d.])') + n.replace(/\./g, '\\.') + '\\.?\\s?(?=\\(|[A-Z“"\\[])', 'g'))) { const g = t.slice(x.index, x.index + 1500); if (new RegExp(LAW.base(key), 'i').test(g) && !best) best = g } if (!best) why.push('not seen in ' + s); seg += ' ' + best }
    if (v && v !== '?' && !why.length) for (const [n, rx] of LAW.nums(v)) if (!rx.test(seg)) why.push('no ' + n)
    if (v === '?') why.push('AMOUNTS ' + [...new Set([...(await get(list.split(' ')[0])).matchAll(/.{50}\$ ?\d[\d,.]*.{40}/g)].map(x => x[0]))].slice(0, 3).join(' // '))
    if (why.length) out.push(key + ' ' + list + ' :: ' + why.join('; ').slice(0, 330)); else ok.push(key)
  }
  return JSON.stringify({ st, ok: ok.length, look: out, size: Object.fromEntries(Object.entries(T).map(([k, t]) => [k, t.length])) }).replace(/","/g, '",\n"')
}
