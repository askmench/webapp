
  // https://mench.com/@5736771 Intent
  /* ---------- Markdown in the words of an intent ----------
     An intent is typed in Markdown, and is shown as it: **bold**, *italics*, ~~struck through~~, `code`, [words](https://…), "# headings", lists with bullets,
     numbers or boxes, > quotes, lines, tables and blocks of code. The two signs keep their own meaning: "#Name" and "-#Name" name an intent, "# Name" is a heading, and "- #Name"
     an entry of a list that names one. A table in a block of code that begins with ```chart is drawn: each number with a bar beside it. What only looks like Markdown stays as it was typed: 5*3*2, snake_case, a star that nothing closes. Nothing of it is kept: an intent is
     read again, copied and changed as it was typed. */
  const MARK_ANY = /[*_~`\\]|\]\(/, MARK_PUT = /\u0001(\d+)\u0002/g, MARK_WORD = /[\p{L}\p{N}\u0001]/u;
  const MARK_SIGNS = [['***', '<strong><em>', '</em></strong>'], ['**', '<strong>', '</strong>'], ['__', '<strong>', '</strong>'], ['~~', '<del>', '</del>'], ['*', '<em>', '</em>'], ['_', '<em>', '</em>']].map(([sign, from, to]) => {
    const c = sign[0], s = '[' + c + ']{' + sign.length + '}'; return [new RegExp('(^|[^\\p{L}\\p{N}' + c + '])' + s + '(?=[^\\s' + c + '])(.{0,1500}?[^\\s' + c + '])' + s + '(?![\\p{L}\\p{N}' + c + '])', 'gu'), from, to]; });
  // The marks of a piece that is safe for HTML already: each pair stands outside a word and around one
  const markPairs = s => MARK_SIGNS.reduce((v, [re, from, to]) => v.replace(re, (all, lead, says) => MARK_WORD.test(says) ? lead + from + says + to : all), s);
  // A line as it is shown. draw: what its references and addresses become, of a piece made safe for HTML. Code, links and what `draw` made are put aside first, so that no mark is ever looked for in them
  function markWords(line, draw) {
    if (!MARK_ANY.test(line)) return draw(esc(line));
    const held = [], hold = html => '\u0001' + (held.push(html) - 1) + '\u0002';
    let s = String(line).replace(/[\u0001\u0002]/g, '').replace(/(`+)([^`]|[^`].*?[^`])\1(?!`)/g, (all, sign, says) => hold('<code class="mkc">' + esc(says.trim() || says) + '</code>'))
      .replace(/\\([\\`*_~[\]()#>.|-])/g, (all, c) => hold(esc(c)))
      .replace(/!?\[([^\][\n]{1,400})\]\(((?:https?:\/\/|\/(?!\/))[^\s()<>"]*(?:\([^\s()<>"]*\)[^\s()<>"]*)*)(?:[ \t]+"[^"]*")?\)/gi, (all, says, to) => hold('<a class="web" href="' + esc(to) + '"' + (to[0] === '/' ? '' : ' rel="noopener nofollow" target="_blank"') + '>' + markPairs(esc(says)) + '</a>'));
    s = markPairs(draw(esc(s)).replace(/<(a|button)\b[^>]*>[^]*?<\/\1>/g, m => hold(m)));
    for (let i = 0; i < 9 && s.includes('\u0001'); i++) s = s.replace(MARK_PUT, (all, n) => held[n] ?? '');
    return s;
  }
  // What a line is, by how it begins: { is: 'head' | 'item' | 'quote' | 'rule', … , says: its words }, or null where it is a line of words like any other. few: in a chat, where a line is somebody's own way of writing, only a list is one
  function markOf(line, few) {
    const t = line.trim(), item = /^([-*+•]|\d{1,3}[.)])[ \t]+(\S.*)$/.exec(t);
    if (!few && /^(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/.test(t)) return { is: 'rule', says: '' };
    if (item) { const box = /^\[([ xX])\][ \t]+(\S.*)$/.exec(item[2]); return { is: 'item', at: line.replace(/\t/g, '    ').search(/\S/), n: /^\d/.test(item[1]) ? parseInt(item[1], 10) : 0, box: box ? (box[1] === ' ' ? 'no' : 'yes') : '', says: box ? box[2] : item[2] }; }
    if (few) return null;
    const head = /^(#{1,6})[ \t]+(\S.*?)(?:[ \t]+#+)?$/.exec(t); if (head) return { is: 'head', deep: head[1].length, says: head[2] };
    const quote = /^>[ \t]?(.*)$/.exec(t); return quote ? { is: 'quote', says: quote[1] } : null;
  }
  const markCells = line => line.trim().replace(/^\|/, '').replace(/(^|[^\\])\|$/, '$1').split(/(?<!\\)\|/).map(x => x.trim());
  // Which rows of a text are of a block of code, and which of a table: row → { is, from, to }. A block that is opened and never closed is none (engine/mench.js reads it so too)
  function markBlocks(rows, few) {
    const of = new Map(), fences = rows.flatMap((r, i) => /^\s*(```|~~~)/.test(r) ? [i] : []), mark = (is, from, to) => { for (let i = from; i <= to; i++) of.set(i, { is, from, to }); };
    for (let i = 0; i + 1 < fences.length; i += 2) mark('code', fences[i], fences[i + 1]);
    if (!few) for (let i = 1; i < rows.length; i++) if (!of.has(i) && !of.has(i - 1) && rows[i].includes('-') && rows[i - 1].includes('|') && /^\s*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)+\|?\s*$/.test(rows[i]) && markCells(rows[i]).length === markCells(rows[i - 1]).length) {
      let to = i; while (to + 1 < rows.length && rows[to + 1].includes('|') && rows[to + 1].trim()) to++; mark('table', i - 1, to); i = to; }
    return of;
  }
  const markCode = (rows, words) => (/^\s*(?:```|~~~)chart\s*$/.test(rows[0]) && markChart(rows.slice(1, -1).filter(r => r.trim()), words)) || '<pre class="mkcode"><code>' + esc(rows.slice(1, -1).join('\n')) + '</code></pre>';
  function markTable(rows, words) {
    const side = markCells(rows[1]).map(x => /^:-+:$/.test(x) ? ' class="mid"' : /^-+:$/.test(x) ? ' class="end"' : ''), row = (r, tag) => '<tr>' + side.map((s, i) => '<' + tag + s + '>' + words(markCells(r)[i] || '') + '</' + tag + '>').join('') + '</tr>';
    return '<div class="mktable" tabindex="0"><table><thead>' + row(rows[0], 'th') + '</thead><tbody>' + rows.slice(2).map(r => row(r, 'td')).join('') + '</tbody></table></div>';
  }
  /* A chart: what each line is of, and its numbers, each with a bar. Every column has a scale of its own, since two kinds of numbers share none, and a bar under nothing grows the other way from where nothing is. '' where it is no table with a number in it.
     It is a table to whoever does not see the bars, and the button under it saves it as a spreadsheet (apps/13790.page.file.js) */
  const markNumber = s => { const t = s.replace(/[−–]/g, '-'); return /^-?\s?[^\d\s-]{0,3}\s?-?\d[\d.,' ]*\s?[^\d\s-]{0,3}$/.test(t) ? Number(t.replace(/[^\d.-]/g, '')) : NaN; };
  function markChart(rows, words) {
    if (rows.length < 3 || !/^[\s|:-]+$/.test(rows[1]) || !rows[0].includes('|')) return ''; const head = markCells(rows[0]), body = rows.slice(2).map(markCells);
    const bars = head.map((_, i) => { const v = i ? body.map(r => r[i] || '').filter(Boolean).map(markNumber) : []; if (!v.length || v.some(isNaN)) return null; const lo = Math.min(0, ...v), hi = Math.max(0, ...v); return hi > lo ? { lo, all: hi - lo } : null; }); if (!bars.some(Boolean)) return '';
    const cell = (said, i) => { const b = bars[i]; if (!b || !said) return i ? '<td' + (b ? ' class="n"' : '') + '>' + words(said) + '</td>' : '<th scope="row">' + words(said) + '</th>'; const v = markNumber(said), at = x => (x / b.all * 100).toFixed(1) + '%';
      return '<td class="n"><span><i' + (v < 0 ? ' class="under"' : '') + ' style="left:' + at(Math.min(0, v) - b.lo) + ';width:' + at(Math.abs(v)) + '"></i></span><b>' + (/^-?\d+(\.\d+)?$/.test(said) ? esc(v.toLocaleString(undefined, { maximumFractionDigits: 2 })) : words(said)) + '</b></td>'; };
    return '<figure class="mkchart"><div class="mktable" tabindex="0"><table><thead><tr>' + head.map((h, i) => '<th scope="col"' + (bars[i] ? ' class="n"' : '') + '>' + words(h) + '</th>').join('') + '</tr></thead><tbody>' + body.map(r => '<tr>' + head.map((_, i) => cell(r[i] || '', i)).join('') + '</tr>').join('') + '</tbody></table></div><button type="button" class="linkish" data-mkfile>' + icon('download') + ' ' + Hx('SaySpreadsheet', "Spreadsheet") + '</button></figure>';
  }
  // The entries of a list, one under another as far in as they were typed: [{ at, n, box, html }]
  function markList(items) {
    const draw = (from, at) => { const first = items[from], tag = first.n ? 'ol' : 'ul'; let i = from, html = '';
      while (i < items.length && items[i].at >= at && !(items[i].at === at && !!items[i].n !== !!first.n)) {
        const x = items[i++]; let inner = ''; if (i < items.length && items[i].at > at + 1) { const r = draw(i, items[i].at); inner = r.html; i = r.next; while (i < items.length && items[i].at > at + 1) { const more = draw(i, items[i].at); inner += more.html; i = more.next; } }
        html += '<li' + (x.n ? ' value="' + x.n + '"' : '') + (x.box ? ' class="box"' : '') + '>' + (x.box ? '<span class="mkbox" role="img" aria-label="' + (x.box === 'yes' ? Hx('SayTicked', "Ticked") : Hx('SayNotTicked', "Not ticked")) + '">' + (x.box === 'yes' ? icon('check') : '') + '</span>' : '') + x.html + inner + '</li>'; }
      return { html: '<' + tag + ' class="mkl">' + html + '</' + tag + '>', next: i }; };
    let html = ''; for (let i = 0; i < items.length;) { const r = draw(i, items[i].at); html += r.html; i = r.next; } return html;
  }
  const markHead = (deep, html) => { const tag = 'h' + (deep < 3 ? 3 : deep < 5 ? deep + 1 : 5); return '<' + tag + ' class="mkh' + (deep < 2 ? ' top' : '') + '">' + html + '</' + tag + '>'; };
  const markless = title => String(title).replace(/^\s*#{1,6}[ \t]+(\S.*?)(?:[ \t]+#+)?\s*$/, '$1');      // a title typed as a heading is a title as it is
  const MARK_WHOLE = /(\*{1,3}|__?|~~|`+)(?=\S)[^\n]{1,400}?\1(?![\p{L}\p{N}])|\[[^\]\n]{1,400}\]\([^\s)]{1,400}\)/gu;      // what is never cut in two: what a pair of marks stands around, and a link
