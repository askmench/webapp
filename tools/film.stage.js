// https://mench.com/@12853345 Drawn Films
// The stage every film of Mench is drawn on: 1080 by 1920, t from 0 to 1 and round again, and what a film is drawn with. tools/film.js shows a film on it, frame by frame. What Mench is, in full: https://mench.com/about
'use strict';
const { document, OffscreenCanvas } = /** @type {any} */ (globalThis);      // what a browser gives a page
const W = 1080, H = 1920, TAU = Math.PI * 2;
const C = { bg: '#05060b', ink: '#f2f3f5', dim: '#8b95a3', line: '#2a2f38', gold: '#ffc21a', blue: '#5b93ff', red: '#ff6b6b', green: '#2fc487', night: '#0b0f2e' };
const cv = document.getElementById('c'), g = cv.getContext('2d', { alpha: false }); cv.width = W; cv.height = H;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
const soft = x => x * x * (3 - 2 * x), io = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out = x => 1 - Math.pow(1 - x, 3), back = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
const wave = (t, n = 1, p = 0) => Math.sin(TAU * (t * n + p)), fr = x => x - Math.floor(x);
const rnd = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const hex = (c, a = 1) => { const n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
const blend = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), m = s => Math.round(mix(x >> s & 255, y >> s & 255, k)); return '#' + ((1 << 24) + (m(16) << 16) + (m(8) << 8) + m(0)).toString(16).slice(1); };
// light, drawn once for each color and laid down as often as it is needed
const lamps = {}; const lamp = c => { if (!lamps[c]) { const o = new OffscreenCanvas(256, 256), x = o.getContext('2d'), r = x.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, hex(c, 1)); r.addColorStop(.18, hex(c, .55)); r.addColorStop(.45, hex(c, .16)); r.addColorStop(1, hex(c, 0)); x.fillStyle = r; x.fillRect(0, 0, 256, 256); lamps[c] = o; } return lamps[c]; };
const glow = (x, y, r, c = C.gold, a = 1) => { if (a <= 0 || r <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(a); g.drawImage(lamp(c), x - r, y - r, r * 2, r * 2); g.restore(); };
// the ground every diagram stands on: night, a little light from above, and dust that drifts
function ground(t, { top = '#10152e', low = C.bg, at = .3, tone = C.blue, light = .16 } = {}) {
  const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, top); b.addColorStop(.55, low); b.addColorStop(1, '#030408'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  glow(W / 2, H * at, W * 1.05, tone, light); dust(t);
}
const motes = (() => { const r = rnd(7); return Array.from({ length: 90 }, () => ({ x: r(), y: r(), s: .7 + r() * 2.4, n: 1 + Math.floor(r() * 2), a: .08 + r() * .3, p: r(), d: (r() - .5) * .06 })); })();
function dust(t, k = 1, c = '#cfd8ff') { g.fillStyle = c; for (const m of motes) { const y = fr(m.y - t * m.n * .5 * (m.n === 1 ? 2 : 1)), x = m.x + m.d * wave(t, 1, m.p); g.globalAlpha = m.a * k * Math.sin(Math.PI * y); g.beginPath(); g.arc(x * W, y * H, m.s, 0, TAU); g.fill(); } g.globalAlpha = 1; }
const say = (s, x, y, { size = 40, w = 600, c = C.ink, font = 'Source Sans 3', a = 1, align = 'center', base = 'middle', gap = 0 } = {}) => { g.save(); g.globalAlpha *= a; g.fillStyle = c; g.font = w + ' ' + size + 'px "' + font + '"'; g.textAlign = align; g.textBaseline = base; if (gap) g.letterSpacing = gap + 'px'; g.fillText(s, x, y); g.restore(); };
const wide = (s, { size = 40, w = 600, font = 'Source Sans 3' } = {}) => { g.save(); g.font = w + ' ' + size + 'px "' + font + '"'; const n = g.measureText(s).width; g.restore(); return n; };
const box = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/* An intent is a square, an entity a circle. on: how much it shines; full: it is filled */
function square(x, y, s, { c = C.gold, on = .5, full = 0, sign = '#', a = 1, lw = Math.max(2.5, s * .055), turn = 0, ink } = {}) {
  if (a <= 0 || s <= 0) return; g.save(); g.globalAlpha *= a; if (on > 0) glow(x, y, s * 1.7, c, on * .75); g.translate(x, y); g.rotate(turn); box(-s / 2, -s / 2, s, s, s * .26); g.fillStyle = full ? blend('#0c0e16', c, full) : '#0c0e16'; g.fill(); g.lineWidth = lw; g.strokeStyle = c; g.stroke();
  if (sign) say(sign, 0, s * .035, { size: s * .62, w: 700, c: ink || (full > .5 ? '#0a0a0a' : c) }); g.restore();
}
function circle(x, y, s, { c = C.ink, on = .35, full = 0, sign = '@', a = 1, lw = Math.max(2.5, s * .055), ink } = {}) {
  if (a <= 0 || s <= 0) return; g.save(); g.globalAlpha *= a; if (on > 0) glow(x, y, s * 1.6, c, on * .6); g.beginPath(); g.arc(x, y, s / 2, 0, TAU); g.fillStyle = full ? blend('#0c0e16', c, full) : '#0c0e16'; g.fill(); g.lineWidth = lw; g.strokeStyle = c; g.stroke();
  if (sign) say(sign, x, y - s * .02, { size: s * .56, w: 700, c: ink || (full > .5 ? '#0a0a0a' : c) }); g.restore();
}
// a link: a curve, how much of it is there, and a light that runs along it
const bez = (p, k) => { const [x0, y0, x1, y1, x2, y2, x3, y3] = p, u = 1 - k; return [u * u * u * x0 + 3 * u * u * k * x1 + 3 * u * k * k * x2 + k * k * k * x3, u * u * u * y0 + 3 * u * u * k * y1 + 3 * u * k * k * y2 + k * k * k * y3]; };
const down = (x0, y0, x1, y1, k = .5) => [x0, y0, x0, mix(y0, y1, k), x1, mix(y0, y1, 1 - k), x1, y1], across = (x0, y0, x1, y1, k = .5) => [x0, y0, mix(x0, x1, k), y0, mix(x0, x1, 1 - k), y1, x1, y1], straight = (x0, y0, x1, y1) => [x0, y0, mix(x0, x1, .33), mix(y0, y1, .33), mix(x0, x1, .67), mix(y0, y1, .67), x1, y1];
function link(p, { c = C.ink, a = .35, w = 4, to = 1, from = 0, dash = null } = {}) { if (a <= 0 || to <= from) return; g.save(); g.globalAlpha *= a; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; if (dash) g.setLineDash(dash); g.beginPath(); const n = 40; for (let i = 0; i <= n; i++) { const [x, y] = bez(p, mix(from, to, i / n)); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); }
function run(p, k, { c = C.gold, r = 26, a = 1, tail = .16 } = {}) { if (k <= 0 || k >= 1 || a <= 0) return; const fade = Math.sin(Math.PI * clamp(k)) ** .5 * a; for (let i = 0; i < 7; i++) { const q = k - tail * i / 7; if (q <= 0) break; const [x, y] = bez(p, q); glow(x, y, r * (1 - i / 9), c, fade * (1 - i / 8) * .9); } const [x, y] = bez(p, k); g.save(); g.globalAlpha *= fade; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * .2, 0, TAU); g.fill(); g.restore(); }
function card(x, y, w, h, { c = C.line, fill = 'rgba(14,17,27,.92)', r = 26, a = 1, lw = 3, on = 0, tone = C.gold } = {}) { if (a <= 0) return; g.save(); g.globalAlpha *= a; if (on) glow(x + w / 2, y + h / 2, Math.max(w, h) * .8, tone, on); box(x, y, w, h, r); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); g.restore(); }
const bars = (x, y, w, rows, { h = 14, gap = 16, c = C.dim, a = .5 } = {}) => { g.save(); g.globalAlpha *= a; g.fillStyle = c; rows.forEach((k, i) => { box(x, y + i * (h + gap), w * k, h, h / 2); g.fill(); }); g.restore(); };
const films = {}; const film = (name, seconds, draw) => { films[name] = { seconds, draw }; };
const show = (name, t) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; films[name].draw(t); };
/* ---------- a desert at the edge of the day: sky, sun, haze and dust that blows round and round ---------- */
const land = (() => {
  const w = 540, h = 960, o = document.createElement('canvas'); o.width = w; o.height = h; const gl = o.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}', fs = `precision highp float;varying vec2 v;uniform float t,dust,hor,stars,wind;uniform vec2 sun;uniform vec3 top,mid,low,glo,ga,gb;
  float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float ns(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float x0=mod(i.x,per),x1=mod(i.x+1.,per);return mix(mix(h1(vec2(x0,i.y)),h1(vec2(x1,i.y)),f.x),mix(h1(vec2(x0,i.y+1.)),h1(vec2(x1,i.y+1.)),f.x),f.y);}
  float fbm(vec2 p,float per){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p,per);p*=2.;per*=2.;a*=.5;}return s;}
  void main(){ float asp=9./16.;vec2 u=vec2(v.x,1.-v.y);float y=u.y;vec3 c;
    float d=length((u-sun)*vec2(asp,1.));
    if(y<hor){ float k=y/hor;c=mix(top,mid,smoothstep(0.,.72,k));c=mix(c,low,smoothstep(.55,1.,k)); }
    else { float k=(y-hor)/(1.-hor);c=mix(ga,gb,pow(k,.55));float cr=fbm(vec2(u.x*14./(.25+k*1.4),18./(.08+k)),64.);c*=.82+.36*cr;c+=glo*.32*exp(-pow((u.x-sun.x)*3.2/(.35+k*1.2),2.))*(1.-k)*(1.-k); }
    c+=glo*(.95*exp(-d*d*900.)+.5*exp(-d*7.)+.24*exp(-d*2.4));
    if(stars>0.&&y<hor){vec2 q=floor(u*vec2(150.,267.)),r=fract(u*vec2(150.,267.))-.5;float s=step(.9925,h1(q))*smoothstep(.36,.0,length(r));c+=s*stars*(.5+.5*sin(6.2831*(t*2.+h1(q+7.))))*pow(1.-y/hor,1.2);}
    float a=fbm(vec2(u.x*3.+t*6.*wind,u.y*9.),6.),b=fbm(vec2(u.x*6.+t*12.*wind+a*.8,u.y*22.+4.),12.);float band=exp(-pow((y-hor)*4.6,2.)),hz=dust*(.55*band+.26*smoothstep(hor-.32,hor+.1,y))*smoothstep(.28,.86,a*.62+b*.55);
    vec3 dc=mix(low,glo,.35);c=mix(c,dc,clamp(hz*1.25,0.,.9));
    c+= (h1(gl_FragCoord.xy+t)-.5)/200.;gl_FragColor=vec4(c,1.);}`;
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(x)); return x; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, w, h);
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }, U = n => gl.getUniformLocation(pr, n);
  return (t, s) => { for (const k of ['dust', 'hor', 'stars', 'wind']) gl.uniform1f(U(k), s[k]); gl.uniform1f(U('t'), t); gl.uniform2f(U('sun'), ...s.sun); for (const k of ['top', 'mid', 'low', 'glo', 'ga', 'gb']) gl.uniform3f(U(k), ...rgb(s[k])); gl.drawArrays(gl.TRIANGLES, 0, 3); g.imageSmoothingQuality = 'high'; g.drawImage(o, 0, 0, W, H); };
})();
// mountains far off, one behind the other
const hills = (() => { const r = rnd(5), row = (n, amp, seed) => { const q = rnd(seed), a = Array.from({ length: 7 }, () => [q() * TAU, 1 + q() * 1.6]); return x => a.reduce((s, [p, f], i) => s + Math.sin(x * f * (i + 1) * .62 + p) / (i * 1.5 + 1.4), 0) * amp; }; const A = row(5, 26, 11), B = row(5, 20, 33); return (hy, c1, c2) => { for (const [f, lift, c] of [[A, 52, c1], [B, 26, c2]]) { g.beginPath(); g.moveTo(0, hy + 2); for (let x = 0; x <= W; x += 6) g.lineTo(x, hy - lift - f(x / W * 6)); g.lineTo(W, hy + 2); g.closePath(); g.fillStyle = c; g.fill(); } }; })();
const streaks = (() => { const r = rnd(77), all = Array.from({ length: 70 }, () => ({ y: r(), x: r(), n: 2 + Math.floor(r() * 3), l: 40 + r() * 200, a: r(), w: 1 + r() * 2.2 })); return (t, hy, k, c = '#ffe2b8') => { g.save(); g.lineCap = 'round'; for (const s of all) { const x = fr(s.x + t * s.n) * (W + 500) - 250, y = hy - 300 + s.y * 900 + 14 * wave(t, 2, s.a), gr = g.createLinearGradient(x - s.l, 0, x, 0); gr.addColorStop(0, hex(c, 0)); gr.addColorStop(1, hex(c, .5 * k * s.a)); g.strokeStyle = gr; g.lineWidth = s.w; g.beginPath(); g.moveTo(x - s.l, y + 5); g.lineTo(x, y); g.stroke(); } g.restore(); }; })();
/* ---------- a tent, and a wind that wants it ---------- */
film('tent', 8, t => {
  const hor = .37, hy = hor * H, S = { top: '#2b4a63', mid: '#b5774a', low: '#ffbe6b', glo: '#ffb04a', ga: '#8a5a3a', gb: '#1a110d', hor, sun: [.72, .315], dust: 1, stars: 0, wind: 1 }; land(t, S); hills(hy, '#8a6a5e', '#6d4d42');
  streaks(t, hy, .5); const gust = .5 + .5 * wave(t, 2, .1) * wave(t, 3), sway = (k, p = 0) => (7 + 13 * gust) * k * (wave(t, 5, p) * .55 + wave(t, 8, p * 1.7) * .35 + .7);
  const cx = 455, by = hy + 250, w = 590, h = 372, tip = [cx + sway(1), by - h + 6 * gust], L = [cx - w / 2, by], R = [cx + w / 2, by + 16], F = [cx - 60, by + 62];
  g.save(); g.filter = 'blur(18px)'; g.fillStyle = 'rgba(10,5,3,.55)'; g.beginPath(); g.ellipse(cx - 190, by + 66, 480, 42, 0, 0, TAU); g.fill(); g.restore();
  // its lines, and the pegs they hang on
  const pegs = [[cx - w / 2 - 170, by + 40, tip, .32], [cx - w / 2 - 60, by + 118, tip, .55], [cx + w / 2 + 150, by + 62, tip, .4]]; g.strokeStyle = '#1b100b'; g.lineWidth = 4; for (const [x, y, [a, b], k] of pegs) { g.beginPath(); g.moveTo(mix(a, x, k * .12), mix(b, y, k * .12)); g.quadraticCurveTo(mix(a, x, .5) + sway(.5, k), mix(b, y, .5) + 10 + sway(.25, k), x, y); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(x - 9, y - 24); g.lineTo(x + 5, y + 12); g.stroke(); g.lineWidth = 4; }
  // the side toward the sun shines through, the other is dark
  const curve = (a, b, bulge, n) => g.quadraticCurveTo(mix(a[0], b[0], .5) + bulge + sway(.8, n), mix(a[1], b[1], .5) + sway(.2, n), b[0], b[1]);
  const right = g.createLinearGradient(cx, 0, R[0], 0); right.addColorStop(0, '#5a2d14'); right.addColorStop(.6, '#c76a24'); right.addColorStop(1, '#ffb75a'); g.beginPath(); g.moveTo(...tip); curve(tip, R, 40, .2); g.lineTo(F[0] + 40, F[1]); curve(F, tip, -16, .4); g.closePath(); g.fillStyle = right; g.fill();
  const left = g.createLinearGradient(L[0], 0, cx, 0); left.addColorStop(0, '#150b08'); left.addColorStop(1, '#341a0f'); g.beginPath(); g.moveTo(...tip); curve(tip, L, -46, .6); g.lineTo(F[0], F[1]); curve(F, tip, 14, .8); g.closePath(); g.fillStyle = left; g.fill();
  // the open door, with a lamp inside
  g.save(); const dx = sway(.5, .3); g.beginPath(); g.moveTo(tip[0] - 14, tip[1] + 96); g.quadraticCurveTo(cx - 128 + dx, by - 90, F[0] - 96, F[1] - 8); g.lineTo(F[0] + 34, F[1] - 4); g.quadraticCurveTo(cx - 6 + dx, by - 110, tip[0] - 14, tip[1] + 96); g.closePath(); const lampy = .82 + .1 * wave(t, 7) + .08 * wave(t, 11, .3), dg = g.createRadialGradient(cx - 50, by - 20, 4, cx - 50, by - 20, 230); dg.addColorStop(0, hex('#ffe9b0', lampy)); dg.addColorStop(.4, hex('#ff9d3c', .85 * lampy)); dg.addColorStop(1, 'rgba(60,20,6,.9)'); g.fillStyle = dg; g.fill(); g.restore(); glow(cx - 46, by - 6, 260, '#ff9d3c', .34 * lampy);
  g.strokeStyle = hex('#ffd9a0', .75); g.lineWidth = 3.5; g.beginPath(); g.moveTo(...tip); curve(tip, R, 40, .2); g.stroke();
  // a flag, to see the wind by
  const pole = [cx + 330, by + 74], ph = 520, lean = sway(1.1, .5); g.strokeStyle = '#1a0f0b'; g.lineWidth = 8; g.beginPath(); g.moveTo(...pole); g.quadraticCurveTo(pole[0] + 3, pole[1] - ph * .6, pole[0] + lean, pole[1] - ph); g.stroke(); const fx = pole[0] + lean, fy = pole[1] - ph; g.beginPath(); g.moveTo(fx, fy); for (let i = 1; i <= 16; i++) { const k = i / 16; g.lineTo(fx + 176 * k, fy + 10 * k + 22 * k * Math.sin(TAU * (k * 1.1 - t * 8))); } for (let i = 16; i >= 0; i--) { const k = i / 16; g.lineTo(fx + 176 * k - 6 * k, fy + 86 - 26 * k + 22 * k * Math.sin(TAU * (k * 1.1 - t * 8) - .5)); } g.closePath(); const fg = g.createLinearGradient(fx, 0, fx + 210, 0); fg.addColorStop(0, '#7a2c12'); fg.addColorStop(1, '#ff9440'); g.fillStyle = fg; g.fill();
  streaks(fr(t + .37), hy + 260, 1); glow(S.sun[0] * W, S.sun[1] * H, 420, '#ffb04a', .3 + .08 * gust);
});
/* ---------- a home on wheels, after the sun has gone ---------- */
film('camper', 8, t => {
  const hor = .37, hy = hor * H, S = { top: '#0b1533', mid: '#4a3566', low: '#f08a4c', glo: '#ff9a55', ga: '#4b3548', gb: '#0b0910', hor, sun: [.2, .372], dust: .42, stars: 1, wind: 1 }; land(t, S); hills(hy, '#4d3a5c', '#33263f');
  const x = 172, y = hy + 200, dark = '#0d0a14', k = .93; g.save(); g.translate(x, y); g.scale(k, k);
  g.save(); g.filter = 'blur(16px)'; g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.ellipse(350, 22, 440, 30, 0, 0, TAU); g.fill(); g.restore();
  // its body, with a bed over the cab
  g.beginPath(); g.moveTo(0, -30); g.lineTo(0, -352); g.quadraticCurveTo(0, -380, 28, -380); g.lineTo(640, -380); g.quadraticCurveTo(706, -380, 716, -330); g.lineTo(728, -262); g.quadraticCurveTo(730, -248, 706, -244); g.lineTo(664, -238); g.lineTo(716, -158); g.quadraticCurveTo(792, -146, 800, -112); g.lineTo(804, -30); g.closePath(); const bg = g.createLinearGradient(0, -380, 0, 0); bg.addColorStop(0, '#2c2338'); bg.addColorStop(.5, '#17111f'); bg.addColorStop(1, dark); g.fillStyle = bg; g.fill(); g.lineWidth = 3; g.strokeStyle = hex('#ff9a55', .55); g.stroke();
  g.fillStyle = hex('#ff9a55', .3); g.fillRect(4, -196, 640, 7); g.fillStyle = hex('#ff9a55', .16); g.fillRect(4, -182, 640, 4);
  const warm = .9 + .06 * wave(t, 3) + .04 * wave(t, 5, .4), pane = (a, b, w, h, r = 14, l = 1) => { box(a, b, w, h, r); const q = g.createLinearGradient(0, b, 0, b + h); q.addColorStop(0, hex('#fff0c4', warm * l)); q.addColorStop(1, hex('#ffb04a', warm * l)); g.fillStyle = q; g.fill(); }; pane(60, -330, 150, 96); pane(420, -330, 150, 96); pane(612, -346, 74, 60, 16, .8); pane(292, -330, 78, 246, 16, .95);
  g.fillStyle = '#4a2c18'; g.fillRect(133, -330, 5, 96); g.fillRect(493, -330, 5, 96); g.beginPath(); g.moveTo(80, -234); g.lineTo(80, -290); g.arc(98, -292, 15, 0, TAU); g.fill(); // (somebody's lamp, by the window)
  g.beginPath(); g.moveTo(676, -226); g.lineTo(726, -152); g.lineTo(668, -152); g.closePath(); g.fillStyle = hex('#ffc987', .4); g.fill(); g.fillStyle = hex('#ffd9a0', .9); box(786, -92, 20, 24, 6); g.fill();
  for (const wx of [150, 668]) { g.beginPath(); g.arc(wx, -24, 58, 0, TAU); g.fillStyle = '#08060c'; g.fill(); g.beginPath(); g.arc(wx, -24, 28, 0, TAU); g.fillStyle = '#4b3b52'; g.fill(); }
  // the awning, its lights, two chairs
  g.fillStyle = '#120d1a'; g.beginPath(); g.moveTo(20, -352); g.lineTo(600, -352); g.lineTo(560, -306); g.lineTo(-70, -306); g.closePath(); g.fill(); g.strokeStyle = dark; g.lineWidth = 7; for (const px of [-62, 552]) { g.beginPath(); g.moveTo(px, -308); g.lineTo(px, 34); g.stroke(); }
  for (let i = 0; i <= 12; i++) { const q = i / 12, lx = mix(-62, 552, q), ly = -300 + 26 * Math.sin(Math.PI * fr(q * 3)), on = .7 + .3 * wave(t, 2, i * .31); glow(lx, ly, 46, '#ffc56a', .85 * on); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(lx, ly, 5, 0, TAU); g.fill(); }
  const chair = (a, m) => { g.save(); g.translate(a, 30); g.scale(m, 1); g.strokeStyle = '#06050a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-40, -112); g.lineTo(-14, -42); g.lineTo(44, -42); g.moveTo(-14, -42); g.lineTo(38, 0); g.moveTo(40, -42); g.lineTo(-22, 0); g.stroke(); g.restore(); }; chair(20, 1); chair(214, -1); g.fillStyle = '#06050a'; g.fillRect(92, -26, 54, 9); g.fillRect(115, -24, 7, 54);
  g.restore(); const dl = g.createLinearGradient(0, y, 0, y + 260); dl.addColorStop(0, hex('#ffb04a', .22)); dl.addColorStop(1, hex('#ffb04a', 0)); g.fillStyle = dl; g.beginPath(); g.moveTo(x + 316, y - 60); g.lineTo(x + 396, y - 60); g.lineTo(x + 540, y + 250); g.lineTo(x + 160, y + 250); g.closePath(); g.save(); g.globalCompositeOperation = 'lighter'; g.fill(); g.restore();
  streaks(t, hy + 320, .3, '#ffcaa0');
});
// what a film is drawn with, for the files that hold the films (tools/film.about.js, tools/film.burn.js)
globalThis.stage = { W, H, TAU, C, cv, g, clamp, mix, seg, soft, io, out, back, wave, fr, rnd, hex, blend, lamps, lamp, glow, ground, motes, dust, say, wide, box, square, circle, bez, down, across, straight, link, run, card, bars, films, film, show, land, hills, streaks };
