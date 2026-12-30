/* In the browser, on the site of a legislature: does each section exist, and does it say what the row says? Prints what fails, and what stands there where a value is not known. */
window.LAW = (() => {
  const W = { 1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten',14:'fourteen',28:'twenty-eight',30:'thirty',31:'thirty-one',45:'forty-five',60:'sixty',90:'ninety',180:'one hundred (?:and )?eighty',185:'one hundred (?:and )?eighty-five',100:'one hundred',150:'one hundred (?:and )?fifty',200:'two hundred',250:'two hundred (?:and )?fifty',300:'three hundred',500:'five hundred',750:'seven hundred (?:and )?fifty',1000:'one thousand',500000:'five hundred thousand',1000000:'one million' }
  const B = { lic:'licen|permit|regist|zoning|regulat|ordinance|certificate', city:'regulat|zoning|prohibit|ordinance|restrict', home:'residen', num:'number|regist', tax:'tax', ctax:'tax', 'coll-host':'collect|tax', coll:'facilitat|marketplace|platform|intermediar|innkeeper|broker|remarketer|agent|booking', long:'consecutive|continuous|transient|days|written|permanent', price:'fee|price', 'ten-out':'transient|hotel', 'ten-vac':'vacation|travel', 'ten-days':'days', 'ten-own':'vacation', eject:'eject|evict|refus|den(?:y|ied)|terminat|remov|restrain|quit|leave', skip:'hotel|inn|lodging|accommodation|service|property', 'alarm-both':'carbon monoxide', 'alarm-smoke':'smoke', pool:'pool', 'fair-wide':'sexual orientation', 'fair-base':'race|accommodation', 'fair-fed':'disab', animal:'animal|dog', cam:'photograph|record|image|view|observ|camera|film|peep|gaze|look|visual', leak:'breach|unauthorized', data:'personal|consumer', reg:'regist|record', rec:'consent|party', bot:'artificial|bot|automated', text:'solicit|telephone|call|text', mgr:'licen|broker|rent|lease|manage', trust:'trust|escrow', work:'control|independent|Internal Revenue|employee', 'comp-one':'employer|insur', 'comp-few':'regularly|employ|service|payroll', 'comp-none':'elect|coverage|insur', hoa:'rent|leas|declaration', sub:'sublet|sublease|assign|consent', lost:'liab|safe', traf:'traffick', ins:'insur|liabil', other:'.' }
  B['lic-tax'] = 'tax|regist|licen'
  const base = k => B[k] || B[k.split('-')[0]] || '.'
  const nums = v => { const out = []; for (const m of v.matchAll(/\$?\s?(\d[\d,]*(?:\.\d+)?)\s?(%?)/g)) { const n = m[1].replace(/,/g, ''), alt = [m[1], n]; if (W[+n]) alt.push(W[+n]); out.push([m[0].trim(), new RegExp('(?<![\\d.])(?:' + alt.map(a => a.replace(/\./g, '\\.')).join('|') + ')(?!\\d)', 'i')]) } const w = /\b(three|four|five|six|two|a) (employees|months|month)/.exec(v); if (w && w[1] !== 'a') out.push([w[0], new RegExp('\\b(' + w[1] + '|' + { two:2, three:3, four:4, five:5, six:6 }[w[1]] + ')\\b', 'i')]); return out }
  const text = async (u, kind) => { const r = await fetch(u); if (!r.ok) return 'HTTP' + r.status; if (/pdf/.test(r.headers.get('content-type') || '')) { const doc = await window.pdfjs.getDocument({ data: await r.arrayBuffer() }).promise; let t = ''; for (let i = 1; i <= Math.min(doc.numPages, 60); i++) t += ' ' + (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(' '); return t.replace(/\s+/g, ' ') } const h = await r.text(); const d = new DOMParser().parseFromString(h, 'text/html'); const more = window.MORE ? await window.MORE(u, d) : ''; d.querySelectorAll('script,style,nav,header,footer').forEach(e => e.remove()); return more || (d.body ? d.body.textContent : h).replace(/\s+/g, ' ') }
  const cache = {}
  /* one state: its rows, how to find the address of a section, how to cut the section out of a page that holds a whole chapter */
  async function state (st, rows, url, cut, wide = 130) {
    const out = [], ok = []
    const secs = [...new Set(rows.flatMap(r => r[2].split(';')))]
    let i = 0; const T = {}
    await Promise.all(Array.from({ length: window.AT_ONCE || 6 }, async () => { while (i < secs.length) { const s = secs[i++]; const u = url(s); try { cache[u] = cache[u] || text(u); let t = await cache[u]; T[s] = cut ? cut(t, s) : t } catch (e) { T[s] = 'ERR ' + e } } }))
    for (const [k, list, v] of rows.map(r => [r[1], r[2].split(';'), r[3]])) {
      const why = [], t = list.map(s => T[s]).join(' ')
      for (const s of list) if (!T[s] || T[s].length < 60 || /^(HTTP|ERR)/.test(T[s])) why.push('no page ' + s + ' ' + String(T[s]).slice(0, 40))
      if (!why.length && !new RegExp(base(k), 'i').test(t)) why.push('no word: ' + t.slice(0, 90))
      const val = v === '?' ? [] : nums(v)
      if (!why.length) for (const [n, rx] of val) if (!rx.test(t)) { const m = [...t.matchAll(/\b[\w.$,-]+ (percent|per cent|%|days|months|employees|dollars)|\$[\d,.]+/gi)].slice(0, 6).map(m => m[0]); why.push('no ' + n + '; there: ' + [...new Set(m)].join(' / ')) }
      if (v === '?') why.push('AMOUNTS ' + [...new Set([...t.matchAll(/.{45}(\$ ?[\d,.]+|\b(one|two|three|four|five|seven)[ -](hundred|thousand)[a-z ]*dollars).{30}/gi)].map(m => m[0].trim()))].slice(0, 5).join(' // '))
      if (why.length) out.push(k + ' ' + list.join(';') + ' :: ' + why.join('; ').slice(0, v === '?' ? 520 : 230)); else ok.push(k)
    }
    return { st, ok: ok.length, look: out }
  }
  return { state, text, nums, base, cache }
})()
