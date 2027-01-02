// https://mench.com/@12853345 Drawn Films
// The films of the tree About (https://mench.com/about), as they are drawn: each by the name it stands under @DrawnFilms with. What Mench is, in full: https://mench.com/about
'use strict';
const { rnd, TAU, film, ground, H, W, wave, glow, C, clamp, mix, link, fr, run, square, circle, g, say, straight, soft, seg, down, io, bez, back, blend, card, bars, across, wide, hex, box } = /** @type {any} */ (globalThis).stage;
/* ---------- the tree: intents grow up, entities reach down, and light runs through both ---------- */
{
  const r = rnd(21), nodes = [], links = [];
  // three alike around the middle, so a third of a turn is a whole round
  const make = (up, sector) => { const q = rnd(up ? 101 : 202), a0 = sector * TAU / 3, add = (from, ang, rad, y, size, level) => { const n = { x: Math.cos(ang) * rad, z: Math.sin(ang) * rad, y: up ? y : -y, size, level, up, p: q() }; nodes.push(n); if (from) links.push({ a: from, b: n, p: q(), level }); return n; };
    const one = add(core, a0 + .1, .3, .3, 62, 1);
    for (let i = 0; i < 3; i++) { const an = a0 + .1 + (i - 1) * .62 + (q() - .5) * .16, two = add(one, an, .56 + q() * .1, .58 + (i % 2) * .1 + q() * .05, 46, 2);
      for (let j = 0; j < 3; j++) { const am = an + (j - 1) * .3 + (q() - .5) * .1, three = add(two, am, .82 + q() * .16, .84 + q() * .2, 32, 3); if (q() > .35) add(three, am + (q() - .5) * .2, 1.02 + q() * .16, 1.06 + q() * .2, 18, 4); } } };
  const core = { x: 0, y: 0, z: 0, size: 90, level: 0, up: true, p: 0, core: true };
  for (let s = 0; s < 3; s++) { make(true, s); make(false, s); }
  film('tree', 10, t => {
    ground(t, { top: '#0d1230', light: .2, at: .36 }); const turn = t * TAU / 3, cy = H * .365, S = 520, put = n => { const x = n.x * Math.cos(turn) - n.z * Math.sin(turn), z = n.x * Math.sin(turn) + n.z * Math.cos(turn), k = 2.7 / (2.7 + z); return { x: W / 2 + x * S * k * .92, y: cy - (n.y + .012 * wave(t, 1, n.p)) * S * k * (n.up ? .95 : 1.25), k, z, n }; };
    glow(W / 2, cy, 520, C.gold, .22 + .05 * wave(t, 2)); const at = new Map([core, ...nodes].map(n => [n, put(n)]));
    const ls = links.map(l => ({ l, a: at.get(l.a), b: at.get(l.b) })).sort((p, q) => q.b.z - p.b.z);
    for (const { l, a, b } of ls) { const d = clamp((1.25 - b.z) / 2.1, .12, 1), p = [a.x, a.y, a.x, mix(a.y, b.y, .55), mix(a.x, b.x, .6), mix(a.y, b.y, .6), b.x, b.y], c = l.b.up ? C.gold : C.ink; link(p, { c, a: .1 + .34 * d, w: 2 + 3 * d / l.level });
      const k = fr(t * 2 + l.p * .35 - l.level * .22) * 2.2; run(p, l.b.up ? k : 1 - k, { c, r: 30 * d, a: .9 * d }); }
    for (const q of [...at.values()].filter(q => !q.n.core).sort((p, q) => q.z - p.z)) { const { n } = q, d = clamp((1.25 - q.z) / 2.1, .14, 1), s = n.size * q.k * 1.12, lit = Math.max(0, wave(t, 2, -n.level * .2 + n.p * .35 + .1)) ** 3, o = { a: .25 + .75 * d, on: (.12 + .8 * lit) * d, full: lit * .85 * d, sign: n.level < 4 ? undefined : '' };
      if (n.up) square(q.x, q.y, s, o); else circle(q.x, q.y, s, o); }
    const m = at.get(core), s = 128; glow(m.x, m.y, 260, C.gold, .5); g.save(); g.translate(m.x, m.y); g.beginPath(); g.arc(0, 0, s / 2, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(0, 0, s / 2, Math.PI / 2, -Math.PI / 2); g.fillStyle = C.gold; g.fill(); say('#', -s * .235, 2, { size: s * .44, w: 700, c: '#0a0a0a' }); say('@', s * .235, 0, { size: s * .4, w: 700, c: '#0a0a0a' }); g.restore();
  });
}
/* ---------- the two signs: why, and who or what ---------- */
film('signs', 8, t => {
  ground(t, { top: '#0e1330', at: .3, light: .2 }); const cx = W / 2, cy = H * .3, R = 214, a = -Math.PI / 2 + TAU * t, x1 = cx + Math.cos(a) * R, y1 = cy + Math.sin(a) * R * .82, x2 = cx - Math.cos(a) * R, y2 = cy - Math.sin(a) * R * .82;
  g.save(); g.globalAlpha = .18; g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, R, R * .82, 0, 0, TAU); g.stroke(); g.restore();
  for (let i = 1; i < 22; i++) { const b = a - i * .055, f = 1 - i / 22; glow(cx + Math.cos(b) * R, cy + Math.sin(b) * R * .82, 90 * f, C.gold, .14 * f); glow(cx - Math.cos(b) * R, cy - Math.sin(b) * R * .82, 90 * f, C.ink, .1 * f); }
  const p = straight(x1, y1, x2, y2); link(p, { c: C.ink, a: .3, w: 4 }); run(p, fr(t * 4), { r: 34 }); run(p, 1 - fr(t * 4 + .5), { r: 34, c: C.ink });
  const near = Math.sin(a) > 0; const A = () => square(x1, y1, 282 + 34 * Math.sin(a), { on: .9, full: 1 }), B = () => circle(x2, y2, 282 - 34 * Math.sin(a), { on: .7, full: 1 }); near ? (B(), A()) : (A(), B());
  for (let i = 0; i < 26; i++) { const q = (i * .618) % 1, an = TAU * (q + t * (i % 2 ? 1 : -1)), rr = 420 + 260 * ((i * .37) % 1), x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * .95, s = 16 + 26 * ((i * .73) % 1); i % 2 ? square(x, y, s, { a: .3, on: .1, sign: '' }) : circle(x, y, s, { a: .3, on: .1, sign: '' }); }
});
/* ---------- the way you took: a small tree, and the one way through it that shines ---------- */
{
  const at = { q: [540, 300], a: [300, 560], b: [780, 560], a1: [170, 830], a2: [420, 830], b1: [660, 830], b2: [910, 830] }, name = { q: 'Where will you sleep?', a: 'In a tent', b: 'In an RV', a1: 'pegs', a2: 'stakes', b1: 'ground', b2: 'tank' };
  const L = [['q', 'a'], ['q', 'b'], ['a', 'a1'], ['a', 'a2'], ['b', 'b1'], ['b', 'b2']];
  const way = mine => t => {
    ground(t, { top: '#0e1330', at: .28, light: .2 }); const lit = new Set(['q', mine, mine + '1', mine + '2']), k = soft(seg(t, 0, .1)) * (1 - soft(seg(t, .94, 1)));
    for (const [x, y] of L) { const p = down(at[x][0], at[x][1] + (x === 'q' ? 60 : 128), at[y][0], at[y][1] - 56), on = lit.has(x) && lit.has(y); link(p, { a: .2, w: 4, dash: on ? null : [10, 14] }); if (on) { const d = x === 'q' ? seg(t, .1, .3) : seg(t, .34, .54); link(p, { c: C.gold, a: .95 * k, w: 9, to: io(d) }); if (d > 0 && d < 1) glow(...bez(p, io(d)), 90, C.gold, .9); if (t > .56) run(p, fr((t - .56) * 5 - (x === 'q' ? 0 : .5)), { r: 40, a: k }); } }
    for (const [id, [x, y]] of Object.entries(at)) { const on = lit.has(id), d = id === 'q' ? seg(t, .04, .12) : id === mine ? seg(t, .28, .36) : seg(t, .52, .6), f = on ? back(d) * k : 0, s = (id === 'q' ? 126 : id.length === 1 ? 116 : 96) * (1 + .1 * Math.sin(Math.PI * clamp(d)) * (on ? 1 : 0)); square(x, y, s, { c: on ? blend('#8b95a3', C.gold, clamp(f)) : '#5a6472', on: on ? f : 0, full: clamp(f), a: on ? 1 : .55, sign: id === 'q' ? '?' : id === 'a' ? '⌂' : '#' }); say(name[id], x, y + s / 2 + 42, { size: id === 'q' ? 0.01 : 38, w: 600, c: on ? C.ink : C.dim, a: on ? 1 : .6 }); }
    say(name.q, at.q[0], at.q[1] - 112, { size: 46, w: 700 });
    // whoever walks it
    const u = t < .3 ? bez(down(at.q[0], at.q[1] + 60, at[mine][0], at[mine][1] - 56), io(seg(t, .1, .3))) : null; if (u) circle(u[0], u[1], 58, { on: .8, full: 1 });
  };
  film('waytent', 8, way('a')); film('waycamper', 8, way('b'));
}
/* ---------- one thing for everyone, or for each their own ---------- */
film('listen', 10, t => {
  ground(t, { top: '#0e1330', at: .2, light: .2 }); const xs = [270, 540, 810], top = [540, 330], low = 900, k = soft(seg(t, .4, .52)) * (1 - soft(seg(t, .93, 1))), cols = [C.gold, C.blue, C.green], mids = [[330, 590], [750, 590]];
  // first: the same to all
  if (k < 1) for (const [i, x] of xs.entries()) { const p = down(top[0], top[1] + 80, x, low - 80); link(p, { a: .22 * (1 - k), w: 4 }); for (let j = 0; j < 2; j++) { const q = fr(t * 5 + j * .5); if (t < .42) { const [a, b] = bez(p, q); card(a - 34, b - 26, 68, 52, { r: 12, a: Math.sin(Math.PI * q) * (1 - k), c: '#8b95a3' }); bars(a - 20, b - 12, 40, [1, .7], { h: 6, gap: 8, a: .9 * Math.sin(Math.PI * q) * (1 - k) }); } } }
  // then: it asks, and splits
  if (k > 0) { const L = [[top, mids[0], 0], [top, mids[1], 0], [mids[0], [xs[0], low], 1, 0], [mids[0], [xs[1], low], 1, 1], [mids[1], [xs[2], low], 1, 2]]; for (const [a, b, lv, who] of L) { const d = io(lv ? seg(t, .56, .7) : seg(t, .46, .58)) * k, p = down(a[0], a[1] + 60, b[0], b[1] - 62); link(p, { c: lv ? cols[who] : C.gold, a: .8 * k, w: 7, to: d }); if (t > .7) run(p, fr((t - .7) * 5 - lv * .5), { c: lv ? cols[who] : C.gold, r: 40, a: k }); }
    for (const [i, m] of mids.entries()) square(...m, 104 * back(seg(t, .54, .62)) * k, { on: .6, full: .0, sign: '?' }); }
  square(...top, 150, { on: .5 + .4 * k, full: 1, c: blend('#cfd5de', C.gold, k), sign: k > .5 ? '?' : '≡' });
  for (const [i, x] of xs.entries()) { const got = back(seg(t, .68, .78)) * k; circle(x, low, 128, { on: .35 + .5 * got, c: blend(C.ink, cols[i], got * .0) }); const same = 1 - soft(seg(t, .4, .5)); if (same * (t < .92 ? 1 : 0) > 0) { card(x - 58, low + 96, 116, 84, { r: 16, a: same * soft(seg(t, .02, .1)), c: '#8b95a3' }); bars(x - 36, low + 122, 72, [1, .6], { h: 9, gap: 12, a: .8 * same * soft(seg(t, .02, .1)) }); } if (got > 0) square(x, low + 146, 100 * got, { c: cols[i], on: .8, full: 1, sign: ['⌂', '~', '★'][i] }); }
});
/* ---------- two trees, tended together ---------- */
{
  const r = rnd(9), T = side => { const a = [], put = (x, y, s, from, born) => { a.push({ x, y, s, from, born, p: r() }); return a.length - 1; }, X = side ? 770 : 310; const root = put(X, 830, 92, -1, 0), l1 = [put(X - 118, 640, 76, root, 0), put(X + 118, 640, 76, root, 0)]; for (const [i, p] of l1.entries()) for (let j = 0; j < 2; j++) { const q = put(X - 118 + i * 236 + (j ? 62 : -62), 450 - (j ? 24 : 0), 60, p, i === 1 && j === 1 ? .16 : 0); if ((i + j) % 2 === side % 2) put(X - 118 + i * 236 + (j ? 78 : -78), 290 + 16 * j, 46, q, side ? .62 : .38); } return a; }, one = T(0), two = T(1), ties = [[0, 0, 0], [2, 1, .1], [4, 3, .3], [5, 4, .74], [1, 2, .5]];
  film('trees', 10, t => {
    ground(t, { top: '#0e1330', at: .3, light: .22 }); const gone = 1 - soft(seg(t, .95, 1)), is = n => (n.born ? back(seg(t, n.born, n.born + .07)) * gone : 1), sway = n => 7 * wave(t, 1, n.p);
    for (const [a, c] of [[one, C.gold], [two, C.ink]]) for (const n of a) if (n.from >= 0) { const m = a[n.from], p = down(m.x + sway(m), m.y - m.s / 2, n.x + sway(n), n.y + n.s / 2); link(p, { c, a: .5, w: 5, to: n.born ? io(seg(t, n.born - .06, n.born + .02)) * gone : 1 }); run(p, fr(t * 3 + n.p) * 1.6, { c, r: 30, a: .8 * is(n) }); }
    for (const [a, b, at] of ties) { const m = one[a], n = two[b]; if (!m || !n) continue; const k = (at ? io(seg(t, at, at + .1)) * gone : 1), p = across(m.x + m.s / 2 + sway(m), m.y, n.x - n.s / 2 + sway(n), n.y, .5); link(p, { c: C.blue, a: .55, w: 4, to: k }); if (k > .99) run(p, fr(t * 3 + a * .23), { c: C.blue, r: 30 }); }
    for (const n of one) square(n.x + sway(n), n.y, n.s * is(n), { on: .4 + .4 * Math.max(0, wave(t, 2, n.p)), full: n.from < 0 ? 1 : 0 }); for (const n of two) circle(n.x + sway(n), n.y, n.s * is(n), { on: .3 + .4 * Math.max(0, wave(t, 2, n.p)), full: n.from < 0 ? 1 : 0 });
    // people and an AI model bring what is new
    for (const [list, c] of [[one, C.ink], [two, C.blue], [one, C.blue], [two, C.ink]].slice(0, 2)) for (const n of list) if (n.born) { const d = seg(t, n.born - .14, n.born); if (d > 0 && d < 1) { const x = mix(n.x < 540 ? -60 : W + 60, n.x, io(d)), y = mix(n.y - 170, n.y, io(d)); glow(x, y, 90, c, .8); list === one ? square(x, y, n.s, { a: .95 }) : circle(x, y, n.s, { a: .95 }); g.save(); g.strokeStyle = c; g.lineWidth = 4; g.globalAlpha = .9; g.beginPath(); g.arc(x, y, n.s * .92, 0, TAU); g.stroke(); g.restore(); } }
  });
}
/* ---------- one name, once ---------- */
{
  const cards = [[118, 226, .96, 'Moving to'], [632, 268, .8, 'Rain in'], [126, 900, .9, 'A desk in'], [660, 872, .7, 'Who is in']];
  film('names', 9, t => {
    ground(t, { top: '#0e1330', at: .29, light: .24 }); const c = [540, 600], beat = Math.max(0, wave(t, 3)) ** 2;
    for (const [i, [x, y, w, s]] of cards.entries()) { const cw = 300, ch = 132, bx = x + 6 * wave(t, 1, i * .17), by = y + 9 * wave(t, 1, i * .29), ex = bx + cw / 2, ey = by + (y < 500 ? ch : 0), p = down(ex, ey, c[0] + (x < 400 ? -70 : 70), c[1] + (y < 500 ? -104 : 104), .5); link(p, { c: C.gold, a: .4, w: 4 }); run(p, fr(t * 3 + i * .25), { r: 38 }); card(bx, by, cw, ch, { r: 22, c: '#343b48' }); const lit = Math.max(0, wave(t, 3, i * .25 + .2)); say(s, bx + 26, by + 44, { size: 32, w: 400, c: C.dim, align: 'left' }); say('@Vancouver', bx + 26, by + 88, { size: 38, w: 700, c: blend(C.ink, C.gold, .35 + .65 * lit), align: 'left' }); }
    for (let i = 0; i < 3; i++) { const q = fr(t * 3 + i / 3); g.save(); g.globalAlpha = .3 * (1 - q); g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); g.arc(...c, 126 + 170 * q, 0, TAU); g.stroke(); g.restore(); }
    circle(...c, 250 + 8 * beat, { on: .9, full: 1, sign: '' }); say('@Vancouver', c[0], c[1], { size: 42, w: 700, c: '#0a0a0a' });
  });
}
/* ---------- a step an AI model wrote waits for a person ---------- */
film('draft', 8, t => {
  ground(t, { top: '#0c1536', at: .26, light: .26 }); const line = ['“Two litres of water a day', 'is plenty out there.”'], full = line.join('').length, n = Math.floor(full * seg(t, .06, .42)), x = 110, y = 330, w = 860, h = 330, k = soft(seg(t, 0, .05)) * (1 - soft(seg(t, .95, 1)));
  g.save(); g.globalAlpha = k; const wait = soft(seg(t, .46, .54)), pulse = .5 + .5 * wave(t, 4); card(x, y, w, h, { c: blend(C.blue, C.gold, wait * pulse * .6), on: .22 + .2 * wait * pulse, tone: C.blue, r: 40, lw: 4 }); circle(x + 82, y + 82, 84, { c: C.blue, on: .8, full: 1, sign: 'AI', ink: '#04102a' }); say('A step from an AI model', x + 146, y + 84, { size: 36, w: 600, c: '#a9c4ff', align: 'left' });
  let left = n; for (const [i, s] of line.entries()) { const part = s.slice(0, Math.max(0, left)); say(part, x + 48, y + 186 + i * 66, { size: 52, w: 600, align: 'left' }); if (left >= 0 && left <= s.length && t < .44 && fr(t * 16) < .6) { const cw = wide(part, { size: 52, w: 600 }); g.fillStyle = C.blue; g.fillRect(x + 52 + cw, y + 160 + i * 66, 5, 54); } left -= s.length; }
  // and the person it waits for
  const px = 540, py = y + h + 210; link(straight(px, y + h, px, py - 76), { c: C.gold, a: .7 * wait, w: 6, dash: [4, 18], to: wait }); for (let i = 0; i < 3; i++) { const q = fr(t * 4 + i / 3); g.save(); g.globalAlpha *= .5 * (1 - q) * wait; g.strokeStyle = C.gold; g.lineWidth = 5; g.beginPath(); g.arc(px, py, 74 + 120 * q, 0, TAU); g.stroke(); g.restore(); } circle(px, py, 140 * (.8 + .2 * wait), { on: .3 + .6 * wait, full: wait, a: .35 + .65 * wait }); g.restore();
});
/* ---------- what is made fast passes by somebody who decides ---------- */
{
  const r = rnd(31), all = Array.from({ length: 18 }, (_, i) => ({ p: i / 18, x: (r() - .5) * 560, keep: ![2, 5, 9, 13, 16].includes(i), s: 62 + r() * 30, w: r() }));
  film('gate', 9, t => {
    ground(t, { top: '#0d1534', at: .3, light: .22 }); const cx = 540, cy = 560, R = 168; for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = .13 - i * .03; g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, R + 90 + i * 100, (R + 90 + i * 100) * .3, 0, 0, TAU); g.stroke(); g.restore(); }
    const paint = front => { for (const m of all) { const q = fr(m.p + t), y = mix(1500, 60, q), near = clamp(1 - Math.abs(y - cy) / 420), x = cx + m.x * (1 - soft(near) * .96) + 10 * wave(t, 1, m.w), after = y < cy, lit = soft(clamp((cy + 40 - y) / 120)); if ((y < cy) === front) continue; let a = Math.min(1, seg(q, 0, .1) * 1, (1 - q) / .12), s = m.s; if (!m.keep && after) { a *= 1 - soft(clamp((cy - y) / 190)); s *= 1 - .5 * clamp((cy - y) / 190); } const c = after ? (m.keep ? blend(C.blue, C.gold, lit) : blend(C.blue, '#5a6472', lit)) : C.blue; square(x, y, s, { c, on: .4 + (after && m.keep ? .4 : 0), full: after && m.keep ? lit : 0, a }); } };
    paint(true); glow(cx, cy, 380, C.gold, .26); g.save(); g.lineWidth = 16; g.strokeStyle = C.ink; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke(); g.lineWidth = 6; g.strokeStyle = C.gold; g.beginPath(); g.arc(cx, cy, R + 26, TAU * t * 2, TAU * t * 2 + 1.5); g.stroke(); g.beginPath(); g.arc(cx, cy, R + 26, TAU * t * 2 + Math.PI, TAU * t * 2 + Math.PI + 1.5); g.stroke(); g.restore(); paint(false);
    circle(cx + R * .92, cy - R * .92, 104, { on: .7, full: 1 });
  });
}
/* ---------- a field of names, and one that is still free ---------- */
{
  const r = rnd(55), kinds = new Map(); const kind = (i, j) => { const k = i + ':' + j; if (!kinds.has(k)) kinds.set(k, [r(), r(), r()]); return kinds.get(k); };
  film('place', 9, t => {
    ground(t, { top: '#0e1330', at: .24, light: .26 }); const hor = 250, cx = 540, step = 1; const rows = 13;
    for (let j = rows; j >= 1; j--) { const z = j - fr(t * 2) * 0 + 0.2, k = 1 / (z * .34 + .3), y = hor + 560 * k * .62, s = 104 * k * .8; if (y > H + 100) continue; for (let i = -9; i <= 9; i++) { const x = cx + i * 150 * k * .95; if (x < -80 || x > W + 80) continue; const [a, b, c] = kind(i, j); if (i === 0 && j === 4) continue; const lit = Math.max(0, wave(t, 1, a + b)) ** 6, fade = clamp(1.25 - j / rows); (a > .5 ? square : circle)(x, y, s * (.7 + .3 * c), { a: (.2 + .5 * fade) * (.55 + .45 * b), on: .1 + lit, full: lit * .9, sign: s > 40 ? undefined : '' }); } }
    const z = 4.2, k = 1 / (z * .34 + .3), y = hor + 560 * k * .62, yy = y - 190 + 14 * wave(t, 2), p = .5 + .5 * wave(t, 2), beam = g.createLinearGradient(0, yy, 0, y + 20); beam.addColorStop(0, hex(C.gold, .5)); beam.addColorStop(1, hex(C.gold, .06)); g.fillStyle = beam; g.beginPath(); g.moveTo(cx - 60, yy); g.lineTo(cx + 60, yy); g.lineTo(cx + 40, y); g.lineTo(cx - 40, y); g.closePath(); g.fill(); g.save(); g.strokeStyle = C.gold; g.lineWidth = 5; g.globalAlpha = .8; g.beginPath(); g.ellipse(cx, y, 58 + 40 * fr(t * 3), 18 + 12 * fr(t * 3), 0, 0, TAU); g.stroke(); g.restore();
    circle(cx, yy, 210, { c: C.gold, on: .8 + .2 * p, full: .95, sign: '' }); say('@you', cx, yy - 2, { size: 68, w: 700, c: '#0a0a0a' });
  });
}
/* ---------- the database: one table that only grows, and three small ones that hold what stands ---------- */
const MONO = 'Roboto Mono', KIND = { u: ['@', C.ink], p: ['#', C.gold], l: ['—', C.blue], x: ['×', C.red] };
const rowIn = (x, y, w, h, kind, { a = 1, on = 0, n = '', off = false, words = [.9, .5] } = {}) => { if (a <= 0) return; const [s, c] = KIND[kind]; g.save(); g.globalAlpha *= a; box(x, y, w, h, 10); g.fillStyle = on ? blend('#111522', c, .16 * on) : '#111522'; g.fill(); g.lineWidth = 2; g.strokeStyle = on ? blend('#262c3a', c, on) : '#262c3a'; g.stroke(); if (on) glow(x + w / 2, y + h / 2, w * .5, c, .3 * on); if (n) say(n, x + 16, y + h / 2 + 1, { size: h * .4, w: 500, font: MONO, c: off ? '#4a5262' : C.dim, align: 'left' }); const nx = n ? x + 16 + wide(n, { size: h * .4, w: 500, font: MONO }) + 22 : x + 24; if (kind === 'p') { box(nx, y + h * .24, h * .52, h * .52, h * .14); g.strokeStyle = off ? '#4a5262' : c; g.stroke(); } else if (kind === 'u') { g.beginPath(); g.arc(nx + h * .26, y + h / 2, h * .26, 0, TAU); g.strokeStyle = off ? '#4a5262' : c; g.stroke(); } say(s, nx + h * .26, y + h / 2 + 1, { size: h * .36, w: 700, c: off ? '#4a5262' : c }); g.fillStyle = off ? '#2b3140' : '#5d6880'; const bx = nx + h * .8; let q = bx; for (const k of words) { const bw = (x + w - 18 - bx) * k * .5; box(q, y + h * .4, bw, h * .2, h * .1); g.fill(); q += bw + 12; } if (off) { g.strokeStyle = '#6b7488'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(nx, y + h / 2); g.lineTo(x + w - 18, y + h / 2); g.stroke(); } g.restore(); };
{
  const order = ['u', 'p', 'l', 'p', 'l', 'u', 'l', 'p'], X = 118, TW = 420, RH = 58, base = 1010, cache = { u: ['active_entities', 206], p: ['active_intents', 476], l: ['active_links', 746] }, CX = 620, CW = 350;
  film('tables', 8, t => {
    ground(t, { top: '#0d1534', at: .28, light: .2 }); const N = order.length, at = t * N, i0 = Math.floor(at), f = at - i0, slide = soft(clamp(f / .35));
    say('interactions', X, 128, { size: 40, w: 700, font: MONO, align: 'left', c: C.ink }); g.save(); g.beginPath(); g.rect(0, 160, W, base + 80 - 160); g.clip();
    for (let k = 0; k < 16; k++) { const j = i0 - k, y = base - (k + slide) * (RH + 10) + (RH + 10), kind = order[((j % N) + N) % N], fresh = k === 0 ? 1 - f : 0; if (y < 90) continue; const num = 6238700 + ((j % 64) + 64) % 64; rowIn(X, y, TW, RH, kind, { a: clamp((y - 150) / 160) * (k === 0 ? slide : 1), on: fresh, words: [[.9, .6], [.5, .9], [.8, .8], [.6, .4]][((j % 4) + 4) % 4] }); } g.restore();
    for (const [kind, [name, y]] of Object.entries(cache)) { const c = KIND[kind][1], hit = order[i0 % N] === kind ? Math.sin(Math.PI * clamp((f - .38) / .6)) : 0; say(name, CX, y - 26, { size: 34, w: 700, font: MONO, align: 'left', c: blend(C.dim, c, .45 + .55 * hit) }); card(CX, y, CW, 186, { r: 22, c: blend('#2a3040', c, .3 + .7 * hit), on: .3 * hit, tone: c }); const spot = i0 % 3; for (let q = 0; q < 3; q++) rowIn(CX + 14, y + 14 + q * 54, CW - 28, 48, kind, { on: q === spot ? hit : 0, words: [[.8, .5], [.5, .9], [.7, .7]][(q + (q === spot ? i0 : 0)) % 3] });
      if (order[i0 % N] === kind && f > .22 && f < .62) { const p = across(X + TW + 4, base + 28 - 0, CX - 6, y + 38 + spot * 54, .5); link(p, { c, a: .35, w: 4 }); run(p, clamp((f - .22) / .36), { c, r: 60, tail: .3 }); } }
  });
  film('append', 9, t => {
    ground(t, { top: '#0d1534', at: .28, light: .2 }); const x = 112, w = 780, h = 84, gap = 14, top = 236, k = soft(seg(t, .5, .6)) * (1 - soft(seg(t, .95, 1))), rows = [['p', '6 238 741', [.7, .5]], ['l', '6 238 742', [.9, .4]], ['u', '6 238 743', [.5, .7]], ['p', '6 238 744', [.8, .8]], ['l', '6 238 745', [.6, .5]]];
    say('interactions', x, 180, { size: 44, w: 700, font: MONO, align: 'left' }); rows.forEach(([kind, n, words], i) => rowIn(x, top + i * (h + gap), w, h, kind, { n, words, off: i === 0 && k > .5, on: 0 }));
    const y = top + 5 * (h + gap), d = back(seg(t, .16, .28)) * (1 - soft(seg(t, .95, 1))); if (d > 0) { g.save(); g.translate(0, (1 - d) * 60); rowIn(x, y, w, h, 'p', { n: '6 238 746', words: [.9, .9], a: clamp(d), on: .5 + .5 * Math.sin(Math.PI * seg(t, .16, .5)) }); g.restore(); }
    const p = [x + w, y + h / 2, x + w + 104, y + h / 2, x + w + 104, top + h / 2, x + w + 6, top + h / 2]; const s = io(seg(t, .34, .54)); if (s > 0) { link(p, { c: C.gold, a: .85 * (1 - soft(seg(t, .95, 1))), w: 6, to: s }); if (s < 1) glow(...bez(p, s), 70, C.gold, .9); } if (k > 0) { say('replaces', x + w - 24, y + h + 50, { size: 38, w: 700, font: MONO, c: C.gold, a: k, align: 'right' }); }
    for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = .5 - i * .15; g.setLineDash([12, 12]); box(x, y + (h + gap) * (i + 1) + 70, w, h, 10); g.strokeStyle = '#2c3344'; g.lineWidth = 2; g.stroke(); g.restore(); }
  });
}
/* ---------- the thirteen fields of one interaction ---------- */
{
  const F = [['id', '6 238 746'], ['time', '31 Dec, 15:04'], ['entity_domain', 'the site'], ['entity_app', 'the app'], ['entity_creator', 'who'], ['entity_type', 'what kind'], ['entity_in', '@'], ['entity_out', '@'], ['intent_in', '#'], ['intent_out', '#'], ['num', 'its place'], ['value', 'its words'], ['replaces', 'the one before']];
  film('fields', 13, t => {
    ground(t, { top: '#0d1534', at: .3, light: .2 }); const x = 130, w = 820, y0 = 150, h = 62, now = t * 13; card(x - 26, y0 - 26, w + 52, F.length * h + 52, { r: 34, on: .14, tone: C.blue }); for (const [i, [n, v]] of F.entries()) { const d = Math.min(Math.abs(now - i - .5), 13 - Math.abs(now - i - .5)), k = soft(clamp(1.3 - d)), c = /^entity/.test(n) ? C.ink : /^intent/.test(n) ? C.gold : '#a9c4ff', y = y0 + i * h; if (k > 0) { box(x - 10, y + 3, w + 20, h - 6, 12); g.fillStyle = hex(c, .14 * k); g.fill(); glow(x + w / 2, y + h / 2, 420, c, .1 * k); } say(n, x + 14, y + h / 2, { size: 36, w: 500, font: MONO, c: blend('#8b95a3', c, .35 + .65 * k), align: 'left' }); say(v, x + w - 14, y + h / 2, { size: 36, w: 600, c: blend('#6f7a8c', C.ink, k), align: 'right' }); if (i) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, y, w, 2); } }
  });
}
/* ---------- four kinds of link ---------- */
film('links', 8, t => {
  ground(t, { top: '#0e1330', at: .3, light: .22 }); const L = [['Follows', 'c', 'c', 'one entity to another'], ['Views', 'c', 's', 'a member to an intent'], ['Mentions', 's', 'c', 'an intent to an entity'], ['Ideas', 's', 's', 'one intent to the next']];
  L.forEach(([name, a, b, says], i) => { const y = 250 + i * 218, k = fr(t * 2 - i * .125), hot = Math.max(0, Math.sin(Math.PI * clamp(k * 1.4))), x1 = 250, x2 = 830, p = [x1 + 70, y, mix(x1, x2, .35), y - 46, mix(x1, x2, .65), y + 46, x2 - 70, y]; link(p, { c: C.ink, a: .3, w: 5 }); run(p, k * 1.35, { c: a === 's' ? C.gold : C.ink, r: 56, tail: .24 }); const put = (kind, x, on) => (kind === 's' ? square : circle)(x, y, 120, { on: .35 + .55 * on, full: on }); put(a, x1, Math.max(0, 1 - k * 3)); put(b, x2, Math.max(0, Math.sin(Math.PI * clamp((k - .6) / .4)))); say(name, 540, y - 62, { size: 46, w: 700 }); });
});
/* ---------- why a page is quick: it asks the small tables, and what is asked often is held ready ---------- */
film('fast', 7, t => {
  ground(t, { top: '#0d1534', at: .22, light: .22 }); const page = [300, 210, 480, 270], y = 640, xs = [250, 540, 830], ks = ['u', 'p', 'l'], n = ['active_entities', 'active_intents', 'active_links']; card(...page, { r: 28, c: C.ink, lw: 4, on: .16, tone: C.ink }); g.fillStyle = '#1b2130'; box(page[0], page[1], page[2], 52, 28); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = ['#ff6b6b', C.gold, C.green][i]; g.beginPath(); g.arc(page[0] + 34 + i * 28, page[1] + 26, 8, 0, TAU); g.fill(); }
  const beat = fr(t * 3), full = clamp((beat - .42) / .1) * (1 - clamp((beat - .92) / .08)); bars(page[0] + 40, page[1] + 92, 400, [.55, 1, .9, .7], { h: 20, gap: 22, c: C.ink, a: .14 + .7 * full });
  xs.forEach((x, i) => { const p = down(540 + (i - 1) * 120, page[1] + page[3] + 8, x, y - 70), c = KIND[ks[i]][1]; link(p, { c, a: .3, w: 5 }); if (beat < .24) run(p, beat / .22, { c: C.ink, r: 44 }); if (beat > .2 && beat < .46) run(p, 1 - (beat - .2) / .24, { c, r: 60, tail: -.2 }); const hit = Math.max(0, 1 - Math.abs(beat - .22) * 7); card(x - 130, y - 62, 260, 170, { r: 22, c: blend('#2a3040', c, .35 + .65 * hit), on: .35 * hit, tone: c }); for (let q = 0; q < 3; q++) rowIn(x - 118, y - 50 + q * 49, 236, 44, ks[i], { on: q === 1 ? hit : 0, words: [.7, .6] }); say(n[i], x, y + 146, { size: 28, w: 600, font: MONO, c: C.dim }); });
  g.save(); g.globalAlpha = .32; for (let i = 0; i < 9; i++) rowIn(250, 900 + i * 66, 580, 54, ['u', 'p', 'l'][i % 3], { words: [.8, .7], a: 1 - i / 9 }); g.restore();
});
/* ---------- plain text, two signs, and what they become ---------- */
film('marks', 10, t => {
  ground(t, { top: '#0e1330', at: .26, light: .22 }); const L = [['How to brew filter coffee', 0], ['Six steps, about four minutes.', 1], ['@CoffeeClub', 2], ['#GrindTheBeans', 3], [';@Members', 4]], x = 150, y0 = 270, gap = 84, k = 1 - soft(seg(t, .95, 1)), typed = L.map(l => l[0].length), all = typed.reduce((a, b) => a + b, 0); let left = Math.floor(all * seg(t, .03, .46));
  g.save(); g.globalAlpha = k * soft(seg(t, 0, .03)); card(x - 44, y0 - 84, 620, 520, { r: 32, c: '#343b48' }); for (const [s, i] of L) { const part = s.slice(0, Math.max(0, left)), sign = i > 1, c = i === 2 ? C.ink : i === 3 ? C.gold : '#a9c4ff', y = y0 + i * gap, done = left >= s.length; say(part, x, y, { size: i ? 38 : 44, w: i > 1 ? 700 : i ? 400 : 700, font: MONO === '' ? '' : 'Source Sans 3', c: sign ? c : i ? '#c3cad6' : C.ink, align: 'left' }); if (left >= 0 && left < s.length && t < .48) { g.fillStyle = C.gold; g.fillRect(x + 4 + wide(part, { size: i ? 38 : 44, w: i > 1 ? 700 : i ? 400 : 700 }), y - 24, 5, 48); }
    if (sign && done) { const born = [0, 0, .34, .42, .48][i], d = seg(t, born, born + .12), nx = 880, ny = 330 + (i - 2) * 210, p = across(x + wide(part, { size: 38, w: 700 }) + 16, y, nx - 72, ny, .5); link(p, { c, a: .6, w: 5, to: io(d) }); if (d >= 1) run(p, fr(t * 4 + i * .3), { c, r: 38 }); const q = back(seg(t, born + .08, born + .16)); if (i === 2) circle(nx, ny, 128 * q, { on: .6, full: 0 }); if (i === 3) square(nx, ny, 122 * q, { on: .7 }); if (i === 4 && q > 0) { circle(nx, ny, 128 * q, { on: .5, c: '#a9c4ff', sign: '' }); for (const [a, b, s] of [[-24, -8, 34], [24, -8, 34], [0, 22, 34]]) { g.fillStyle = '#a9c4ff'; g.beginPath(); g.arc(nx + a * q, ny + b * q, s * .5 * q, 0, TAU); g.fill(); } } } left -= s.length; } g.restore();
});
/* ---------- what an AI model is told follows what is named ---------- */
{
  const r = rnd(17), its = Array.from({ length: 7 }, (_, i) => { const a = -Math.PI * .98 + i * Math.PI * .96 / 6; return [540 + Math.cos(a) * 330, 470 + Math.sin(a) * 270, r()]; });
  film('context', 8, t => {
    ground(t, { top: '#0d1534', at: .26, light: .24 }); const e = [540, 480], m = [540, 960], k = fr(t * 2), pull = clamp((k - .18) / .5); for (const [i, [x, y, p]] of its.entries()) { const l = straight(x, y, ...e), hot = clamp(Math.sin(Math.PI * clamp((k - .1 - i * .02) / .4))); link(l, { c: C.gold, a: .3 + .4 * hot, w: 4 }); run(l, clamp((k - .16 - p * .08) / .3), { r: 46 }); square(x + 5 * wave(t, 1, p), y + 6 * wave(t, 1, p + .3), 84, { on: .3 + .6 * hot, full: hot * .9 }); }
    const l2 = straight(e[0], e[1] + 90, m[0], m[1] - 96); link(l2, { c: C.gold, a: .5, w: 7 }); for (let i = 0; i < 4; i++) run(l2, clamp((k - .42 - i * .06) / .26), { r: 56 }); const hit = Math.sin(Math.PI * clamp((k - .55) / .45)); circle(...e, 170, { on: .7, full: 1 }); for (let i = 0; i < 2; i++) { const q = fr(k + i * .5); g.save(); g.globalAlpha = .4 * (1 - q); g.strokeStyle = C.blue; g.lineWidth = 4; g.beginPath(); g.arc(...m, 90 + 110 * q, 0, TAU); g.stroke(); g.restore(); } circle(...m, 176, { c: C.blue, on: .5 + .5 * hit, full: .35 + .65 * hit, sign: 'AI', ink: hit > .3 ? '#04102a' : C.blue });
  });
}
/* ---------- programs and agents come in by their own doors ---------- */
film('doors', 8, t => {
  ground(t, { top: '#0e1330', at: .28, light: .24 }); const c = [540, 520], D = [['/api', 540, 215, C.green], ['/mcp', 232, 420, C.blue], ['/a2a', 848, 420, C.blue], ['.md', 300, 800, C.ink], ['/json', 780, 800, C.gold]]; for (const [i, [n, x, y, col]] of D.entries()) { const p = straight(x, y, ...c); link(p, { c: col, a: .35, w: 5 }); run(p, fr(t * 3 + i * .2), { c: col, r: 44 }); run(p, 1 - fr(t * 3 + i * .2 + .5), { c: C.gold, r: 38 }); const w = 210, h = 96, hot = Math.max(0, wave(t, 3, i * .2 + .25)); card(x - w / 2, y - h / 2, w, h, { r: 26, c: col, on: .14 + .2 * hot, tone: col, fill: '#0c0f19' }); say(n, x, y, { size: 46, w: 700, font: MONO, c: col }); }
  glow(...c, 300, C.gold, .4); const s = 190; g.save(); g.translate(...c); g.beginPath(); g.arc(0, 0, s / 2, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(0, 0, s / 2, Math.PI / 2, -Math.PI / 2); g.fillStyle = C.gold; g.fill(); say('#', -s * .235, 2, { size: s * .44, w: 700, c: '#0a0a0a' }); say('@', s * .235, 0, { size: s * .4, w: 700, c: '#0a0a0a' }); g.restore();
});
/* ---------- who may read ---------- */
{
  const r = rnd(41), folk = Array.from({ length: 12 }, (_, i) => ({ a: TAU * i / 12 + r() * .2, in: i % 3 === 0, p: r() })); film('readers', 9, t => {
    ground(t, { top: '#0e1330', at: .28, light: .24 }); const c = [540, 540], R = 250; for (const f of folk) { const q = fr(t * 2 + f.p), d = f.in ? mix(560, 118, soft(clamp(q * 1.5))) : (q < .5 ? mix(560, R + 58, soft(q * 2)) : mix(R + 58, 560, soft(q * 2 - 1))), x = c[0] + Math.cos(f.a) * d, y = c[1] + Math.sin(f.a) * d * .98, a = Math.min(1, q * 8, (1 - q) * 8); if (f.in && Math.abs(d - R) < 60) glow(c[0] + Math.cos(f.a) * R, c[1] + Math.sin(f.a) * R, 120, C.gold, .8 * a); if (!f.in && Math.abs(q - .5) < .12) glow(c[0] + Math.cos(f.a) * R, c[1] + Math.sin(f.a) * R, 100, C.red, .7 * (1 - Math.abs(q - .5) / .12)); circle(x, y, 74, { a, on: .3 + (f.in ? .3 : 0), c: f.in ? C.ink : '#7c8698', full: f.in ? 1 : 0 }); }
    g.save(); g.strokeStyle = C.gold; g.lineWidth = 8; g.setLineDash([34, 18]); g.lineDashOffset = -t * 52 * 6; g.beginPath(); g.arc(...c, R, 0, TAU); g.stroke(); g.restore(); square(...c, 170, { on: .9, full: 1 });
  });
}
/* ---------- a Mench of your own ---------- */
{
  const T = [[0, 0, 96, -1], [-100, -170, 74, 0], [100, -170, 74, 0], [-150, -330, 58, 1], [-50, -345, 58, 1], [60, -340, 58, 2], [150, -325, 58, 2]], paint = (x, y, k, a, c, extra) => { const all = [...T, ...extra]; for (const n of all) if (n[3] >= 0) link(down(x + all[n[3]][0] * k, y + all[n[3]][1] * k - 30 * k, x + n[0] * k, y + n[1] * k + 28 * k), { c, a: .55 * a * (n[4] ?? 1), w: 5 }); all.forEach((n, i) => (i % 2 ? circle : square)(x + n[0] * k, y + n[1] * k, n[2] * k * (n[4] ?? 1), { c, on: .4, a, full: i ? 0 : 1 })); }; film('fork', 9, t => {
    ground(t, { top: '#0e1330', at: .3, light: .22 }); const out$ = 1 - soft(seg(t, .94, 1)), k = io(seg(t, .12, .34)) * out$, grow = (a, b) => back(seg(t, a, b)) * out$; paint(mix(540, 300, k), 800, mix(1.18, .94, k), 1, C.gold, []); if (k > 0) { glow(mix(540, 780, k), 640, 380, C.blue, .3 * k * (1 - seg(t, .3, .5))); paint(mix(540, 780, k), 800, mix(1.18, .94, k), k, '#a9c4ff', [[-190, -470, 50, 3, grow(.46, .54)], [-70, -490, 50, 4, grow(.56, .64)], [70, -488, 50, 5, grow(.66, .74)], [200, -462, 50, 6, grow(.76, .84)]]); }
  });
}
/* ---------- a question and two answers: that is a tree ---------- */
{
  film('first', 9, t => {
    ground(t, { top: '#0e1330', at: .26, light: .24 }); const out$ = 1 - soft(seg(t, .95, 1)), Q = 'Coffee or tea?', n = Math.floor(Q.length * seg(t, .04, .24)), a = [[300, 640, 'Coffee', .36, 'Grind it just before'], [780, 640, 'Tea', .46, 'Not with boiling water']]; g.save(); g.globalAlpha = out$; card(210, 250, 660, 150, { r: 34, c: C.gold, on: .3, lw: 5 }); say(Q.slice(0, n), 256, 325, { size: 62, w: 700, align: 'left' }); if (t < .3 && fr(t * 18) < .6) { g.fillStyle = C.gold; g.fillRect(262 + wide(Q.slice(0, n), { size: 62, w: 700 }), 292, 6, 66); }
    for (const [i, [x, y, s, b, more]] of a.entries()) { const d = io(seg(t, b - .08, b)), k = back(seg(t, b - .02, b + .07)), p = down(540 + (i ? 120 : -120), 404, x, y - 62); link(p, { c: C.gold, a: .8, w: 6, to: d }); if (t > .66) run(p, fr((t - .66) * 6 + i * .5), { r: 42 }); if (k > 0) { g.save(); g.translate(x, y); g.scale(k, k); card(-170, -56, 340, 112, { r: 30, c: C.ink, on: .16, tone: C.ink, lw: 4 }); say(s, 0, 2, { size: 50, w: 700 }); g.restore(); } const m = back(seg(t, .58 + i * .06, .66 + i * .06)), p2 = down(x, y + 62, x, y + 186); link(p2, { c: C.ink, a: .5, w: 5, to: io(seg(t, .54 + i * .06, .6 + i * .06)) }); if (m > 0) { g.save(); g.translate(x, y + 250); g.scale(m, m); card(-190, -56, 380, 112, { r: 26, c: '#3b4456' }); say(more, 0, 2, { size: 34, w: 600, c: '#c3cad6' }); g.restore(); } } g.restore();
  });
}
/* ---------- people come by, and every answer stands in one table ---------- */
{
  const r = rnd(73), folk = Array.from({ length: 16 }, (_, i) => ({ p: i / 16, side: r() < .6 ? 0 : 1, w: r() })); film('sheet', 8, t => {
    ground(t, { top: '#0e1330', at: .26, light: .24 }); const q = [540, 240], a = [[300, 520], [780, 520]]; for (const [x, y] of a) link(down(q[0], q[1] + 58, x, y - 52), { c: C.gold, a: .5, w: 6 }); for (const f of folk) { const k = fr(t * 2 + f.p), [x, y] = a[f.side], p = down(q[0], q[1] + 58, x, y - 52); if (k < .5) { const [u, v] = bez(p, soft(k * 2)); circle(u, v, 46, { on: .3, full: 1, a: Math.min(1, k * 14) }); } else { const p2 = down(x, y + 52, mix(200, 880, f.p), 740); if (k < .8) { const [u, v] = bez(p2, soft((k - .5) / .3)); glow(u, v, 44, f.side ? C.blue : C.gold, .9); } } }
    square(...q, 124, { on: .7, full: 1, sign: '?' }); square(...a[0], 108, { on: .5, sign: 'A' }); square(...a[1], 108, { on: .5, sign: 'B', c: C.blue }); card(130, 740, 820, 380, { r: 28, c: '#343b48' }); for (let i = 0; i < 5; i++) { const y = 772 + i * 66, side = [0, 1, 0, 0, 1][i], hit = Math.max(0, wave(t, 2, -i * .2)) ** 3; circle(192, y + 24, 44, { on: .2 + .6 * hit, full: hit }); bars(236, y + 14, 260, [[.8, .6, .9, .5, .7][i]], { h: 20, a: .4 }); box(560, y, 150, 48, 24); g.fillStyle = hex(side ? C.blue : C.gold, .2 + .7 * hit); g.fill(); say(side ? 'B' : 'A', 635, y + 25, { size: 30, w: 700, c: hit > .5 ? '#0a0a0a' : side ? C.blue : C.gold }); bars(750, y + 14, 150, [[.5, .9, .7, .4, .8][i]], { h: 20, a: .3 }); }
  });
}
/* ---------- one intent, a person, a day, and it is done ---------- */
film('task', 8, t => {
  ground(t, { top: '#0e1330', at: .26, light: .24 }); const out$ = 1 - soft(seg(t, .95, 1)), done = back(seg(t, .74, .82)) * out$; g.save(); g.globalAlpha = .25 + .75 * out$; card(150, 330, 780, 380, { r: 44, c: blend('#3b4456', C.green, clamp(done)), on: .16 + .24 * done, tone: done > .2 ? C.green : C.gold, lw: 5 }); square(256, 436, 120, { on: .5, full: 1 }); say('Bring the shade cloth', 344, 414, { size: 54, w: 700, align: 'left' }); bars(346, 462, 460, [.9], { h: 16, a: .35 }); g.restore();
  const p1 = back(seg(t, .2, .3)) * out$, p2 = back(seg(t, .4, .5)) * out$; circle(mix(1180, 262, io(seg(t, .12, .3))), 610, 100, { on: .5, full: 1, a: out$ * clamp(p1 * 3) }); if (p2 > 0) { g.save(); g.translate(500, 610); g.scale(p2, p2); card(-120, -46, 240, 92, { r: 46, c: C.gold, on: .2 }); say('Fri 9:00', 0, 1, { size: 42, w: 700, c: C.gold }); g.restore(); } if (done > 0) { g.save(); g.translate(820, 610); g.scale(done, done); glow(0, 0, 150, C.green, .7); g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.fillStyle = C.green; g.fill(); g.strokeStyle = '#04150d'; g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-24, 2); g.lineTo(-6, 21); g.lineTo(27, -19); g.stroke(); g.restore(); }
});
/* ---------- several AI models, one question, one that is picked ---------- */
film('models', 9, t => {
  ground(t, { top: '#0c1536', at: .26, light: .26 }); const q = [540, 240], M = [[246, 640, 'A', .82], [540, 700, 'B', .95], [834, 640, 'C', .7]], out$ = 1 - soft(seg(t, .95, 1)), pick = back(seg(t, .7, .8)) * out$; for (const [i, [x, y, n, l]] of M.entries()) { const p = down(q[0], q[1] + 66, x, y - 150), go = seg(t, .08, .22), write = seg(t, .24 + i * .05, .6 + i * .03); link(p, { c: C.blue, a: .45, w: 5 }); run(p, go, { c: C.gold, r: 56 }); const mine = i === 1 ? pick : 0; card(x - 136, y - 60, 272, 330, { r: 28, c: blend(blend('#2a3652', C.blue, .5), C.gold, clamp(mine)), on: .1 + .35 * mine, tone: mine ? C.gold : C.blue, lw: 4 + 3 * clamp(mine) }); circle(x, y - 98, 92, { c: C.blue, on: .5, full: 1, sign: n, ink: '#04102a' }); for (let j = 0; j < 6; j++) { const w = clamp(write * 6 - j) * [.9, 1, .75, .95, .6, .4][j] * l * out$; if (w > 0) bars(x - 104, y - 8 + j * 40, 208, [w], { h: 16, c: C.ink, a: .55 }); } }
  square(...q, 132, { on: .8, full: 1, sign: '?' }); if (pick > 0) { g.save(); g.translate(676, 640); g.scale(pick, pick); glow(0, 0, 120, C.gold, .8); g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fillStyle = C.gold; g.fill(); say('✓', 0, 4, { size: 54, w: 700, c: '#0a0a0a', font: 'DejaVu Sans' }); g.restore(); }
});
/* ---------- many sites, one Mench behind them ---------- */
film('sites', 9, t => {
  ground(t, { top: '#0e1330', at: .3, light: .24 }); const c = [540, 860], S = [[246, 330, C.green], [540, 250, C.gold], [834, 330, C.blue]]; for (const [i, [x, y, col]] of S.entries()) { const yy = y + 10 * wave(t, 1, i * .33), p = down(x, yy + 190, c[0], c[1] - 110); link(p, { c: col, a: .4, w: 6 }); run(p, 1 - fr(t * 3 + i * .33), { c: col, r: 50, tail: -.16 }); run(p, fr(t * 3 + i * .33 + .5), { c: C.ink, r: 40 }); card(x - 136, yy, 272, 186, { r: 24, c: col, on: .16, tone: col, lw: 4 }); g.fillStyle = hex(col, .22); box(x - 136, yy, 272, 40, 20); g.fill(); g.fillStyle = col; for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x - 116 + j * 22, yy + 20, 6, 0, TAU); g.fill(); } bars(x - 112, yy + 66, 224, [.7, 1, .5], { h: 16, gap: 20, c: C.ink, a: .5 }); }
  glow(...c, 360, C.gold, .4); for (let i = 0; i < 10; i++) { const a = TAU * (i / 10 + t / 5 * 1), x = c[0] + Math.cos(a) * 190, y = c[1] + Math.sin(a) * 74; if (Math.sin(a) < 0) (i % 2 ? circle : square)(x, y, 52, { on: .25, a: .7 }); } const s = 200; g.save(); g.translate(...c); g.beginPath(); g.arc(0, 0, s / 2, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(0, 0, s / 2, Math.PI / 2, -Math.PI / 2); g.fillStyle = C.gold; g.fill(); say('#', -s * .235, 2, { size: s * .44, w: 700, c: '#0a0a0a' }); say('@', s * .235, 0, { size: s * .4, w: 700, c: '#0a0a0a' }); g.restore(); for (let i = 0; i < 10; i++) { const a = TAU * (i / 10 + t / 5 * 1), x = c[0] + Math.cos(a) * 190, y = c[1] + Math.sin(a) * 74; if (Math.sin(a) >= 0) (i % 2 ? circle : square)(x, y, 60, { on: .35 }); }
});
/* ---------- one way opens into many ---------- */
film('ways', 10, t => {
  ground(t, { top: '#0e1330', at: .22, light: .24 }); const o = [540, 830]; for (let i = 0; i < 5; i++) { const x = 172 + i * 184, y = 290 + 60 * Math.abs(i - 2), p = [o[0], o[1], o[0], o[1] - 270, x, y + 270, x, y + 56], hot = Math.max(0, wave(t, 1, -i / 5)) ** 3; link(p, { c: C.gold, a: .22 + .6 * hot, w: 5 + 4 * hot }); run(p, fr(t * 3 + i * .37), { r: 46, a: .5 + .5 * hot }); (i % 2 ? circle : square)(x, y, 112 + 14 * hot, { on: .3 + .7 * hot, full: hot }); }
  glow(...o, 260, C.gold, .4); circle(...o, 130, { on: .7, full: 1 });
});
