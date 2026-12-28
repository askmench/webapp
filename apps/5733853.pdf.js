// App 5733853 on mench.com: Billing (@GenieBilling), an invoice as a PDF file. What Mench is, in full: https://mench.com/about
//
// It is written here in the few words of the format it needs: text in the two fonts every reader of PDFs has (Helvetica,
// regular and bold), and thin lines. So it takes no library, and nothing is fetched for it. This file knows nothing of the
// ledger or of Stripe: what stands on the page is handed in as words, and what comes back is the file.
'use strict';

/* ---------- letters ---------- */
// How wide each letter of the two fonts is, in thousandths of its size, from code 32 on ("278x2": two in a row), as the tables of the fonts say. An amount ends where its column does by it
const WIDE = ['278x2 355 556x2 889 667 191 333x2 389 584 278 333 278x2 556x10 278x2 584x3 556 1015 667x2 722x2 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667x2 611 278x3 469 556 333 556x2 500 556x2 278 556x2 222x2 500 222 833 556x4 333 500 278 556 500 722 500x3 334 260 334 584 350 556 350 222 556 333 1000 556x2 333 1000 667 333 1000 350 611 350x2 222x2 333x2 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556x4 260 556 333 737 370 556 584 333 737 333 400 584 333x3 556 537 278 333x2 365 556 834x3 611 667x6 1000 722 667x4 278x4 722x2 778x5 584 778 722x4 667x2 611 556x6 889 500 556x4 278x4 556x7 584 611 556x4 500 556 500',
  '278 333 474 556x2 889 722 238 333x2 389 584 278 333 278x2 556x10 333x2 584x3 611 975 722x4 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667x2 611 333 278 333 584 556 333 556 611 556 611 556 333 611x2 278x2 556 278 889 611x4 389 556 333 611 556 778 556x2 500 389 280 389 584 350 556 350 278 556 500 1000 556x2 333 1000 667 333 1000 350 611 350x2 278x2 500x2 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556x4 280 556 333 737 370 556 584 333 737 333 400 584 333x3 611 556 278 333x2 365 556 834x3 611 722x6 1000 722 667x4 278x4 722x2 778x5 584 778 722x4 667x2 611 556x6 889 556x5 278x4 611x7 584 611x5 556 611 556']
  .map(t => t.split(' ').flatMap(x => { const [w, times = 1] = x.split('x').map(Number); return Array(times).fill(w); }));
// The letters a PDF has without a font of its own are those of Western Europe (Windows-1252). One of another alphabet is written by the letter it is
// made of where there is one (ő as o), and left out where there is none, an emoji too
const HIGH = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
const codeOf = ch => { const c = ch.codePointAt(0), high = c > 255 ? HIGH.indexOf(ch) : -1; return (c > 31 && c < 127) || (c > 159 && c < 256) ? c : high < 0 ? 0 : 128 + high; };
const PLAIN = { Ł: 'L', ł: 'l', Đ: 'D', đ: 'd', ı: 'i' };
const codes = text => [...String(text ?? '').normalize('NFC').replace(/[\u2010-\u2012\u2212]/g, '-').replace(/[ŁłĐđı]/g, c => PLAIN[c])].flatMap(ch => (codeOf(ch) ? [ch] : [...ch.normalize('NFKD')]).map(codeOf).filter(Boolean));
const wide = (text, size, bold) => codes(text).reduce((sum, c) => sum + WIDE[bold ? 1 : 0][c - 32], 0) * size / 1000;
const literal = text => '(' + codes(text).map(c => c > 126 ? '\\' + c.toString(8) : '()\\'.includes(String.fromCharCode(c)) ? '\\' + String.fromCharCode(c) : String.fromCharCode(c)).join('') + ')';
// a text no wider than `most`: cut, with three dots, or broken into lines between its words
const cut = (text, size, bold, most) => { let t = String(text ?? ''); if (wide(t, size, bold) <= most) return t; while (t && wide(t + '…', size, bold) > most) t = t.slice(0, -1); return t.trimEnd() + '…'; };
const broken = (text, size, most) => { const lines = ['']; for (const w of String(text ?? '').split(/\s+/).filter(Boolean)) { const at = lines.length - 1, longer = lines[at] ? lines[at] + ' ' + w : w; if (wide(longer, size) <= most) lines[at] = longer; else lines.push(w); } return lines.filter(Boolean).map(l => cut(l, size, false, most)); };

/* ---------- the pages ---------- */
const WIDTH = 612, HEIGHT = 792, LEFT = 54, RIGHT = WIDTH - 54, LOWEST = 78, GRAY = 0.42, N = x => String(Math.round(x * 100) / 100);      // a letter sheet, in points
/* An invoice:
     title, seller              the two that stand at the top
     facts                      [[what it is, what it says]]: its number, when it was made, what for
     from, to                   { head, name, lines }: who sends it, and who it is for
     headline, about            what is owed or was paid, in one large line, and a few words on what for
     columns, rows              the headings of the table and its lines: the first begins at the left, the others end at their column's end
     sums                       [[what, how much]], the last one bold
     paid                       lines on what was paid, and with which card
     foot, page(i, n)           what stands at the bottom of every page: at the left, and at the right
     by, made                   who wrote the file, and when */
function invoice({ title, seller, facts, from, to, headline, about, columns, rows, sums, paid = [], foot, page, by = seller, made = new Date() }) {
  const pages = []; let out = [], y = 0;
  const fresh = () => { out = []; pages.push(out); y = HEIGHT - 62; };
  const put = (x, text, { size = 9.5, bold = false, gray = 0, right = false, most = 0 } = {}) => { const t = most ? cut(text, size, bold, most) : text; out.push(['BT', '/F' + (bold ? 2 : 1), size, 'Tf', gray, 'g', '1 0 0 1', N(right ? x - wide(t, size, bold) : x), N(y), 'Tm', literal(t), 'Tj', 'ET'].join(' ')); };
  const rule = (at, gray = 0.85, x = LEFT) => out.push(gray + ' G 0.6 w ' + N(x) + ' ' + N(at) + ' m ' + RIGHT + ' ' + N(at) + ' l S');
  const room = need => { if (y - need < LOWEST) { fresh(); return true; } return false; };
  fresh();
  put(LEFT, title, { size: 22, bold: true }); put(RIGHT, seller, { size: 13, bold: true, right: true, most: 260 }); y -= 30;
  const wideFact = Math.max(...facts.map(f => wide(f[0], 9.5, true))) + 14; for (const [what, says] of facts) { put(LEFT, what, { bold: true }); put(LEFT + wideFact, says); y -= 14; }
  y -= 14; const top = y, ends = [[from, LEFT], [to, LEFT + 260]].map(([who, x]) => { y = top; if (who.head) { put(x, who.head, { gray: GRAY }); y -= 14; } put(x, who.name, { bold: true, most: 236 }); y -= 13; for (const l of who.lines.flatMap(l => broken(l, 9.5, 236))) { put(x, l); y -= 13; } return y; });
  y = Math.min(...ends) - 18; put(LEFT, headline, { size: 16, bold: true, most: RIGHT - LEFT }); y -= 18; for (const l of broken(about, 9.5, RIGHT - LEFT)) { put(LEFT, l, { gray: GRAY }); y -= 13; }
  y -= 18; const ENDS = [0, 330, 400, 460, RIGHT], head = () => { columns.forEach((c, i) => put(i ? ENDS[i] : LEFT, c, { size: 8.5, gray: GRAY, right: !!i })); rule(y - 7, 0.6); y -= 22; };
  head(); for (const r of rows) { if (room(10)) head(); r.forEach((c, i) => put(i ? ENDS[i] : LEFT, c, { right: !!i, most: i ? 0 : 200 })); rule(y - 6); y -= 18.5; }
  room(sums.length * 17 + 6); y -= 4; sums.forEach(([what, much], i) => { const bold = i === sums.length - 1; put(330, what, { bold }); put(RIGHT, much, { bold, right: true }); if (!bold) rule(y - 6, 0.85, 330); y -= 17.5; }); y -= 6;
  for (const l of paid.flatMap(l => broken(l, 9.5, RIGHT - LEFT))) { room(14); put(LEFT, l, { gray: GRAY }); y -= 13; }
  pages.forEach((p, i) => { out = p; y = 48; rule(62); put(LEFT, foot, { size: 8.5, gray: GRAY, most: 360 }); put(RIGHT, page(i + 1, pages.length), { size: 8.5, gray: GRAY, right: true }); });

  // the file: its objects one after another, then where each of them begins
  const stamp = 'D:' + new Date(made).toISOString().replace(/\D/g, '').slice(0, 14) + 'Z', kids = pages.map((p, i) => 6 + i * 2);
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + kids.map(k => k + ' 0 R').join(' ') + '] >>',
    ...['Helvetica', 'Helvetica-Bold'].map(f => '<< /Type /Font /Subtype /Type1 /BaseFont /' + f + ' /Encoding /WinAnsiEncoding >>'), '<< /Title ' + literal(title + ' ' + (facts[0] || [])[1]) + ' /Author ' + literal(by) + ' /CreationDate (' + stamp + ') >>',
    ...pages.flatMap((p, i) => { const said = p.join('\n'); return ['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + WIDTH + ' ' + HEIGHT + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (kids[i] + 1) + ' 0 R >>', '<< /Length ' + said.length + ' >>\nstream\n' + said + '\nendstream']; })];
  let file = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const at = objects.map((o, i) => { const from = file.length; file += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return from; }), table = file.length;
  file += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n' + at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + table + '\n%%EOF\n';
  return Buffer.from(file, 'latin1');
}
module.exports = { invoice, wide, codes };
