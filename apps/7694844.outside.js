// App 7694844 on mench.com: Share Results (@ShareResults), a copy outside Mench: by a link, as a Word file, or printed.
// What Mench is, in full: https://mench.com/about
//
// A copy a member shared is an intent like any other. Somebody with no account reads it by its link:
//
//   @SharedLink   a list (listed.js): the copy stands on it for its member. While it does, /shared/<that link's number>-<a signature> shows
//                 the copy, as it stands at that moment, to whoever has that address. The signature is made from the site key,
//                 so an address cannot be guessed and is written nowhere. Taken back, the address opens nothing, and a link
//                 made later has another address
//
// The page is plain and loads nothing: no script but the print button's, not listed by a search engine. The Word file is made
// here by fixed rules (a .docx is a few texts in a zip). A PDF is made by the reader's own browser, which has the letters of
// every language where this server has none: the page is laid out for paper, and the button opens the browser's own window.
'use strict';
const crypto = require('crypto');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const colors = require('./7888518');
const lib = require('./7663199.browser.js');
const { onList } = require('../listed');
const { outer } = require('./7663199');

const N = Number;
const TOKEN = /^([a-z0-9]{1,13})-([A-Za-z0-9_-]{22})$/;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RTL = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u;      // a text whose first letter is written from right to left

/* ---------- the photos, videos and voice notes an intent shows ---------- */
// A line that shows one stands as a mark of its own while a text is worked on, with the words beside it: it is neither cut off an answer's foot nor taken for a reference
const MARK = /^\ue000(\d+)\ue001(.*)$/, mark = f => '\ue000' + N(f.id) + '\ue001';
// { text, left }: a text with its files marked where they stand, and the files it names inside a sentence. files: Map(handle, small → { id, … })
function marked(text, files) {
  const left = new Map(files || []); if (!left.size) return { text: String(text || ''), left: [] };
  const out = String(text || '').split('\n').map(l => { const m = /^\s*@([A-Za-z0-9_.]+)(?:\s+(\S.*))?$/.exec(l), f = m && files.get(m[1].toLowerCase()); if (!f) return l; left.delete(m[1].toLowerCase()); return mark(f) + (m[2] || ''); });
  return { text: out.join('\n'), left: [...left.values()] };
}
const unmarked = text => String(text || '').split('\n').filter(l => !MARK.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
// how wide and high a photo is, from its first bytes: { wide, high }, or null
function sizeOf(b) {
  if (!b || b.length < 24) return null; const has = (wide, high) => (wide > 0 && high > 0 ? { wide, high } : null);
  if (b.readUInt32BE(0) === 0x89504e47) return has(b.readUInt32BE(16), b.readUInt32BE(20));
  if (b.toString('latin1', 0, 3) === 'GIF') return has(b.readUInt16LE(6), b.readUInt16LE(8));
  if (b.readUInt16BE(0) === 0xffd8) for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xff) { i++; continue; } const k = b[i + 1]; if (k >= 0xc0 && k <= 0xcf && k !== 0xc4 && k !== 0xc8 && k !== 0xcc) return has(b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)); i += k === 0xff ? 1 : k >= 0xd0 && k <= 0xd9 || k === 1 ? 2 : 2 + b.readUInt16BE(i + 2); }
  return null;
}

/* ---------- an intent's words, laid out ---------- */
// One line as runs: [{ text, bold, italic, code, href }]
const MARKS = /\*\*([^*\n]+)\*\*|`([^`\n]+)`|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"')\]]*[^\s<>"')\].,;:!?])|(?<![\w*])\*([^*\s][^*\n]*)\*(?![\w*])|(?<!\w)_([^_\s@#][^_\n]*)_(?!\w)/g;
function runsOf(line) {
  const out = []; let at = 0; const put = (text, more = {}) => { if (text) out.push({ text, ...more }); };
  for (const m of String(line).matchAll(MARKS)) { put(line.slice(at, m.index)); at = m.index + m[0].length;
    if (m[1]) put(m[1], { bold: true }); else if (m[2]) put(m[2], { code: true }); else if (m[3]) put(m[3], { href: m[4] }); else if (m[5]) put(m[5], { href: m[5] }); else put(m[6] || m[7], { italic: true }); }
  put(String(line).slice(at)); return out;
}
// A text as blocks: headings, paragraphs (each line break kept), lists, tables, code, and the files it shows. `names`: the lines that say who wrote what follows; `files`: Map(id → { kind, href })
function blocksOf(text, names = new Set(), files = new Map()) {
  const lines = outer(String(text || '')).replace(/\r/g, '').split('\n'), out = [], cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const head = l => /^(#{1,6})\s+(.+?)\s*#*$/.exec(l.trim()), item = l => /^(\s*)([-*•–]|\d{1,3}[.)])\s+(\S.*)$/.exec(l), rule = l => /^\|?(\s*:?-{3,}:?\s*\|)+\s*(:?-{3,}:?)?\s*\|?$/.test(String(l || '').trim());
  for (let i = 0; i < lines.length;) {
    const l = lines[i], t = l.trim(); if (!t || /^(-{3,}|\*{3,}|_{3,})$/.test(t)) { i++; continue; }
    if (/^(```|~~~)/.test(t)) { const mark = t.slice(0, 3), code = []; for (i++; i < lines.length && !lines[i].trim().startsWith(mark); i++) code.push(lines[i]); i++; if (code.length) out.push({ kind: 'code', lines: code }); continue; }
    if (MARK.test(t)) { const m = MARK.exec(t), file = files.get(N(m[1])); if (file) out.push({ kind: 'file', file, text: m[2] }); i++; continue; }
    if (names.has(t) && (!i || !lines[i - 1].trim())) { out.push({ kind: 'who', text: t.slice(0, -1) }); i++; continue; }
    if (head(l)) { out.push({ kind: 'heading', level: head(l)[1].length, text: head(l)[2] }); i++; continue; }
    if (t.includes('|') && rule(lines[i + 1])) { const rows = [cells(l)]; for (i += 2; i < lines.length && lines[i].includes('|') && lines[i].trim(); i++) rows.push(cells(lines[i])); out.push({ kind: 'table', rows }); continue; }
    if (item(l)) { const by = /\d/.test(item(l)[2]), list = { kind: 'list', items: [] };
      for (; i < lines.length; i++) { const m = item(lines[i]), num = !!m && /\d/.test(m[2]); if (m && (m[1].length > 1 || num === by)) list.items.push({ deep: Math.min(2, Math.floor(m[1].length / 2)), by: num, first: num ? parseInt(m[2], 10) : 1, lines: [m[3]] }); else if (!m && lines[i].trim() && /^\s{2,}/.test(lines[i])) list.items[list.items.length - 1].lines.push(lines[i].trim()); else break; }
      out.push(list); continue; }
    const p = []; for (; i < lines.length && lines[i].trim() && !head(lines[i]) && !/^(```|~~~)/.test(lines[i].trim()) && !MARK.test(lines[i].trim()) && !(p.length && item(lines[i])); i++) p.push(lines[i].trim()); out.push({ kind: 'text', lines: p });
  }
  return out;
}

/* ---------- as a page ---------- */
const runsHtml = line => runsOf(line).map(r => r.href ? '<a href="' + esc(r.href) + '" rel="noopener nofollow">' + esc(r.text) + '</a>' : r.bold ? '<b>' + esc(r.text) + '</b>' : r.italic ? '<i>' + esc(r.text) + '</i>' : r.code ? '<code>' + esc(r.text) + '</code>' : esc(r.text)).join('');
const linesHtml = list => list.map(runsHtml).join('<br>');
// a list with the lists in it: numbered or not, each as its own items are
function listHtml(items) {
  let out = ''; for (let i = 0; i < items.length;) { const { deep, by, first } = items[i], tag = by ? 'ol' : 'ul'; let li = '';
    while (i < items.length && (items[i].deep > deep || items[i].by === by)) { const x = items[i++], kids = []; while (i < items.length && items[i].deep > deep) kids.push(items[i++]); li += '<li dir="auto">' + linesHtml(x.lines) + (kids.length ? listHtml(kids) : '') + '</li>'; }
    out += '<' + tag + (by && first > 1 ? ' start="' + first + '"' : '') + ' dir="auto">' + li + '</' + tag + '>'; }
  return out;
}
const blockHtml = b => b.kind === 'who' ? '<h2 class="who" dir="auto">' + esc(b.text) + '</h2>'
  : b.kind === 'heading' ? '<h' + Math.min(4, b.level + 1) + ' dir="auto">' + runsHtml(b.text) + '</h' + Math.min(4, b.level + 1) + '>'
  : b.kind === 'code' ? '<pre>' + esc(b.lines.join('\n')) + '</pre>'
  : b.kind === 'table' ? '<div class="wide"><table><thead><tr>' + b.rows[0].map(c => '<th dir="auto">' + runsHtml(c) + '</th>').join('') + '</tr></thead><tbody>' + b.rows.slice(1).map(r => '<tr>' + r.map(c => '<td dir="auto">' + runsHtml(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'
  : b.kind === 'list' ? listHtml(b.items)
  : b.kind === 'file' ? '<figure>' + (b.file.kind === 'photo' ? '<img src="' + esc(b.file.href) + '" alt="' + esc(b.text) + '">' : '<' + b.file.kind + ' src="' + esc(b.file.href) + '" controls playsinline preload="metadata"></' + b.file.kind + '>') + (b.text ? '<figcaption dir="auto">' + runsHtml(b.text) + '</figcaption>' : '') + '</figure>'
  : '<p dir="auto">' + linesHtml(b.lines) + '</p>';
const STYLE = () => colors.css() + ':root{color-scheme:light dark}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}main{max-width:720px;margin:0 auto;padding:28px 20px 64px;overflow-wrap:anywhere}h1{font-size:28px;line-height:1.25;margin:0 0 6px}h2,h3,h4{line-height:1.3;margin:26px 0 8px}h2{font-size:21px}h3{font-size:18px}h4{font-size:16px}h2.who{font-size:15px;margin:30px 0 4px;padding-top:14px;border-top:1px solid var(--line);color:var(--muted)}p,ul,ol,pre,.wide{margin:0 0 14px}li{margin:0 0 5px}li>ul,li>ol{margin:5px 0 0}a{color:var(--blue)}code,pre{font:14px/1.5 ui-monospace,Menlo,Consolas,monospace;background:var(--soft);border-radius:6px}code{padding:1px 5px}pre{padding:12px 14px;overflow-x:auto;white-space:pre-wrap}.wide{overflow-x:auto}table{border-collapse:collapse;font-size:15px}th,td{border:1px solid var(--line);padding:6px 10px;text-align:start;vertical-align:top}th{background:var(--soft)}.by,.end,figcaption{color:var(--muted);font-size:14px;margin:0 0 18px}figure{margin:0 0 16px}figcaption{margin:6px 0 0}img,video{display:block;max-width:100%;height:auto;border-radius:10px}audio{width:100%}.end{margin-top:34px;padding-top:14px;border-top:1px solid var(--line)}.do{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 26px}.do>*{font-family:inherit;font-size:14px;font-weight:600;line-height:1;padding:11px 16px;border-radius:99px;border:1px solid var(--line);background:var(--bg);color:var(--ink);text-decoration:none;cursor:pointer}'
  + '@media print{@page{margin:18mm}body{font-size:11pt}main{max-width:none;padding:0}.do{display:none}h1,h2,h3,h4{break-after:avoid}pre,table,li,figure{break-inside:avoid}img,video{max-height:220mm}audio{display:none}a{color:inherit}}';
const SCRIPT = 'var $=function(i){return document.getElementById(i)};function print1(){var a=location.href,back=function(){history.replaceState(null,"",a)};history.replaceState(null,"","/");addEventListener("afterprint",back,{once:true});setTimeout(back,60000);window.print()}$("print").addEventListener("click",print1);'
  + 'var t=document.querySelector("time"),w=$("word");if(t)t.textContent=new Date(t.dateTime).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});if(w)w.href+=(w.href.indexOf("?")<0?"?":"&")+"tz="+new Date().getTimezoneOffset();';
// The day something was shared, in words. tz: how many minutes the reader's clock is behind the world's (a browser's getTimezoneOffset)
const day = (t, tz = 0) => new Date(new Date(t).getTime() - (Math.abs(N(tz)) <= 900 ? N(tz) : 0) * 60000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const headOf = (d, on) => [d.by ? Sx('SaySharedByOn68yr', "Shared by {} on {}", d.by, on) : on, d.site].filter(Boolean).join(' · ');
const HEAD = title => '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="robots" content="noindex, nofollow">\n<meta name="referrer" content="no-referrer">\n<title>' + esc(title) + '</title>\n';
// Said to whoever opens an address that opens nothing
const gone = home => HEAD(Sx('SayThisLinkOpensNothing', "This link opens nothing")) + '<style>' + STYLE() + '</style>\n</head>\n<body>\n<main>\n<h1>' + esc(Sx('SayThisLinkOpensNothing', "This link opens nothing")) + '</h1>\n<p>' + esc(Sx('SayWhatWasSharedWasTakenBackOrTheAddressIsNotWh667f', "What was shared was taken back, or the address is not whole. Ask whoever sent it to you for another.")) + '</p>\n<p class="end"><a href="' + esc(home) + '">' + esc(Sx('SayWhatIsMench1401', "What is {Mench}?")) + '</a></p>\n</main>\n</body>\n</html>\n';
// d: { title, by, at, site, blocks, said, more: [{ title, href }] }; file: where its Word file is; now: print at once. (While it is printed the address
// in the browser is the site's own, since a browser writes it at the foot of each sheet, and this one opens the copy to whoever reads it there)
function page(d, { home = '', file = '', now = false, nonce = '' } = {}) {
  const time = '<time datetime="' + esc(new Date(d.at).toISOString()) + '">' + esc(day(d.at)) + '</time>';
  return HEAD(d.title) + '<meta property="og:title" content="' + esc(d.title) + '">\n<meta property="og:description" content="' + esc(headOf(d, day(d.at))) + '">\n<style>' + STYLE() + '</style>\n</head>\n<body>\n<main>\n<h1 dir="auto">' + esc(d.title) + '</h1>\n<p class="by">' + esc(headOf(d, '\u0001')).replace('\u0001', time) + '</p>\n'
    + '<p class="do"><button type="button" id="print">' + esc(Sx('SaySaveAsPDFOrPrint61b5', "Save as PDF or print")) + '</button>' + (file ? '<a id="word" href="' + esc(file) + '" download>' + esc(Sx('SayWordFile', "Word file")) + '</a>' : '') + '</p>\n' + d.blocks.map(blockHtml).join('\n')
    + (d.more && d.more.length ? '\n<h2>' + esc(Sx('SayTheContextBehindIt', "The {context} behind it")) + '</h2>\n<ul>' + d.more.map(m => '<li dir="auto"><a href="' + esc(m.href) + '">' + esc(m.title) + '</a></li>').join('') + '</ul>' : '')
    + '\n<p class="end">' + (d.said ? esc(d.said) + '<br>' : '') + '<a href="' + esc(home) + '">' + esc(Sx('SayMadeOnMenchWhatIsMench05o5', "Made on {Mench}. What is {Mench}?")) + '</a></p>\n</main>\n<script nonce="' + esc(nonce) + '">' + SCRIPT + (now ? 'addEventListener("load",function(){setTimeout(print1,250)});' : '') + '</script>\n</body>\n</html>\n';
}

/* ---------- as a Word file ---------- */
const DR = 'http://schemas.openxmlformats.org/drawingml/2006/', NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="' + DR + 'wordprocessingDrawing" xmlns:a="' + DR + 'main" xmlns:pic="' + DR + 'picture"', XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
// eslint-disable-next-line no-control-regex
const xml = s => esc(String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ''));
function word(d, tz = 0) {
  const links = [], nums = [], photos = [], rel = href => { let i = links.indexOf(href); if (i < 0) i = links.push(href) - 1; return 'link' + i; };
  const run = (r, rtl) => { const props = (r.bold ? '<w:b/>' : '') + (r.italic ? '<w:i/>' : '') + (r.code ? '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>' : '') + (r.href ? '<w:color w:val="0B57D0"/><w:u w:val="single"/>' : '') + (rtl ? '<w:rtl/>' : ''), body = '<w:r>' + (props ? '<w:rPr>' + props + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + xml(r.text) + '</w:t></w:r>';
    return r.href ? '<w:hyperlink r:id="' + rel(r.href) + '">' + body + '</w:hyperlink>' : body; };
  const para = (lines, props = '', plain = false) => { const rtl = RTL.test(lines.join(' ')); return '<w:p>' + (props || rtl ? '<w:pPr>' + props + (rtl ? '<w:bidi/>' : '') + '</w:pPr>' : '') + lines.map((l, i) => (i ? '<w:r><w:br/></w:r>' : '') + (plain ? [{ text: l }] : runsOf(l)).map(r => run(r, rtl)).join('')).join('') + '</w:p>'; };
  const style = s => '<w:pStyle w:val="' + s + '"/>';
  // a photo in its place, no wider than the text and no higher than half a page; a video, a voice note or a photo that could not be read is a link to it
  const shown = b => { const f = b.file, p = f.photo; if (!p) return para(['[' + (f.kind === 'video' ? Sx('SayAVideo', "A video") : f.kind === 'audio' ? Sx('SayAVoiceNote', "A voice note") : Sx('SayAPhoto', "A photo")) + '](' + f.href + ')' + (b.text ? ' ' + b.text : '')]);
    const id = photos.push(p), by = Math.min(1, 640 / p.wide, 520 / p.high) * 9525, size = 'cx="' + Math.round(p.wide * by) + '" cy="' + Math.round(p.high * by) + '"';
    return '<w:p><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent ' + size + '/><wp:docPr id="' + id + '" name="Photo ' + id + '" descr="' + xml(b.text) + '"/><a:graphic><a:graphicData uri="' + DR + 'picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + id + '" name="Photo ' + id + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="photo' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ' + size + '/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>' + (b.text ? para([b.text], style('By')) : ''); };
  const body = [para([d.title], style('Title'), true), para([headOf(d, day(d.at, tz))], style('By'), true), ...d.blocks.map(b =>
    b.kind === 'who' ? para([b.text], style('Who'), true) : b.kind === 'file' ? shown(b) : b.kind === 'heading' ? para([b.text], style('Heading' + Math.min(3, b.level))) : b.kind === 'code' ? para(b.lines, style('Code'), true)
    : b.kind === 'list' ? (() => { const id = nums.push(b) + 1; return b.items.map(x => para(x.lines, style('ListParagraph') + '<w:numPr><w:ilvl w:val="' + x.deep + '"/><w:numId w:val="' + (x.by ? id : 1) + '"/></w:numPr>')).join(''); })()
    : b.kind === 'table' ? (() => { const wide = Math.max(...b.rows.map(r => r.length)); return '<w:tbl><w:tblPr><w:tblStyle w:val="Grid"/><w:tblW w:w="5000" w:type="pct"/></w:tblPr><w:tblGrid>' + '<w:gridCol/>'.repeat(wide) + '</w:tblGrid>' + b.rows.map((r, i) => '<w:tr>' + Array.from({ length: wide }, (v, c) => '<w:tc><w:tcPr><w:tcW w:w="' + Math.floor(5000 / wide) + '" w:type="pct"/></w:tcPr>' + para([i ? r[c] || '' : r[c] ? '**' + r[c].replace(/\*\*/g, '') + '**' : '']) + '</w:tc>').join('') + '</w:tr>').join('') + '</w:tbl>' + para(['']); })()
    : para(b.lines)), ...(d.more && d.more.length ? [para([Sx('SayTheContextBehindIt', "The {context} behind it")], style('Heading2'), true), ...d.more.map(m => '<w:p>' + run({ text: m.title, href: m.href }) + '</w:p>')] : []), ...(d.said ? [para([d.said], style('By'), true)] : [])].join('');
  const s = (id, name, props, on = 'Normal') => '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + name + '"/>' + (id === 'Normal' ? '' : '<w:basedOn w:val="' + on + '"/>') + '<w:qFormat/>' + props + '</w:style>', size = (n, more = '') => '<w:rPr>' + more + '<w:sz w:val="' + n + '"/><w:szCs w:val="' + n + '"/></w:rPr>', gap = (a, b, more = '') => '<w:pPr>' + more + '<w:spacing w:before="' + a + '" w:after="' + b + '"/></w:pPr>';
  const styles = XML + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'
    + s('Normal', 'Normal', '') + s('Title', 'Title', gap(0, 60) + size(40, '<w:b/>')) + s('By', 'By', gap(0, 240) + size(19, '<w:color w:val="666666"/>')) + s('Who', 'Who', gap(280, 60, '<w:keepNext/>') + size(20, '<w:b/><w:color w:val="555555"/>'))
    + [32, 26, 23].map((n, i) => s('Heading' + (i + 1), 'heading ' + (i + 1), gap(280, 80, '<w:keepNext/>').replace('</w:pPr>', '<w:outlineLvl w:val="' + i + '"/></w:pPr>') + size(n, '<w:b/>'))).join('') + s('ListParagraph', 'List Paragraph', gap(0, 60)) + s('Code', 'Code', '<w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F4F4F5"/></w:pPr>' + size(19, '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>'))
    + '<w:style w:type="table" w:styleId="Grid"><w:name w:val="Table Grid"/><w:tblPr><w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(x => '<w:' + x + ' w:val="single" w:sz="4" w:space="0" w:color="BBBBBB"/>').join('') + '</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
  const levels = by => [0, 1, 2].map(i => '<w:lvl w:ilvl="' + i + '"><w:start w:val="1"/><w:numFmt w:val="' + (by ? ['decimal', 'lowerLetter', 'lowerRoman'][i] : 'bullet') + '"/><w:lvlText w:val="' + (by ? '%' + (i + 1) + '.' : ['•', '◦', '▪'][i]) + '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="' + (i + 1) * 425 + '" w:hanging="425"/></w:pPr></w:lvl>').join('');
  const numbering = XML + '<w:numbering ' + NS + '><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>' + levels(false) + '</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>' + levels(true) + '</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>'
    + nums.map((b, i) => '<w:num w:numId="' + (i + 2) + '"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="' + b.items[0].first + '"/></w:lvlOverride></w:num>').join('') + '</w:numbering>';
  const document = XML + '<w:document ' + NS + '><w:body>' + body + '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1300" w:right="1300" w:bottom="1300" w:left="1300" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', rels = list => XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + list.map(([id, type, to, out]) => '<Relationship Id="' + id + '" Type="' + REL + type + '" Target="' + xml(to) + '"' + (out ? ' TargetMode="External"' : '') + '/>').join('') + '</Relationships>', CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  const files = { '[Content_Types].xml': XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + [...new Set(photos.map(p => p.ext))].map(e => '<Default Extension="' + e + '" ContentType="image/' + (e === 'jpg' ? 'jpeg' : e) + '"/>').join('') + [['document', 'document.main'], ['styles', 'styles'], ['numbering', 'numbering']].map(([n, t]) => '<Override PartName="/word/' + n + '.xml" ContentType="' + CT + t + '+xml"/>').join('') + '</Types>',
    '_rels/.rels': rels([['doc', 'officeDocument', 'word/document.xml']]), 'word/document.xml': document, 'word/styles.xml': styles, 'word/numbering.xml': numbering, 'word/_rels/document.xml.rels': rels([['styles', 'styles', 'styles.xml'], ['numbering', 'numbering', 'numbering.xml'], ...links.map((l, i) => ['link' + i, 'hyperlink', l, true]), ...photos.map((p, i) => ['photo' + (i + 1), 'image', 'media/photo' + (i + 1) + '.' + p.ext])]) };
  return Buffer.concat(lib.zipStore([...Object.entries(files).map(([name, text]) => [name, new TextEncoder().encode(text)]), ...photos.map((p, i) => ['word/media/photo' + (i + 1) + '.' + p.ext, p.bytes])].map(([name, bytes]) => ({ name, bytes, at: new Date(d.at).getTime() }))).map(b => Buffer.from(b)));
}
// a file's name from a title: letters of any language, digits and spaces
const fileName = title => (String(title || '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Shared') + '.docx';

/* The link itself. q, sign(text) → base64url, from the site key; list: () → the id of @SharedLink */
module.exports = ({ q, sign, list }) => {
  const seal = async id => (await sign('shared:' + N(id))).slice(0, 22), tokenOf = async id => N(id).toString(36) + '-' + await seal(id);
  // which link an address is of, or 0
  async function linkOf(token) {
    const m = TOKEN.exec(String(token || '')), id = m ? parseInt(m[1], 36) : 0; if (!m || !Number.isSafeInteger(id) || id.toString(36) !== m[1]) return 0;
    return crypto.timingSafeEqual(Buffer.from(m[2]), Buffer.from(await seal(id))) ? id : 0;
  }
  // the copy an address opens, while its link stands and the copy is its member's still: { intent, by, since }, or null
  async function open(token) {
    const id = await linkOf(token), t = id ? await list() : 0; if (!t) return null;
    const [r] = await q(`SELECT p.id, p.hashtag, p.body, p.entity_creator AS creator, p.version, coalesce(nullif(u.name, ''), u.handle) AS name, c.time FROM mench.active_links l JOIN mench.active_intents p ON p.id = l.intent_out JOIN mench.active_entities u ON u.id = p.entity_creator JOIN mench.interactions c ON c.id = l.id
      WHERE l.id = $1 AND ${onList('l', '$2')} AND l.entity_in = l.entity_creator AND l.entity_creator = p.entity_creator AND p.body IS NOT NULL`, [id, t]);
    return r ? { intent: { id: N(r.id), hashtag: r.hashtag, body: r.body, creator: N(r.creator), version: r.version }, by: r.name, since: r.time } : null;
  }
  // the links that stand at these copies: Map(copy → its address' last part)
  async function standing(me, intents) {
    const t = await list(), out = new Map(); if (!t || !intents.length) return out;
    for (const r of await q(`SELECT l.id, l.intent_out FROM mench.active_links l WHERE ${onList('l', '$1')} AND l.entity_in = $2 AND l.entity_creator = $2 AND l.intent_out = ANY($3::bigint[]) ORDER BY l.id`, [t, me.id, intents])) out.set(N(r.intent_out), { id: N(r.id), token: await tokenOf(r.id) });
    return out;
  }
  return { open, tokenOf, standing };
};
Object.assign(module.exports, { TOKEN, MARK, mark, marked, unmarked, sizeOf, runsOf, blocksOf, blockHtml, page, gone, word, day, fileName });
