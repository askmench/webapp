  /* ---------- a table as a file of a spreadsheet ----------
     What the button of page/astable.js does, wherever it stands. Its window has a tick for every column. The file holds all the lines the list has as it is narrowed now, and not only those read so far, a tab for each table;
     Excel, Numbers and Google Sheets open it (.xlsx). It is made here, in the browser: nothing is sent, and nothing is kept.

     What a column says of a line is words, a number, a list of words, { v, cur } for money, { v, share: 1 } for a share of one, { day: '2027-01-14' } for a day, { at } for a moment, or nothing. A table that stands on the page is
     read from its words, as its reader has them: "CA$1,204.50" is money there too, and "73%" a share. So a number adds up, a day sorts, and what begins like a formula stays words */
  const sf = { offers: [] };
  // how numbers are written for this reader: the sign before the cents, and the one between the thousands
  const SF_SIGNS = (() => { const p = Object.fromEntries(new Intl.NumberFormat().formatToParts(-1234567.8).map(x => [x.type, x.value])); return { dot: p.decimal || '.', group: p.group || ',' }; })();
  const SF_MONEY = '[A-Z]{0,3}[$€£¥₹₩₪₫฿₱]|[A-Z]{3}', SF_SAID = new RegExp('^([-−–]?)\\s*(' + SF_MONEY + ')?\\s*([-−–]?)(\\d[\\d.,’\'\\s]*?)\\s*(%|' + SF_MONEY + ')?$');
  function sfValue(said) {
    const s = String(said).trim(), m = SF_SAID.exec(s); if (!m) return s;
    const [whole, cents, more] = m[4].split(SF_SIGNS.dot), parts = whole.split(/\s/.test(SF_SIGNS.group) ? /\s/ : SF_SIGNS.group), digits = parts.join('');
    if (more !== undefined || !/^\d+$/.test(digits) || (cents !== undefined && !/^\d+$/.test(cents)) || parts.some((x, i) => parts.length > 1 && (i ? x.length !== 3 : x.length > 3))) return s;
    if ((digits.length > 1 && digits[0] === '0') || digits.length > (parts.length > 1 ? 15 : 9)) return s;      // a code or a phone number, and no amount
    const v = Number(digits + '.' + (cents || 0)) * (m[1] || m[3] ? -1 : 1), cur = m[2] || (m[5] !== '%' && m[5]); return m[5] === '%' ? { v: v / 100, share: 1 } : cur ? { v, cur } : v;
  }
  // the words of a cell, as they are read: what was chosen of a menu and not its choices, a tick where one is set, and nothing that only decorates
  function sfWords(el) {
    const c = el.cloneNode(true), live = [...el.querySelectorAll('select, input, textarea')], out = [...c.querySelectorAll('*')].filter(((its, k) => () => getComputedStyle(its[k++]).display === 'none')(el.querySelectorAll('*'), 0));      // (what is said twice, in full and in short, is read as it shows)
    c.querySelectorAll('select, input, textarea').forEach((x, i) => { const l = live[i]; x.replaceWith(l.tagName === 'SELECT' ? (l.selectedOptions[0] || {}).textContent || '' : ['checkbox', 'radio'].includes(l.type) ? (l.checked ? '✓' : '') : l.value || ''); });
    for (const x of [...out, ...c.querySelectorAll('svg, script, style, .vh, [aria-hidden="true"]')]) x.remove(); for (const x of c.querySelectorAll('button')) if (!/[\p{L}\d]/u.test(x.textContent)) x.remove();
    for (const x of c.querySelectorAll('*')) x.before(['BR', 'P', 'DIV', 'LI', 'TR', 'H3', 'H4'].includes(x.tagName) ? '\n' : ' ');
    return c.textContent.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n+/g, '\n').trim();
  }
  // a table that stands on the page: its columns by what stands over them, and its lines. A cell that reaches over several columns or lines says its words once, and a heading says them over each
  function sfTable(t) {
    const grid = [], rows = [...t.rows].filter(r => r.closest('table') === t && !r.hidden), heads = [...t.tHead.rows].filter(r => !r.hidden).length;
    rows.forEach((r, y) => { let x = 0; const line = grid[y] || (grid[y] = []); for (const c of r.cells) { while (line[x] !== undefined) x++; const says = sfWords(c) || (y < heads && c.querySelector && (c.querySelector('.vh') || {}).textContent) || ''; for (let j = 0; j < c.rowSpan; j++) for (let i = 0; i < c.colSpan; i++) (grid[y + j] || (grid[y + j] = []))[x + i] = y < heads || !(i || j) ? says : ''; x += c.colSpan; } });
    const wide = Math.max(...grid.map(l => l.length)), body = grid.slice(heads, rows.length).filter(l => l.filter(Boolean).length > 1 || wide < 3);      // (a line of one cell parts the table, and is none of it)
    const near = t.closest('details, section, .utw') || t, over = (t.caption || near.querySelector('summary, h2, h3') || (near.previousElementSibling && /^H[2-4]$/.test(near.previousElementSibling.tagName) && near.previousElementSibling) || {}).textContent || '';
    return { name: over.replace(/\s+/g, ' ').trim(), n: body.length, rows: async () => body, cols: Array.from({ length: wide }, (_, x) => [[...new Set(grid.slice(0, heads).map(l => l[x]).filter(Boolean))].join(' ').replace(/\n/g, ' ').replace(/ [↑↓]$/, ''), l => sfValue(l[x] || ''), x])
      .filter(([name, , x]) => name ? body.some(l => l[x]) || !/^\W*$/.test(name) : body.some(l => l[x])) };
  }
  // the rest of a list that goes on by itself: its button is pressed until there is none
  async function sfAll(say) {
    for (let i = 0; i < 2000; i++) { const b = document.querySelector('#main ' + AUTO_MORE.split(',').join(', #main ') + ', #main [data-more]'); if (!b) return; const was = b.outerHTML; if (!b.disabled) b.click(); say(); for (let t = 0; t < 150 && b.isConnected && (b.disabled || b.outerHTML === was); t++) await new Promise(done => setTimeout(done, 100)); if (b.isConnected && b.outerHTML === was && !b.disabled) return; }
  }

  // the grid of a sheet, or of the Editor of Listings: the lines and the columns it shows
  asTable.sheet = asTable.listingeditor = () => !gr.on || !gr.rows.length || !$('edbox') ? [] : [{ name: gr.on.words.title(), rows: async () => gr.rows, cols: [[gr.on.words.title(), r => gr.on.t(r)], ...gr.cols.map(i => { const c = gr.all[i]; return [c.name, r => { const v = gr.on.is(r, i); return c.is === 'marks' ? (v ? '✓' : '') : v === '' ? '' : c.is === 'date' ? { day: String(v) } : ['number', 'whole'].includes(c.is) && Number.isFinite(Number(v)) ? Number(v) : v; }]; })] }];

  /* ---------- the window ---------- */
  function sfOpen() {
    const app = (APP_VIEWS[route()[0]] && W(APP_VIEWS[route()[0]])) || SITE.name, offers = fileOffers().map(x => (x.nodeType ? { ...sfTable(x), el: x } : x)).filter(x => x.cols.length); if (!offers.length) return; sf.offers = offers; sf.app = app;
    const one = (x, i) => '<section class="sfone">' + (offers.length > 1 ? '<h3><label><input type="checkbox" data-sfall="' + i + '" checked> ' + esc(x.name || app) + '</label>' + (x.n !== undefined ? ' <small>' + (x.n === 1 ? Hx('Say1Line0wwn', "1 line") : Hx('SayLines26qc', "{} lines", n(x.n))) + '</small>' : '') + '</h3>' : '')
      + '<div class="sapticks">' + x.cols.map(([name], k) => '<label class="saptick"><input type="checkbox" name="c' + i + '" value="' + k + '"' + (name || !k ? ' checked' : '') + '><span>' + (esc(name) || '<span class="dim">' + Hx('SayWithoutAName', "Without a name") + '</span>') + '</span></label>').join('') + '</div></section>';
    dialog(Tx('SaySaveAsASpreadsheet', "Save as a spreadsheet"), icon('download'), '<p class="hint">' + Hx('SayEverythingTheListHoldsAsItIsFilteredNowWithT1en2', "Everything the list holds as it is filtered now, with the columns you tick. Excel, Numbers and {Google} Sheets open the file.") + '</p>' + offers.map(one).join('') + dlgEnd(Tx('SaySave', "Save")), { save: 'astable' });
  }
  saves.astable = async (form, f) => {
    const picked = sf.offers.map((x, i) => ({ x, cols: f.getAll('c' + i).map(k => x.cols[k]) })).filter(p => p.cols.length); if (!picked.length) return Tx('SayLeaveAtLeastOneColumn4o86', "Leave at least one column.");
    const button = form.querySelector('[type=submit]'), say = () => { button.textContent = Tx('SayReadingAllOfIt0gaf', "Reading all of it…"); }, name = sf.app; say();
    if (picked.some(p => p.x.el && p.x.el.isConnected)) { await sfAll(say); for (const p of picked) if (p.x.el && p.x.el.isConnected) { const now = sfTable(p.x.el), want = new Set(p.cols.map(c => c[2])); p.x = now; p.cols = now.cols.filter(c => want.has(c[2])); } }
    const sheets = []; for (const { x, cols } of picked) { const lines = await x.rows(say); if (!lines) return Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); sheets.push({ name: x.name || name, cols: cols.map(c => c[0]), rows: lines.map(l => cols.map(c => c[1](l))) }); }
    await sfSave(name, sheets); $('dlg').close(); const many = sheets.reduce((a, s) => a + s.rows.length, 0); toast(many === 1 ? Tx('Say1LineSaved1ajk', "1 line saved") : Tx('SayLinesSaved1wdq', "{} lines saved", n(many)));
  };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-astable]')) sfOpen(); });
  // a chart in the words of an intent (markChart, page/markdown.js): all of it at once, called by the words it stands under
  document.addEventListener('click', async e => { const b = e.target.closest && e.target.closest('[data-mkfile]'); if (!b) return; const t = sfTable(b.closest('.mkchart').querySelector('table')), name = ((b.closest('.text, article') || b).innerText || '').trim().split('\n')[0].slice(0, 60) || SITE.name, lines = await t.rows(); await sfSave(name, [{ name, cols: t.cols.map(c => c[0]), rows: lines.map(l => t.cols.map(c => c[1](l))) }]); });
  document.addEventListener('change', e => { const all = e.target.closest && e.target.closest('[data-sfall]'); if (all) for (const x of all.closest('form').querySelectorAll('[name="c' + all.dataset.sfall + '"]')) x.checked = all.checked; });

  /* ---------- the file ---------- */
  // Everything a server sends a page at a time, several pages at once: the first says how many lines there are (`total`). null where one of them did not come
  async function everyLine(url, say, of = r => r.rows) {
    const read = async skip => { for (let i = 0; i < 60; i++) { const r = await ask(url(skip)); if (!r || !r.loading) return r && r.ok && of(r) ? r : null; await new Promise(done => setTimeout(done, 1200)); } return null; };
    const first = await read(0); if (!first) return null; const each = of(first).length, got = new Map([[0, of(first)]]), left = []; if (first.more && each) for (let at = each; at < first.total; at += each) left.push(at);
    await Promise.all(Array.from({ length: 6 }, async () => { while (left.length) { const at = left.shift(), r = await read(at); if (!r) { got.set(at, null); left.length = 0; } else got.set(at, of(r)); if (say) say(); } }));
    return [...got.values()].includes(null) ? null : [...got].sort((a, b) => a[0] - b[0]).flatMap(x => x[1]);
  }
  async function sfSave(name, sheets) {
    const a = document.createElement('a'), u = URL.createObjectURL(await sfBook(sheets)); a.href = u; a.download = name.replace(/[\\/:*?"<>|]/g, '') + ' ' + dayOf(new Date()) + '.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  const sfText = s => esc(String(s)).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ''), sfAt = i => (i > 25 ? sfAt(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
  // sheets: [{ name, cols: [what each is called], rows: [[what it says, …], …] }]
  async function sfBook(sheets) {
    const looks = new Map(), look = code => { if (!looks.has(code)) looks.set(code, 3 + looks.size); return looks.get(code); }, called = new Set(), HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', NS = 'http://schemas.openxmlformats.org/', REL = NS + 'officeDocument/2006/relationships';
    const since = (y, m, d, h = 0, min = 0) => (Date.UTC(y, m - 1, d, h, min) - Date.UTC(1899, 11, 30)) / 86400000;      // how a spreadsheet counts days
    const cell = (v, at) => {
      if (v === null || v === undefined || v === '') return ''; if (Array.isArray(v)) v = v.filter(Boolean).join(', '); const num = (x, s) => '<c r="' + at + '"' + (s ? ' s="' + s + '"' : '') + '><v>' + x + '</v></c>';
      if (typeof v === 'number') return Number.isFinite(v) ? num(v) : ''; if (typeof v === 'object') {
        if (v.day) { const d = /^(\d{4})-(\d\d)-(\d\d)/.exec(v.day); return d ? num(since(+d[1], +d[2], +d[3]), look('yyyy\\-mm\\-dd')) : cell(v.day, at); }
        if (v.at) { const d = new Date(v.at); return isNaN(d) ? '' : num(since(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()), look('yyyy\\-mm\\-dd\\ hh:mm')); }
        if (v.v === null || v.v === undefined || v.v === '' || !Number.isFinite(Number(v.v))) return ''; return num(Number(v.v), v.share ? look(Math.abs(v.v * 100 % 1) > 1e-9 ? '0.0%' : '0%') : look(v.cur ? '"' + String(v.cur).replace(/"/g, '') + (/[A-Z]$/.test(v.cur) ? ' ' : '') + '"#,##0.00' : '#,##0.00')); }
      return '<c r="' + at + '" t="inlineStr" s="2"><is><t xml:space="preserve">' + sfText(String(v).slice(0, 32000)) + '</t></is></c>'; };
    const long = v => v === null || v === undefined ? 0 : typeof v === 'object' && !Array.isArray(v) ? 12 : Math.max(...String(v).split('\n').map(x => x.length));
    const files = sheets.map(s => { const to = sfAt(s.cols.length - 1), wide = s.cols.map((c, i) => Math.min(60, Math.max(8, c.length + 3, ...s.rows.slice(0, 500).map(r => long(r[i]) + 1))));
      return HEAD + '<worksheet xmlns="' + NS + 'spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + wide.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>'
        + [s.cols.map((c, i) => '<c r="' + sfAt(i) + '1" t="inlineStr" s="1"><is><t>' + sfText(c) + '</t></is></c>').join(''), ...s.rows.map((r, y) => r.map((v, i) => cell(v, sfAt(i) + (y + 2))).join(''))].map((l, y) => '<row r="' + (y + 1) + '">' + l + '</row>').join('') + '</sheetData><autoFilter ref="A1:' + to + (s.rows.length + 1) + '"/></worksheet>'; });
    const tabs = sheets.map(s => { const base = s.name.replace(/[[\]:*?/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || SITE.name; let k = base; for (let i = 2; called.has(low(k)); i++) k = base + ' ' + i; called.add(low(k)); return k; }), codes = [...looks.keys()];
    return sfZip([['[Content_Types].xml', HEAD + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + files.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>'],
      ['_rels/.rels', HEAD + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', HEAD + '<workbook xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + REL + '"><sheets>' + tabs.map((t, i) => '<sheet name="' + sfText(t) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', HEAD + '<Relationships xmlns="' + NS + 'package/2006/relationships">' + files.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + REL + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (files.length + 1) + '" Type="' + REL + '/styles" Target="styles.xml"/></Relationships>'],
      // the looks: words as they come, a heading in bold, words that go on over several lines, then the kinds of numbers
      ['xl/styles.xml', HEAD + '<styleSheet xmlns="' + NS + 'spreadsheetml/2006/main">' + (codes.length ? '<numFmts count="' + codes.length + '">' + codes.map((c, i) => '<numFmt numFmtId="' + (164 + i) + '" formatCode="' + sfText(c) + '"/>').join('') + '</numFmts>' : '') + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + (3 + codes.length) + '"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' + codes.map((_, i) => '<xf numFmtId="' + (164 + i) + '" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>').join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
      ...files.map((x, i) => ['xl/worksheets/sheet' + (i + 1) + '.xml', x])]);
  }
  // such a file is a .zip of these parts, each made small where the browser can
  const SF_CRC = Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1; return i; });
  async function sfZip(files) {
    const enc = new TextEncoder(), out = [], list = []; let at = 0; const put = b => { out.push(b); at += b.length; }, num = (...its) => { const b = []; for (const [size, v] of its) for (let k = 0; k < size; k++) b.push(Math.floor(v / 256 ** k) % 256); return Uint8Array.from(b); };
    for (const [name, text] of files) {
      const raw = enc.encode(text), small = typeof CompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()) : null, b = small || raw, called = enc.encode(name); let crc = -1; for (const x of raw) crc = SF_CRC[(crc ^ x) & 255] ^ (crc >>> 8);
      const says = [[2, 20], [2, 2048], [2, small ? 8 : 0], [2, 0], [2, 33], [4, (crc ^ -1) >>> 0], [4, b.length], [4, raw.length], [2, called.length], [2, 0]]; list.push([says, called, at]); put(num([4, 0x04034b50], ...says)); put(called); put(b);
    }
    const from = at; for (const [says, called, where] of list) { put(num([4, 0x02014b50], [2, 20], ...says, [2, 0], [2, 0], [2, 0], [4, 0], [4, where])); put(called); } put(num([4, 0x06054b50], [2, 0], [2, 0], [2, list.length], [2, list.length], [4, at - from], [4, from], [2, 0]));
    return new Blob(out, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
