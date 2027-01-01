/* Knowledge (apps/7694820.js): "A PDF, a Word file, a text file or a web address becomes a knowledge document
   split into parts."

   This file takes the words out of a file. It runs in the member's own browser, so a file is read where it lies and
   only its words are sent; the same code runs in Node for its tests (apps/7694820.test.js) and for a page the server
   read from a web address. Nothing here asks a model anything: every rule is a fixed one, and what cannot be read by a
   fixed rule (a scan, which holds pictures of pages and no words; a file locked with a password) is said so and left.
   No word a reader sees is written here: the page says everything.

   What it reads, each known by how it begins and never by its name alone:
     text     .txt, .md, .csv, .json and the like: as written, UTF-8 (or UTF-16 where the file says so)
     HTML     a page: its title, and the words of its article (or its body), without scripts, menus and forms
     Word     .docx: a .zip whose word/document.xml holds the paragraphs; a heading stays a heading, a list a list
     Excel    .xlsx: a .zip of the same kind. Each sheet under its name, and each row says what its cells are called, by the
              first row of its table, so that it can be read by itself wherever the text is cut. A hidden sheet is left out
     PowerPoint   .pptx: what each slide says, under its title. A hidden slide is left out
     PDF      the text each page draws, in the order it is drawn: every font's own table says which letter a code is
              (ToUnicode) and how wide (Widths), so words are spaced where the page spaces them, and a line or a
              paragraph ends where the page moves down. Pages inside object streams are read too.
   What it does not read: an older file of Office (.doc, .xls, .ppt), a picture.
   What is packed is unpacked no further than a file may hold (`inflated`), so that a small one can fill nobody's memory. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.MenchKnowledge = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MOST = { file: 30 * 1048576, each: 1800, parts: 200, inflated: 80 * 1048576, pages: 3000, title: 120 };

  /* ---------- bytes as words ---------- */
  function bytesText(u8) {
    if (u8.length >= 2 && u8[0] === 0xFF && u8[1] === 0xFE) return new TextDecoder('utf-16le').decode(u8.subarray(2));
    if (u8.length >= 2 && u8[0] === 0xFE && u8[1] === 0xFF) return new TextDecoder('utf-16be').decode(u8.subarray(2));
    const t = new TextDecoder('utf-8').decode(u8), bad = (t.match(/�/g) || []).length;
    if (bad > 3 && bad > t.length / 200) { try { return new TextDecoder('windows-1252').decode(u8); } catch (e) { /* this browser has no such table: as it was read */ } }
    return t;
  }
  // whether bytes are words at all: nothing of a program or a picture in their first part
  function looksText(u8) {
    if (u8.length >= 2 && ((u8[0] === 0xFF && u8[1] === 0xFE) || (u8[0] === 0xFE && u8[1] === 0xFF))) return true;
    const n = Math.min(u8.length, 8192); let odd = 0;
    for (let i = 0; i < n; i++) { const b = u8[i]; if (b === 0) return false; if (b < 9 || (b > 13 && b < 32 && b !== 27)) odd++; }
    return odd <= n / 50;
  }
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', laquo: '«', raquo: '»', bull: '•', middot: '·', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', yen: '¥', cent: '¢', deg: '°', times: '×', frac12: '½', eacute: 'é', egrave: 'è', agrave: 'à', aacute: 'á', ccedil: 'ç', ntilde: 'ñ', ouml: 'ö', uuml: 'ü', auml: 'ä', szlig: 'ß', iacute: 'í', oacute: 'ó', uacute: 'ú' };
  const unent = s => String(s).replace(/&#(\d+);/g, (m, n) => { try { return String.fromCodePoint(Number(n)); } catch (e) { return ''; } }).replace(/&#x([0-9a-f]+);/gi, (m, n) => { try { return String.fromCodePoint(parseInt(n, 16)); } catch (e) { return ''; } })
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] === undefined ? m : ENT[n.toLowerCase()]);
  // how much of a text is words: letters, digits, spaces and the usual marks, among everything in it
  function wordy(text) { const t = String(text || ''); if (!t.length) return 0; const good = (t.match(/[\p{L}\p{N}\s.,;:!?'"()\-–—%$€£@#&/+*=<>[\]{}_|~^`\\•…’‘“”°]/gu) || []).length; return good / t.length; }

  /* ---------- a page of HTML ---------- */
  // { title, text }: `plain` is what turns tags into lines (My Data's, apps/7663199.browser.js)
  function htmlDoc(html, plain) {
    const h = String(html || ''), title = unent(((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h) || [])[1] || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim().slice(0, MOST.title);
    let body = h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|noscript|svg|template|iframe|nav|footer|aside|form|button|select|head)\b[\s\S]*?<\/\1>/gi, ' ');
    const main = /<article\b[\s\S]*<\/article>/i.exec(body) || /<main\b[\s\S]*<\/main>/i.exec(body);
    body = main && plain(main[0]).length > 400 ? main[0] : (/<body\b[\s\S]*<\/body>/i.exec(body) || [body])[0];
    body = body.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (m, n, t) => '<p>' + '#'.repeat(Number(n)) + ' ' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + '</p>').replace(/<\/(p|div|section|tr|table|ul|ol|blockquote|h[1-6])>/gi, m => m + '\n');
    return { title, text: unent(plain(body)) };
  }

  /* ---------- what is packed ---------- */
  // everything a reader gives, no more than what is left of what a file may hold unpacked
  async function whole(reader, had) {
    const parts = []; let size = 0;
    try { for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); size += value.length; had.left -= value.length; if (had.left < 0) { reader.cancel().catch(() => {}); throw Object.assign(new Error('too large'), { code: 'large' }); } } }
    catch (e) { if (!parts.length || e.code === 'large') throw e; }      // (bytes after the end of what was packed: what came out before them is whole)
    const out = new Uint8Array(size); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  }

  /* ---------- a Word file: word/document.xml ---------- */
  function docxText(xml) {
    const out = [];
    for (const p of String(xml || '').split(/<w:p[ >]/).slice(1)) {
      const body = p.split('</w:p>')[0], style = (/<w:pStyle w:val="([^"]+)"/.exec(body) || [])[1] || '';
      let t = '';
      for (const m of body.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\b[^>]*\/>|<w:cr\/>/g)) t += m[1] !== undefined ? m[1] : m[0].startsWith('<w:tab') ? '\t' : '\n';
      t = unent(t).replace(/[ \t]+$/gm, '');
      if (!t.trim()) continue;
      const h = /^heading\s?([1-6])$/i.exec(style);
      out.push(h ? '#'.repeat(Number(h[1])) + ' ' + t.trim() : /^title$/i.test(style) ? '# ' + t.trim() : /<w:numPr>/.test(body) || /^list\s?(bullet|number)/i.test(style) ? '- ' + t.trim() : t);
    }
    return out.join('\n\n').replace(/(^|\n)(- [^\n]*)\n\n(?=- )/g, '$1$2\n');      // the lines of one list stay together
  }

  /* ---------- a spreadsheet: xl/workbook.xml and its sheets ---------- */
  const attr = (tag, name) => unent((new RegExp('(?:^|\\s)' + name + '="([^"]*)"').exec(tag) || [])[1] || ''), told = (xml, tag) => [...String(xml).matchAll(new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + tag + '>', 'g'))].map(m => unent(m[1])).join('');
  // what a file inside the .zip leads to: by which name, and which file that is
  const leads = (xml, from) => new Map([...String(xml).matchAll(/<Relationship\b[^>]*>/g)].map(m => { const to = attr(m[0], 'Target'); return [attr(m[0], 'Id'), to.startsWith('/') ? to.slice(1) : from + to]; }));
  // a day as Excel keeps it: how many since the last one of 1899 (or of a book that counts from 1904)
  const dayText = (v, from) => { const d = new Date(Math.round((v + from - 25569) * 86400) * 1000); if (isNaN(d.getTime())) return String(v); const t = d.toISOString(); return v < 1 ? t.slice(11, 16) : v % 1 ? t.slice(0, 10) + ' ' + t.slice(11, 16) : t.slice(0, 10); };
  // which looks of a cell show a day: those Excel has from the start, and those written with the letters of one
  function dayLooks(styles) {
    const own = new Map([...String(styles).matchAll(/<numFmt\b[^>]*>/g)].map(m => [Number(attr(m[0], 'numFmtId')), attr(m[0], 'formatCode').replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '')])), out = new Set();
    [...((/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles) || [])[1] || '').matchAll(/<xf\b[^>]*>/g)].forEach((m, i) => { const id = Number(attr(m[0], 'numFmtId')); if ((id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58) || (own.has(id) && /[dmyhs]/i.test(own.get(id)) && !/general/i.test(own.get(id)))) out.add(i); });
    return out;
  }
  const columnOf = ref => { let n = 0; for (const c of (/^[A-Z]+/.exec(ref) || [''])[0]) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  // the rows of a sheet that hold something. `places`, where somebody hands over a list, is given the number each of them has in the sheet
  function sheetRows(xml, { shared = [], days = new Set(), from = 0, places = [] } = {}) {
    const out = []; let line = 0;
    for (const row of String(xml).matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const cells = []; let next = 0; line = Number(attr(row[0].slice(0, row[0].indexOf('>')), 'r')) || line + 1;
      for (const c of (row[1] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = attr(c[1], 'r'), at = ref ? columnOf(ref) : next, type = attr(c[1], 't').replace(/^n$/, ''), inside = c[2] || '', v = type === 'inlineStr' ? '' : told(inside, 'v'), n = v.trim() ? Number(v) : NaN; next = at + 1; if (at < 0 || at > 16383) continue;
        const says = type === 's' ? shared[n] || '' : type === 'inlineStr' ? told(inside, 't') : type === 'b' ? (v ? (n ? 'TRUE' : 'FALSE') : '') : type === 'e' ? '' : type || isNaN(n) ? v : days.has(Number(attr(c[1], 's'))) ? dayText(n, from) : String(Number(n.toPrecision(15)));
        if (says.trim()) cells[at] = says.replace(/\s+/g, ' ').trim();
      }
      if (cells.length) { out.push(cells); places.push(line); }
    }
    return out;
  }
  // A table as words. Its columns are called what the first full row of words calls them; what stands over that row is said as it is. A table that names no columns is said cell by cell
  function tableText(rows) {
    const held = r => r.filter(Boolean), widest = rows.reduce((w, r) => Math.max(w, held(r).length), 0);
    const at = widest < 2 ? -1 : rows.slice(0, 12).findIndex(r => { const c = held(r); return c.length > 1 && c.length >= widest * 0.6 && c.every(x => x.length <= 80 && !/^[-+$€£(]?[\d.,:/ -]+%?\)?$/.test(x)) && new Set(c).size === c.length; }), names = at < 0 ? [] : rows[at];
    return rows.map((r, i) => i === at ? '' : at < 0 || i < at ? held(r).join(' | ') : Array.from(r, (x, k) => x ? (names[k] ? names[k] + ': ' : '') + x : '').filter(Boolean).join('; ')).filter(Boolean).join('\n');
  }
  // the sheets of a book, each with its rows and the number of each: [{ name, rows: [[cell]], at }]. A hidden one is left out
  async function bookRows(get) {
    const book = await get('xl/workbook.xml'), at = leads(await get('xl/_rels/workbook.xml.rels'), 'xl/'), from = /<workbookPr\b[^>]*date1904="(?:1|true)"/.test(book) ? 1462 : 0, days = dayLooks(await get('xl/styles.xml')), out = [];
    const shared = [...(await get('xl/sharedStrings.xml')).matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map(m => told((m[1] || '').replace(/<rPh\b[\s\S]*?<\/rPh>/g, ''), 't')), sheets = [...book.matchAll(/<sheet\b[^>]*>/g)].map(m => m[0]).filter(t => !/hidden/i.test(attr(t, 'state')));
    for (const t of sheets) { const places = []; out.push({ name: attr(t, 'name'), rows: sheetRows(await get(at.get(attr(t, 'r:id')) || ''), { shared, days, from, places }), at: places }); }
    return out;
  }
  async function bookText(get) { const sheets = await bookRows(get); return sheets.map(x => ({ name: x.name, words: tableText(x.rows) })).filter(x => x.words).map(x => (sheets.length > 1 ? '## ' + x.name + '\n\n' : '') + x.words).join('\n\n'); }
  // The rows of a table written as text, its cells kept apart by the mark that stands most often in its first line (a comma, a semicolon or a tab). A cell in quotation marks may hold that mark, a line break,
  // and a quotation mark written twice. An empty row is left out; `places` as for a sheet
  function csvRows(text, places = []) {
    const t = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), first = t.slice(0, 20000).replace(/"[^"]*"/g, '').split('\n').find(l => l.trim()) || '', mark = [',', ';', '\t'].map(m => [m, first.split(m).length]).sort((a, b) => b[1] - a[1])[0][0], out = [[]]; let at = '', inside = false;
    for (let i = 0; i < t.length; i++) { const c = t[i];
      if (inside) { if (c !== '"') at += c; else if (t[i + 1] === '"') { at += '"'; i++; } else inside = false; }
      else if (c === '"' && !at.trim()) { inside = true; at = ''; } else if (c === mark || c === '\n') { out[out.length - 1].push(at.trim()); at = ''; if (c === '\n') out.push([]); } else at += c; }
    out[out.length - 1].push(at.trim()); return out.filter((r, i) => r.some(Boolean) && places.push(i + 1));
  }

  /* ---------- a presentation: ppt/presentation.xml and its slides ---------- */
  function slideText(xml) {
    const out = [], said = x => String(x).split(/<a:p(?=[ >])/).slice(1).map(p => { let t = ''; for (const m of p.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>|<a:br\b/g)) t += m[1] === undefined ? '\n' : unent(m[1]); return t.trim(); }).filter(Boolean); let title = '';
    for (const [box] of String(xml).matchAll(/<p:sp[ >][\s\S]*?<\/p:sp>|<a:tbl[ >][\s\S]*?<\/a:tbl>/g)) {
      if (box.startsWith('<a:tbl')) { out.push(tableText([...box.matchAll(/<a:tr[ >][\s\S]*?<\/a:tr>/g)].map(r => [...r[0].matchAll(/<a:tc[ >][\s\S]*?<\/a:tc>/g)].map(c => said(c[0]).join(' '))))); continue; }
      const as = attr((/<p:ph\b[^>]*>/.exec(box) || [''])[0], 'type'), words = said(box); if (/^(sldNum|dt|ftr)$/.test(as)) continue;      // (the number of the slide, the day and the footer are said on every one)
      if (/^(title|ctrTitle)$/.test(as) && !title) title = words.join(' ').replace(/\s+/g, ' '); else out.push(words.join('\n'));
    }
    return [title && '## ' + title, ...out].filter(Boolean).join('\n\n');
  }
  async function showText(get) {
    const show = await get('ppt/presentation.xml'), at = leads(await get('ppt/_rels/presentation.xml.rels'), 'ppt/'), out = [];
    for (const m of ((/<p:sldIdLst>([\s\S]*?)<\/p:sldIdLst>/.exec(show) || [])[1] || '').matchAll(/<p:sldId\b[^>]*>/g)) { const xml = await get(at.get(attr(m[0], 'r:id')) || ''); if (!/<p:sld\b[^>]*\sshow="(?:0|false)"/.test(xml)) out.push(slideText(xml)); }
    return out.filter(Boolean).join('\n\n');
  }

  /* ---------- a PDF ---------- */
  const latin = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return s; };
  async function inflate(u8) {
    if (typeof DecompressionStream === 'undefined') throw Object.assign(new Error('this browser cannot unpack'), { code: 'inflate' });
    return whole(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), { left: MOST.inflated });
  }
  // bytes written as letters, five letters for four bytes (ASCII85) or two for one (hex)
  function a85(u8) {
    const out = []; let n = 0, v = 0;
    for (let i = 0; i < u8.length; i++) { const c = u8[i];
      if (c === 126) break;                                  // ~> ends it
      if (c === 122 && !n) { out.push(0, 0, 0, 0); continue; }
      if (c < 33 || c > 117) continue;
      v = v * 85 + (c - 33); if (++n === 5) { out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); n = 0; v = 0; } }
    if (n > 1) { for (let k = n; k < 5; k++) v = v * 85 + 84; const b = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]; for (let k = 0; k < n - 1; k++) out.push(b[k]); }
    return Uint8Array.from(out);
  }
  const ahex = u8 => { const h = latin(u8).split('>')[0].replace(/[^0-9A-Fa-f]/g, ''), out = new Uint8Array(Math.ceil(h.length / 2)); for (let k = 0; k < out.length; k++) out[k] = parseInt((h + '0').slice(2 * k, 2 * k + 2), 16); return out; };
  // the letters Windows gives the codes a PDF's own standard table leaves to it
  const WIN = { 128: '€', 130: '‚', 131: 'ƒ', 132: '„', 133: '…', 134: '†', 135: '‡', 136: 'ˆ', 137: '‰', 138: 'Š', 139: '‹', 140: 'Œ', 142: 'Ž', 145: '‘', 146: '’', 147: '“', 148: '”', 149: '•', 150: '–', 151: '—', 152: '˜', 153: '™', 154: 'š', 155: '›', 156: 'œ', 158: 'ž', 159: 'Ÿ' };
  // The value a dictionary gives a key, as it is written: a reference, a dictionary, a list, a name or a number.
  function val(d, key) {
    const m = new RegExp('/' + key + '(?![A-Za-z0-9])\\s*').exec(d); if (!m) return '';
    const i = m.index + m[0].length;
    if (d.startsWith('<<', i)) { let depth = 0, j = i; for (; j < d.length; j++) { if (d.startsWith('<<', j)) { depth++; j++; } else if (d.startsWith('>>', j)) { depth--; j++; if (!depth) break; } } return d.slice(i, j + 1); }
    if (d[i] === '[') { let depth = 0, j = i; for (; j < d.length; j++) { if (d[j] === '[') depth++; else if (d[j] === ']') { depth--; if (!depth) break; } } return d.slice(i, j + 1); }
    const r = /^(\d+\s+\d+\s+R|\/[^\s/<>[\]()]+|[-+.\d]+)/.exec(d.slice(i, i + 80));
    return r ? r[1] : '';
  }
  const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
  // A font's table from codes to letters (a ToUnicode CMap): Map code -> letters; `f.two` when a code is two bytes.
  function cmap(t, f) {
    const map = new Map(), hex = h => { h = h.replace(/\s+/g, ''); if (h.length <= 2) return h ? String.fromCharCode(parseInt(h, 16)) : ''; let out = ''; for (let i = 0; i + 4 <= h.length; i += 4) out += String.fromCharCode(parseInt(h.slice(i, i + 4), 16)); return out; };
    const cs = /begincodespacerange\s*<([0-9A-Fa-f]+)>/.exec(t); if (cs) f.two = cs[1].length >= 4;
    for (const b of t.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const p of b[1].matchAll(/<([0-9A-Fa-f\s]+)>\s*<([0-9A-Fa-f\s]*)>/g)) map.set(parseInt(p[1].replace(/\s+/g, ''), 16), hex(p[2]));
    for (const b of t.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const p of b[1].matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f\s]*)>|\[([^\]]*)\])/g)) {
      const a = parseInt(p[1], 16), z = Math.min(parseInt(p[2], 16), a + 65535);
      if (p[4] !== undefined) { const list = [...p[4].matchAll(/<([0-9A-Fa-f\s]*)>/g)].map(x => hex(x[1])); for (let c = a; c <= z && c - a < list.length; c++) map.set(c, list[c - a]); }
      else { const base = hex(p[3]); if (!base) continue; const head = base.slice(0, -1), last = base.charCodeAt(base.length - 1); for (let c = a; c <= z; c++) map.set(c, head + String.fromCharCode(last + (c - a))); }
    }
    return map.size ? map : null;
  }
  // { text, pages, why }: why is 'locked' (a password), 'scan' (pages, and no words to read), 'none' (no page found)
  async function pdfText(u8) {
    const s = latin(u8);
    if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(s) || /\/Encrypt\s*<</.test(s)) return { text: '', pages: 0, why: 'locked' };
    // every object, wherever the file's own index says it is: the last one written under a number stands
    const objs = new Map(), re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
    while ((m = re.exec(s))) {
      const num = Number(m[1]), from = re.lastIndex, st = s.indexOf('stream', from), eo = s.indexOf('endobj', from);
      if (eo < 0 && st < 0) break;
      if (st >= 0 && (eo < 0 || st < eo)) {
        const dict = s.slice(from, st); let at = st + 6; if (s[at] === '\r') at++; if (s[at] === '\n') at++;
        const len = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict); let end = len ? at + Number(len[1]) : -1;
        if (end < 0 || end > s.length || !/^\s*endstream/.test(s.slice(end, end + 16))) { end = s.indexOf('endstream', at); if (end < 0) break; if (s[end - 1] === '\n') end--; if (s[end - 1] === '\r') end--; }
        objs.set(num, { dict, at, end }); re.lastIndex = end;
      } else { objs.set(num, { dict: s.slice(from, eo) }); re.lastIndex = eo + 6; }
    }
    const data = async o => {
      const f = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(o.dict), names = f ? f[1].match(/\/\w+/g) || [] : [];
      if (!names.length) return u8.subarray(o.at, o.end);
      if (/\/Predictor\s+(?!1\b)\d+/.test(o.dict)) return null;
      let d = u8.subarray(o.at, o.end);
      for (const name of names) { if (name === '/FlateDecode' || name === '/Fl') d = await inflate(d); else if (name === '/ASCII85Decode' || name === '/A85') d = a85(d); else if (name === '/ASCIIHexDecode' || name === '/AHx') d = ahex(d); else return null; }
      return d;
    };
    for (const o of [...objs.values()]) if (o.at && /\/Type\s*\/ObjStm\b/.test(o.dict)) {
      const d = await data(o).catch(() => null); if (!d) continue;
      const t = latin(d), n = Number((/\/N\s+(\d+)/.exec(o.dict) || [])[1]) || 0, first = Number((/\/First\s+(\d+)/.exec(o.dict) || [])[1]) || 0, head = t.slice(0, first).trim().split(/\s+/).map(Number);
      for (let i = 0; i < n; i++) { const id = head[2 * i], off = head[2 * i + 1], next = i + 1 < n ? head[2 * i + 3] : t.length - first; if (Number.isFinite(id) && !objs.has(id)) objs.set(id, { dict: t.slice(first + off, first + next) }); }
    }
    const dictOf = num => (objs.get(num) || {}).dict || '', resolve = v => { const r = /^\s*(\d+)\s+\d+\s+R\s*$/.exec(v); return r ? dictOf(Number(r[1])) : v; };
    // the pages in their order: down the tree from the catalog, what a page lacks handed down from above it
    const pages = [], seen = new Set();
    const walk = (num, above, depth) => {
      if (seen.has(num) || depth > 40 || pages.length >= MOST.pages) return; seen.add(num);
      const d = dictOf(num); if (!d) return;
      const res = val(d, 'Resources') || above, kids = resolve(val(d, 'Kids'));
      if (kids) for (const k of kids.matchAll(/(\d+)\s+\d+\s+R/g)) walk(Number(k[1]), res, depth + 1);
      else if (/\/Type\s*\/Page\b/.test(d) || val(d, 'Contents')) pages.push({ d, res });
    };
    const cat = [...objs.values()].find(o => /\/Type\s*\/Catalog\b/.test(o.dict)), top = cat ? /(\d+)\s+\d+\s+R/.exec(val(cat.dict, 'Pages')) : null;
    if (top) walk(Number(top[1]), '', 0);
    if (!pages.length) for (const o of objs.values()) if (/\/Type\s*\/Page\b/.test(o.dict) && pages.length < MOST.pages) pages.push({ d: o.dict, res: val(o.dict, 'Resources') });
    if (!pages.length) return { text: '', pages: 0, why: 'none' };
    // a font: its table of letters, whether a code is two bytes, and how wide each letter is
    const fonts = new Map();
    const widths = (list, f) => { const t = resolve(list).replace(/^\s*\[|\]\s*$/g, ''), tok = t.match(/\[[^\]]*\]|[-+.\d]+/g) || [];
      for (let i = 0; i < tok.length;) { const c = Number(tok[i]); if (tok[i + 1] && tok[i + 1][0] === '[') { (tok[i + 1].match(/[-+.\d]+/g) || []).forEach((w, k) => f.w.set(c + k, Number(w))); i += 2; } else { const z = Math.min(Number(tok[i + 1]), c + 65535), w = Number(tok[i + 2]); for (let k = c; k <= z; k++) f.w.set(k, w); i += 3; } } };
    async function font(num) {
      if (fonts.has(num)) return fonts.get(num);
      const d = dictOf(num), f = { two: false, map: null, w: new Map(), dw: 500, unit: 0.001, known: false }; fonts.set(num, f);
      if (/\/Subtype\s*\/Type0\b/.test(d) || /\/Encoding\s*\/Identity-[HV]\b/.test(d)) f.two = true;
      const tu = /(\d+)\s+\d+\s+R/.exec(val(d, 'ToUnicode')), to = tu ? objs.get(Number(tu[1])) : null;
      if (to && to.at) { const raw = await data(to).catch(() => null); if (raw) f.map = cmap(latin(raw), f.two ? f : {}); }      // (the codes of a font of single letters are one byte each, whatever its table says of their range)
      const first = Number(val(d, 'FirstChar')), ws = resolve(val(d, 'Widths'));
      if (ws) { (ws.match(/[-+.\d]+/g) || []).forEach((w, k) => f.w.set((first || 0) + k, Number(w))); f.known = true; }
      if (/\/Subtype\s*\/Type3\b/.test(d)) { const fm = (val(d, 'FontMatrix').match(/[-+.\deE]+/g) || []).map(Number); if (fm[0] > 0) f.unit = fm[0]; }
      const kid = /(\d+)\s+\d+\s+R/.exec(resolve(val(d, 'DescendantFonts')));
      if (kid) { const k = dictOf(Number(kid[1])), dw = val(k, 'DW'), w = val(k, 'W'); f.dw = dw ? Number(dw) : 1000; if (w) widths(w, f); f.known = true; }
      return f;
    }
    async function fontsOf(res) {
      const out = new Map(), list = resolve(val(resolve(res), 'Font'));
      for (const e of list.matchAll(/\/([^\s/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g)) out.set(e[1], await font(Number(e[2])));
      return out;
    }
    const contentOf = async d => {      // what a page draws: its content streams, one after the other
      const refs = [...resolve(val(d, 'Contents')).matchAll(/(\d+)\s+\d+\s+R/g)].map(r => Number(r[1])), own = /(\d+)\s+\d+\s+R/.exec(val(d, 'Contents'));
      const list = own && objs.get(Number(own[1])) && objs.get(Number(own[1])).at ? [Number(own[1])] : refs; let out = '';
      for (const n of list) { const o = objs.get(n); if (!o || !o.at) continue; const raw = await data(o).catch(() => null); if (raw) out += latin(raw) + '\n'; }
      return out;
    };
    // The lines one content stream draws, added to `lines` in the order they are drawn: { y, x, end, size, t }
    async function draw(c, res, lines, ctm0, depth) {
      const F = await fontsOf(res), stack = [], saved = [];
      let f = null, size = 12, tm = [1, 0, 0, 1, 0, 0], lm = tm, ctm = ctm0, lead = 0, tc = 0, tw = 0, th = 1, cur = lines.length ? lines[lines.length - 1] : null, i = 0;
      const n = c.length, num = k => { const v = stack[stack.length - k]; return typeof v === 'number' ? v : 0; };
      const show = str => {
        if (typeof str !== 'string' || !str) return;
        let txt = '', adv = 0;
        const one = code => { const w = f && f.w.has(code) ? f.w.get(code) : f ? f.dw : 500; adv += (w * (f ? f.unit : 0.001) * size + tc + (code === 32 && !(f && f.two) ? tw : 0)) * th; };
        if (f && f.two) for (let k = 0; k + 1 < str.length; k += 2) { const code = (str.charCodeAt(k) << 8) | str.charCodeAt(k + 1); txt += f.map ? f.map.get(code) || '' : ''; one(code); }
        else for (let k = 0; k < str.length; k++) { const code = str.charCodeAt(k); txt += f && f.map && f.map.has(code) ? f.map.get(code) : code < 32 ? '' : WIN[code] || String.fromCharCode(code); one(code); }
        txt = txt.replace(/[\uF0B7\uF0A7\uF06E\uF0D8]/g, '•').replace(/[\uE000-\uF8FF]/g, '');      // what a symbol font draws as a bullet; no other private letter says anything
        const at = mul(tm, ctm), scale = Math.sqrt(Math.abs(at[0] * at[3] - at[1] * at[2])) || 1, em = size * scale;
        tm = mul([1, 0, 0, 1, adv, 0], tm);
        const end = mul(tm, ctm)[4];
        if (!txt) return;
        if (!cur || Math.abs(cur.y - at[5]) > Math.max(0.5, Math.min(cur.size, em) * 0.5)) { if (!txt.trim()) return; cur = { y: at[5], x: at[4], end, size: em, t: txt }; lines.push(cur); return; }
        const gap = at[4] - cur.end;
        if ((gap > em * (f && f.known ? 0.17 : 0.45) || gap < -em * 3) && !/\s$/.test(cur.t) && !/^\s/.test(txt)) cur.t += ' ';
        cur.t += txt; cur.end = end; if (em > cur.size) cur.size = em;
      };
      const down = (x, y) => { lm = mul([1, 0, 0, 1, x, y], lm); tm = lm; };
      while (i < n && lines.length < 200000) {
        const ch = c[i];
        if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t' || ch === '\f' || ch === '\0') { i++; continue; }
        if (ch === '%') { while (i < n && c[i] !== '\n' && c[i] !== '\r') i++; continue; }
        if (ch === '(') {                                    // a string: brackets inside it pair up, a backslash names what follows
          let depthS = 1, out = ''; i++;
          while (i < n && depthS) { const d = c[i];
            if (d === '\\') { const e = c[i + 1]; i += 2;
              if (e === 'n') out += '\n'; else if (e === 'r') out += '\r'; else if (e === 't') out += '\t'; else if (e === 'b') out += '\b'; else if (e === 'f') out += '\f';
              else if (e >= '0' && e <= '7') { let o = e; while (o.length < 3 && c[i] >= '0' && c[i] <= '7') o += c[i++]; out += String.fromCharCode(parseInt(o, 8) & 255); }
              else if (e === '\r') { if (c[i] === '\n') i++; } else if (e !== '\n') out += e;
              continue; }
            if (d === '(') depthS++; else if (d === ')') { depthS--; if (!depthS) { i++; break; } }
            out += d; i++; }
          stack.push(out); continue; }
        if (ch === '<') {
          if (c[i + 1] === '<') { let d2 = 0; for (; i < n; i++) { if (c[i] === '<' && c[i + 1] === '<') { d2++; i++; } else if (c[i] === '>' && c[i + 1] === '>') { d2--; i++; if (!d2) { i++; break; } } } stack.push(null); continue; }
          const z = c.indexOf('>', i); if (z < 0) break; let h = c.slice(i + 1, z).replace(/[^0-9A-Fa-f]/g, ''); if (h.length % 2) h += '0';
          let out = ''; for (let k = 0; k < h.length; k += 2) out += String.fromCharCode(parseInt(h.slice(k, k + 2), 16)); stack.push(out); i = z + 1; continue; }
        if (ch === '[') { stack.push('['); i++; continue; }
        if (ch === ']') { const at = stack.lastIndexOf('['), list = at < 0 ? [] : stack.splice(at).slice(1); stack.push({ list }); i++; continue; }
        if (ch === '/') { let z = i + 1; while (z < n && !/[\s/<>[\]()%]/.test(c[z])) z++; stack.push({ name: c.slice(i + 1, z) }); i = z; continue; }
        if ((ch >= '0' && ch <= '9') || ch === '-' || ch === '+' || ch === '.') { let z = i + 1; while (z < n && ((c[z] >= '0' && c[z] <= '9') || c[z] === '.' || c[z] === '-')) z++; stack.push(parseFloat(c.slice(i, z)) || 0); i = z; continue; }
        let z = i; while (z < n && !/[\s/<>[\]()%]/.test(c[z])) z++; if (z === i) { i++; continue; }
        const op = c.slice(i, z); i = z;
        if (op === 'BT') { tm = [1, 0, 0, 1, 0, 0]; lm = tm; }
        else if (op === 'Tf') { const name = stack[stack.length - 2]; f = name && name.name !== undefined ? F.get(name.name) || null : null; size = num(1) || size; }
        else if (op === 'Td') down(num(2), num(1));
        else if (op === 'TD') { lead = -num(1); down(num(2), num(1)); }
        else if (op === 'Tm') { lm = stack.slice(-6).map(v => typeof v === 'number' ? v : 0); if (lm.length < 6) lm = [1, 0, 0, 1, 0, 0]; tm = lm; }
        else if (op === 'T*') down(0, -lead);
        else if (op === 'TL') lead = num(1);
        else if (op === 'Tc') tc = num(1);
        else if (op === 'Tw') tw = num(1);
        else if (op === 'Tz') th = (num(1) || 100) / 100;
        else if (op === 'Tj') show(stack[stack.length - 1]);
        else if (op === "'") { down(0, -lead); show(stack[stack.length - 1]); }
        else if (op === '"') { tw = num(3); tc = num(2); down(0, -lead); show(stack[stack.length - 1]); }
        else if (op === 'TJ') { const a = stack[stack.length - 1]; if (a && a.list) for (const e of a.list) { if (typeof e === 'number') tm = mul([1, 0, 0, 1, -e / 1000 * size * th, 0], tm); else show(e); } }
        else if (op === 'q') saved.push(ctm);
        else if (op === 'Q') { if (saved.length) ctm = saved.pop(); }
        else if (op === 'cm') { const mtx = stack.slice(-6); if (mtx.length === 6 && mtx.every(v => typeof v === 'number')) ctm = mul(mtx, ctm); }
        else if (op === 'Do' && depth < 4) {                 // a drawing kept apart and drawn here: when it holds text, its lines are this page's too
          const name = stack[stack.length - 1], xs = name && name.name !== undefined ? resolve(val(resolve(res), 'XObject')) : '', r = xs ? new RegExp('/' + name.name.replace(/[^A-Za-z0-9_.-]/g, '\\$&') + '\\s+(\\d+)\\s+\\d+\\s+R').exec(xs) : null, o = r ? objs.get(Number(r[1])) : null;
          if (o && o.at && /\/Subtype\s*\/Form\b/.test(o.dict)) { const raw = await data(o).catch(() => null);
            if (raw) { const mtx = (val(o.dict, 'Matrix').match(/[-+.\deE]+/g) || []).map(Number); await draw(latin(raw), val(o.dict, 'Resources') || res, lines, mtx.length === 6 ? mul(mtx, ctm) : ctm, depth + 1); cur = lines.length ? lines[lines.length - 1] : null; } } }
        else if (op === 'ID') { const e = c.slice(i).search(/\sEI(?=\s|$)/); i = e < 0 ? n : i + e + 3; }      // a picture written inside the page: past it
        stack.length = 0;
      }
    }
    // lines as paragraphs: a line that lies further below than the page's usual step opens a new one, and so does a larger letter
    const said = lines => {
      const steps = []; for (let k = 1; k < lines.length; k++) { const dy = Math.abs(lines[k].y - lines[k - 1].y); if (dy > 0 && dy < lines[k].size * 3) steps.push(dy); }
      steps.sort((a, b) => a - b); const usual = steps.length ? steps[Math.floor(steps.length / 5)] : 0; let out = '';      // (the step most lines take is among the smallest: a paragraph's own lines lie closest)
      lines.forEach((l, k) => { const t = l.t.replace(/[ \t]+/g, ' ').trim(); if (!t) return; const p = lines[k - 1];
        if (!out) { out = t; return; }
        const dy = p ? Math.abs(l.y - p.y) : 0, apart = !p || !usual || dy > usual * 1.35 || Math.abs(l.size - p.size) > p.size * 0.12;
        if (apart) out += '\n\n' + t; else if (/[A-Za-zÀ-ÿ]-$/.test(out) && /^[a-zà-ÿ]/.test(t)) out = out.slice(0, -1) + t; else out += ' ' + t; });
      return out;
    };
    const texts = [];
    for (const p of pages) { const lines = []; try { await draw(await contentOf(p.d), p.res, lines, [1, 0, 0, 1, 0, 0], 0); } catch (e) { if (e && e.code === 'inflate') throw e; } const t = said(lines); if (t) texts.push(t); }
    const text = texts.join('\n\n');
    if (text.replace(/\s+/g, '').length < 20 || wordy(text) < 0.7) return { text: '', pages: pages.length, why: 'scan' };
    return { text, pages: pages.length, why: '' };
  }

  /* ---------- a file that holds a table ---------- */
  // { sheets: [{ name, rows, at }], why }: the sheets of an Excel file, or the one table of a file of text; `at` is the number each row has there. `why` as read says it, and 'empty' where no row holds anything
  async function tables(file, lib) {
    if (file.size > MOST.file) return { sheets: [], why: 'large' }; const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (head[0] === 0xD0 && head[1] === 0xCF) return { sheets: [], why: 'olddoc' };
    if (head[0] === 0x50 && head[1] === 0x4B) {
      const list = new Map((await lib.zipList(file).catch(() => [])).map(e => [e.name, e])), had = { left: MOST.inflated }, get = async name => { const e = list.get(name); return e ? bytesText(await whole((await lib.zipStream(file, e)).getReader(), had)) : ''; }; if (!list.has('xl/workbook.xml')) return { sheets: [], why: 'kind' };
      try { const sheets = (await bookRows(get)).map(x => ({ ...x, rows: x.rows.map(r => Array.from(r, c => c || '')) })).filter(x => x.rows.length); return { sheets, why: sheets.length ? '' : 'empty' }; } catch (e) { if (e && e.code === 'large') return { sheets: [], why: 'large' }; throw e; } }
    const u8 = new Uint8Array(await file.arrayBuffer()); if (!looksText(u8)) return { sheets: [], why: 'kind' }; const at = [], rows = csvRows(bytesText(u8), at); return { sheets: rows.length ? [{ name: '', rows, at }] : [], why: rows.length ? '' : 'empty' };
  }

  /* ---------- one file ---------- */
  // { kind, title, text, pages, why }. `lib` is My Data's reader (apps/7663199.browser.js): a .zip opened where it lies, tags as lines.
  // why: 'large', 'kind' (not a file this reads), 'olddoc' (.doc, .xls, .ppt), 'locked', 'scan', 'none', 'empty'
  async function read(file, lib) {
    const name = String(file.name || ''), title = name.replace(/\.[A-Za-z0-9]{1,8}$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, MOST.title), ext = ((/\.([A-Za-z0-9]{1,8})$/.exec(name) || [])[1] || '').toLowerCase();
    if (file.size > MOST.file) return { kind: '', title, text: '', why: 'large' };
    const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer()), at = latin(head).indexOf('%PDF-');
    const done = (kind, text, more) => ({ kind, title, pages: 0, why: String(text || '').trim() ? '' : 'empty', ...more, text: lib.tidy(text) });
    if (at >= 0 && at < 1000) { const r = await pdfText(new Uint8Array(await file.arrayBuffer())); return { kind: 'pdf', title, text: lib.tidy(r.text), pages: r.pages, why: r.why }; }
    if (head[0] === 0x50 && head[1] === 0x4B) {
      const list = new Map((await lib.zipList(file).catch(() => [])).map(e => [e.name, e])), had = { left: MOST.inflated }, get = async name => { const e = list.get(name); return e ? bytesText(await whole((await lib.zipStream(file, e)).getReader(), had)) : ''; };
      const as = [['word/document.xml', 'docx', async () => docxText(await get('word/document.xml'))], ['xl/workbook.xml', 'xlsx', () => bookText(get)], ['ppt/presentation.xml', 'pptx', () => showText(get)]].find(([name]) => list.has(name)); if (!as) return { kind: '', title, text: '', why: 'kind' };
      try { return done(as[1], await as[2]()); } catch (e) { if (e && e.code === 'large') return { kind: as[1], title, text: '', why: 'large' }; throw e; }
    }
    if (head[0] === 0xD0 && head[1] === 0xCF) return { kind: '', title, text: '', why: 'olddoc' };
    const u8 = new Uint8Array(await file.arrayBuffer());
    if (!looksText(u8)) return { kind: '', title, text: '', why: 'kind' };
    const t = bytesText(u8);
    if (ext === 'html' || ext === 'htm' || /^\s*<(!doctype html|html)\b/i.test(t.slice(0, 400))) { const d = htmlDoc(t, lib.plain); return done('html', d.text, d.title ? { title: d.title } : {}); }
    return done('text', t);
  }
  // A document's words as its parts: none longer than a part holds, cut where a paragraph ends. { parts, over } (over: how many more there were)
  function partsOf(text, lib) { const all = lib.pieces(text, MOST.each); return { parts: all.slice(0, MOST.parts), over: Math.max(0, all.length - MOST.parts) }; }

  return { MOST, bytesText, looksText, wordy, unent, htmlDoc, docxText, dayLooks, sheetRows, bookRows, csvRows, tables, tableText, slideText, cmap, val, pdfText, read, partsOf };
});
