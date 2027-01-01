/* What a program sees of the official pages of Genie Law on the site it stands on: each rule of that site whose section is in the page as it is sent, and each whose section is not. The reading is the one of apps/9347229.check.js.
   https://mench.com/about */
(async (most = 60, also = '', pause = 1500) => {
  const plain = html => String(html || '').replace(/<(script|style|head|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#(\d+);/g, (m, c) => String.fromCharCode(+c)).replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const rx = v => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), N = Number;
  const wordsIn = says => [...new Set(String(says || '').toLowerCase().match(/\p{L}{5,}|\d[\d,.]*\d|\d/gu) || [])], near = (text, words) => { const t = text.toLowerCase(); return words.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0); };
  function places(text, cite) {
    const first = String(cite || '').split(';')[0].trim(), num = (/(?:§§?|\b(?:ss?|arts?)\.)\s*(\w*\d[\w.:-]*\w|\d)/.exec(first) || /(\d*[A-Za-z]?[\w.:-]*\d[\w-]*)[^\w]*$/.exec(first) || [])[1] || '', act = /^\d{1,3}$/.test(num), head = '\\.?\\s*(?:\\(1\\)|[A-Z“"])', out = []; if (!num) return out;
    for (const m of text.matchAll(new RegExp('(?:^|[^\\w.])' + rx(num) + (act ? head : '(?!\\w)'), 'g'))) { const end = act ? text.slice(m.index + num.length + 2).search(new RegExp('\\s' + (N(num) + 1) + head)) : -1; out.push([m.index, end < 0 ? text.length : m.index + end + num.length + 2]); if (out.length === 400) break; }
    return out;
  }
  function part(text, cite, says = '') {
    const words = wordsIn(says); let best = '', top = -1; for (const [from, to] of places(text, cite)) { const t = text.slice(from, Math.min(to, from + 4000)), n = near(t, words); if (n > top || (n === top && t.length > best.length)) { best = t; top = n; } }
    if (best.length > 200) return best.trim(); const long = words.filter(w => /^\p{L}/u.test(w)); if (long.length < 3) return '';
    best = text.split(/(?<=[.!?])\s+/).filter(s => s.length < 600 && near(s, long) > 2).join(' '); return best.length > 200 ? best : '';
  }
  const law = await fetch('https://raw.githubusercontent.com/askmench/webapp/genie-law-rows/out/law.json').then(r => r.json()), host = location.host.replace(/^www\./, '');
  const rules = law.intents.map(x => ({ h: x.h, url: (x.text.match(/@LawPage (\S+)/) || [])[1] || '', cite: (x.text.match(/@LawCitation (.+)/) || [])[1] || '', says: x.text.split('\n').filter(l => l && !/^[@+#;]/.test(l)).join(' ') })).filter(r => { try { const u = new URL(r.url); return u.host.replace(/^www\./, '') === host; } catch { return false; } }).filter(r => !also || r.h.includes(also) || r.url.includes(also));
  const pages = new Map(); for (const r of rules) pages.set(r.url, [...(pages.get(r.url) || []), r]);
  const queue = [...pages].slice(0, most), out = [], t0 = Date.now();
  await Promise.all(Array.from({ length: pause ? 1 : 4 }, async () => { for (let x = queue.shift(); x; x = queue.shift()) { const [u, rs] = x; if (pause) await new Promise(r => setTimeout(r, pause)); if (Date.now() - t0 > 40000) { out.push('LATE ' + u); continue; } try { const r = await fetch(u.replace(/^https:\/\/[^/]+/, location.origin), { credentials: 'omit' }), ct = r.headers.get('content-type') || ''; if (!r.ok || /pdf/.test(ct)) { out.push(r.status + ' ' + ct.split(';')[0] + ' ' + u); continue; } const t = plain(await r.text()); for (const q of rs) { const p = part(t, q.cite, q.says); out.push((p ? 'ok ' + p.length : 'NONE of ' + t.length) + ' ' + q.h + ' | ' + q.cite.slice(0, 60)); } } catch (e) { out.push('ERR ' + String(e.message).slice(0, 60) + ' ' + u); } } }));
  return host + ': ' + rules.length + ' rules on ' + pages.size + ' pages; ok ' + out.filter(x => /^ok /.test(x)).length + '\n' + out.filter(x => !/^ok /.test(x)).join('\n');
})
