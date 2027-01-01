// App 11542291 on mench.com: QR Codes (@HomeCodes). An address, drawn as a QR code. What Mench is, in full: https://mench.com/about
'use strict';
/* As ISO/IEC 18004 has it, of what an address needs: its bytes as they are, error correction M (a code still reads with 15 in 100 of it dirty or scratched), and the smallest of the first nine sizes that holds it, 180 bytes at the most.

     codeOf('https://mench.com/…')    its rows, each of 0 and 1: 1 is dark
     packed('https://mench.com/…')    the same for a page, each row as one number of base 36 ('1ekvv 11ld4 …'). The page draws it, with the white border a camera needs (11542291.page.js) */
const sum = list => list.reduce((a, b) => a + b, 0);
// each size: how many bytes correct a block, and how many bytes of its own each block holds; and where the small squares stand that keep a camera straight
const SIZES = [null, [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]], [18, [31, 31, 31, 31]], [22, [38, 38, 39, 39]], [22, [36, 36, 36, 37, 37]]];
const SQUARES = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];      // a square is turned where this is 0

// the field the correcting bytes are worked out in: 256 numbers, multiplied by adding their logarithms
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 0x11d : 0); }
const times = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
/** The bytes that correct a block: what is left of it, divided by the product of (x - 2^i) @param {number[]} block @param {number} n */
function correcting(block, n) {
  let by = [1]; for (let i = 0; i < n; i++) by = [...by, 0].map((c, j) => c ^ (j ? times(by[j - 1], EXP[i]) : 0));
  const left = [...block, ...Array(n).fill(0)]; for (let i = 0; i < block.length; i++) { const k = left[i]; if (k) by.forEach((c, j) => { left[i + j] ^= times(c, k); }); } return left.slice(block.length);
}
/** a number followed by what is left of it, divided by another: how a code says its mask and its size, so that they are read where a part of them is lost */
const checked = (v, by, n) => { let left = v << n; const top = 31 - Math.clz32(by); for (let i = 31 - Math.clz32(left || 1); i >= top; i--) if (left >> i & 1) left ^= by << i - top; return v << n | left; };

/** All the bits of a text, its own and the correcting ones, in the order they are drawn @param {number[]} bytes @param {number} size */
function bitsOf(bytes, size) {
  const [fix, sizes] = SIZES[size], room = sum(sizes), bits = [], put = (n, v) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); };
  put(4, 4); put(8, bytes.length); bytes.forEach(b => put(8, b)); put(Math.min(4, room * 8 - bits.length), 0); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let pad = 0xec; data.length < room; pad ^= 0xec ^ 0x11) data.push(pad);
  let at = 0; const blocks = sizes.map(n => data.slice(at, at += n)), fixes = blocks.map(b => correcting(b, fix)), turns = (list, n) => Array.from({ length: n }, (_, i) => list.map(b => b[i]).filter(b => b !== undefined)).flat();      // (a byte of each block in turn, so that a stain falls on all of them a little)
  return [...turns(blocks, Math.max(...sizes)), ...turns(fixes, fix)].flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(i => b >> i & 1));
}
// how hard a code is to read: long runs and blocks of one color, what looks like a corner and is none, and too much of one color. The mask that makes it easiest is taken
function hard(rows) {
  const n = rows.length, lines = [...rows, ...rows.map((_, x) => rows.map(r => r[x]))].map(l => l.join('')); let all = 0, dark = 0;
  for (const l of lines) { for (const run of l.match(/0{5,}|1{5,}/g) || []) all += run.length - 2; for (const is of ['10111010000', '00001011101']) for (let i = l.indexOf(is); i >= 0; i = l.indexOf(is, i + 1)) all += 40; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += rows[y][x]; if (x && y && rows[y][x] === rows[y - 1][x] && rows[y][x] === rows[y][x - 1] && rows[y][x] === rows[y - 1][x - 1]) all += 3; }
  return all + Math.floor(Math.abs(dark / n / n - 0.5) * 20) * 10;
}
/** The code itself: rows of 0 and 1 @param {string} text @returns {number[][]} */
function codeOf(text) {
  const bytes = [...Buffer.from(String(text), 'utf8')], size = SIZES.findIndex(s => s && bytes.length <= sum(s[1]) - 2); if (size < 0) throw new RangeError('longer than a code of this kind holds');
  const n = 17 + 4 * size, set = Array.from({ length: n }, () => Array(n)), put = (x, y, v) => { if (x >= 0 && y >= 0 && x < n && y < n) set[y][x] = v ? 1 : 0; }, ring = (x, y, r, dark) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) put(x + i, y + j, dark(Math.max(Math.abs(i), Math.abs(j)))); };
  for (let i = 0; i < n; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
  for (const [x, y] of [[3, 3], [n - 4, 3], [3, n - 4]]) ring(x, y, 4, r => r !== 2 && r !== 4);
  const at = SQUARES[size], last = at[at.length - 1]; for (const x of at) for (const y of at) if (!((x === 6 && (y === 6 || y === last)) || (y === 6 && x === last))) ring(x, y, 2, r => r !== 1);
  const says = mask => { const v = checked(mask, 0x537, 10) ^ 0x5412, bit = i => v >> i & 1;      // (M is 00, so what stands there is the mask alone)
    for (let i = 0; i < 15; i++) { const k = i < 6 ? i : i < 8 ? i + 1 : n - 15 + i; put(8, k, bit(i)); put(i < 8 ? n - 1 - i : i < 9 ? 7 : 14 - i, 8, bit(i)); } put(8, n - 8, 1); };
  says(0); if (size > 6) { const v = checked(size, 0x1f25, 12); for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = i / 3 | 0; put(a, b, v >> i & 1); put(b, a, v >> i & 1); } }
  const own = set.map(r => Array.from(r, v => v === undefined)), bits = bitsOf(bytes, size); let i = 0;      // (own: the squares that are left for the text, from the right to the left, two columns at a time, up and down)
  for (let x = n - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--; for (let k = 0; k < n; k++) for (const c of [x, x - 1]) { const y = up ? n - 1 - k : k; if (own[y][c]) put(c, y, bits[i++]); } }
  let best = null; for (const [mask, keeps] of MASKS.entries()) { says(mask); const rows = set.map((r, y) => r.map((v, x) => (own[y][x] && !keeps(x, y) ? v ^ 1 : v))), h = hard(rows); if (!best || h < best.h) best = { h, rows }; } return best.rows;
}
/** @param {string} text @returns {string} */
const packed = text => codeOf(text).map(r => parseInt(r.join(''), 2).toString(36)).join(' ');
module.exports = { codeOf, packed };
