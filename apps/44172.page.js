  /* ---------- Slide: a walk over the photos and videos of its intents ----------
     One intent fills the screen. Its photo or its video lies behind everything, from edge to edge, and what it says and asks stands on top. Several are swiped to the left and to the right, while the words
     stay where they are. A swipe up goes on and a swipe down goes back, and the next slide follows the finger. The walk itself, what is answered and kept and where the way leads, is that of apps/44328.page.js:
     this is only how Slide shows it (`slideLook`, what a look hands over is said there).

     An intent without a photo or a video stands on the last one that was on the way, out of focus, and before there was one, on the picture of the home its form is about, else on the picture behind the site's home page.
     Everything is there before it is asked for: the next slide is drawn already, the photos of the tree are fetched from the nearest on, and the next videos are loaded.

     A press on a photo shows it alone and whole, and one more brings the words back; a press on a video holds it, and lets it go on. A video plays while its slide is in front, over and over, and without its sound
     until its reader turns the sound on, which then holds for the rest of the walk. */
  const sl = { next: null, for: '', at: new Map(), got: new Set(), films: new Map(), frames: new Map(), sound: false, drag: null, y: 0, moved: null, wait: 0, wheel: { last: 0, sum: 0, done: false }, hears: false };
  const slOn = () => !!fx.data && fx.box.dataset.app === 'slide' && fx.look.app === 'slide', slCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slBox = el => el && el.querySelector('.slpics'), slMany = el => (slBox(el) ? slBox(el).children.length : 0), slFront = el => { const box = slBox(el); return box ? box.children[Number(box.dataset.at) || 0] : null; };      // the photos of a slide, how many, and the one of them in front
  const slFilm = () => { const f = slFront(fxNow()); return f ? f.querySelector('video') : null; };                                      // the video in front, where that is one

  // ---- a slide
  const slPic = f => '<figure class="slpic">' + (f.kind === 'video' ? '<canvas class="slsoft" width="32" height="18" aria-hidden="true"></canvas><video data-film="' + esc(f.url) + '" aria-label="' + esc(f.says || f.shows || Tx('SayVideo4m90', "video")) + '"></video><span class="slheld">' + icon('play') + '</span>'
    : '<img class="slsoft" src="' + esc(f.url) + '" alt="" aria-hidden="true"><img src="' + esc(f.url) + '" alt="' + esc(f.says || f.shows) + '" draggable="false">') + '</figure>';
  // what an intent without a photo stands on: the last photo on the way to it, or a frame of the last video (slUnder), else the site's own picture
  function slGround() {
    for (let i = fx.path.length - 1; i >= 0; i--) { const [f] = fxPics(fxIntent(fx.path[i].tag)); if (f) return '<div class="slground">' + (f.kind === 'video' ? '<canvas class="slsoft" width="32" height="18" data-frame="' + esc(f.url) + '" aria-hidden="true"></canvas>' : '<img class="slsoft" src="' + esc(f.url) + '" alt="" aria-hidden="true">') + '</div>'; }
    const home = fx.data && fx.data.on && fx.data.on.photo; if (home) return '<div class="slground"><img src="' + esc(home) + '" alt="" aria-hidden="true" referrerpolicy="no-referrer"></div>';      // (the home a form is about)
    return '<div class="slground">' + (SITE.background && !isVideo(SITE.background) ? '<img src="' + esc(SITE.background) + '" alt="" aria-hidden="true">' : '') + '</div>';
  }
  function slFrame(html, { p, took = [], cls = '', over = '' } = {}) {      // over: what stands on it beside its words, such as what can be done with an entity
    const at = p ? Math.min(sl.at.get(p.hashtag) || 0, Math.max(0, took.length - 1)) : 0, many = took.length > 1, step = (by, says, sign) => '<button type="button" class="slstep' + (by < 0 ? ' back' : '') + '" data-slstep="' + by + '" aria-label="' + says + '">' + icon(sign) + '</button>';
    return (took.length ? '<div class="slpics" data-at="' + at + '" data-of="' + esc(p.hashtag) + '" style="transform:translateX(' + -100 * at + '%)">' + took.map(slPic).join('') + '</div>' : p && p.of ? slMarked(p.of) : slGround()) + '<div class="slshade"></div>'
      + '<div class="slover' + (p && p.of ? ' one' : took.length ? '' : ' bare') + (many ? ' many' : '') + '" data-fxroll><div class="fxin' + cls + '">' + html + '</div></div>'
      + over + (took.some(f => f.says) ? '<p class="slsays" data-says="' + esc(JSON.stringify(took.map(f => f.says || ''))) + '">' + esc(took[at].says || '') + '</p>' : '')
      + (many ? step(-1, Hx('SayTheOneBefore', "The one before"), 'chevron-left') + step(1, Hx('SayTheNextOne', "The next one"), 'chevron-right') + '<div class="sldots" role="img" aria-label="' + Hx('SayPhotosAndVideos', "Photos and videos") + '">' + (took.length > 12 ? '<b>' + (at + 1) + ' / ' + took.length + '</b>' : took.map((f, i) => '<i' + (i === at ? ' class="on"' : '') + '></i>').join('')) + '</div>' : '');
  }
  // A photo covers the screen, and what does not fit is cut off at its sides. One that would keep next to nothing of itself, and a video, which is there to be seen, is shown whole, over a soft copy of itself
  function slFit(fig) {
    const m = fig.lastElementChild.matches('img') ? fig.lastElementChild : fig.querySelector('video'), w = m && (m.naturalWidth || m.videoWidth), h = m && (m.naturalHeight || m.videoHeight), s = fx.box.querySelector('.fxstage'); if (!w || !h || !s.clientHeight) return;
    const screen = s.clientWidth / s.clientHeight, shape = w / h, seen = Math.min(screen / shape, shape / screen); fig.classList.toggle('whole', seen < (m.matches('video') || screen > 1 ? 0.55 : 0.25));
    fig.style.setProperty('--wide', Math.min(100, 100 * shape / screen) + '%'); fig.style.setProperty('--high', Math.min(100, 100 * screen / shape) + '%');      // how much of the screen it fills where it is shown whole: there its edges fade into the copy behind it
    const slide = fig.closest('.fxslide'), slim = shape < 0.8 && !!slide && slide.classList.contains('tight'), of = slim ? Math.min(1, parseFloat(slide.style.getPropertyValue('--room')) * 2.1 * shape / s.clientWidth) : 1;      // a tall one in a low room: as wide as leaves its upper half, where most of them show what they are about, above the words
    fig.classList.toggle('slim', slim); fig.style.setProperty('--slim', 100 * of + '%'); fig.style.setProperty('--edge', of < 0.97 ? '10%' : '0%');
  }
  // the soft copy of a video that is shown whole: a frame of it, taken anew every other second. The last one of each is kept, for what stands on it after (slGround)
  function slTint(v) { const c = v.closest('.slpic') && v.closest('.slpic').querySelector('canvas'), now = Date.now(); if (!c || !v.videoWidth || now - (Number(c.dataset.at) || 0) < 2000) return; c.dataset.at = v.currentTime > 0.2 ? now : 0; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); sl.frames.set(v.dataset.film, c); }
  const slUnder = el => { for (const c of el.querySelectorAll('canvas[data-frame]')) { const was = sl.frames.get(c.dataset.frame); if (was) c.getContext('2d').drawImage(was, 0, 0); } };
  // What is longer than the screen begins lower, so its photo is seen first. And where the words reach up past the middle of a phone, the photo moves into the room above them, so that what it shows does not lie behind them
  const slRoom = el => { const over = el.querySelector('.slover'); if (!over) return; over.classList.remove('long'); if (over.scrollHeight > over.clientHeight + 4) over.classList.add('long');
    const room = over.querySelector('.fxin').offsetTop; el.classList.toggle('tight', room < over.clientHeight * 0.5); el.style.setProperty('--room', Math.max(room, 200) + 'px'); el.querySelectorAll('.slpic').forEach(slFit); };
  function slDraw(html) {
    const el = document.createElement('article'); el.className = 'fxslide'; el.tabIndex = -1; el.innerHTML = html;
    for (const v of el.querySelectorAll('video[data-film]')) { const film = slLoad(v.dataset.film), its = film.closest('.fxslide') ? slMake(v.dataset.film) : film; its.setAttribute('aria-label', v.getAttribute('aria-label')); v.replaceWith(its); }
    for (const fig of el.querySelectorAll('.slpic')) for (const m of fig.querySelectorAll('img:not(.slsoft), video')) { m.addEventListener(m.matches('img') ? 'load' : 'loadedmetadata', () => slFit(fig)); if (m.matches('img')) m.decode().catch(() => {}); }
    slUnder(el); return el;
  }

  // ---- what is fetched ahead
  function slMake(url) { const v = document.createElement('video'); v.addEventListener('timeupdate', () => { slTint(v); if (v === slFilm()) slSide(); }); v.addEventListener('loadeddata', () => slTint(v)); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: url }); v.setAttribute('playsinline', ''); v.dataset.film = url; return v; }
  function slLoad(url) { if (!sl.films.has(url)) sl.films.set(url, slMake(url)); return sl.films.get(url); }
  // The photos of the tree, sixty at a time from the step in front on, those that lead on from it first, and of its answers the ones that were picked; and the next three videos. What is far behind is let go
  function slFetch() {
    const c = fxCur(), picks = fxAns(c.tag).picks, line = [c.tag, ...picks, ...fxIntent(c.tag).next, ...c.pending], seen = new Set(), films = []; let more = 60;
    for (let i = 0; i < line.length; i++) { const p = fxIntent(line[i]); if (!p || seen.has(p.hashtag)) continue; seen.add(p.hashtag);
      for (const f of fxPics(p)) { if (f.kind === 'video') { if (films.length < 3 && !films.includes(f.url)) films.push(f.url); } else if (more > 0 && !sl.got.has(f.url)) { sl.got.add(f.url); more--; const im = new Image(); im.decoding = 'async'; if (more < 52) im.fetchPriority = 'low'; im.src = f.url; } }
      if (i < 3000) line.push(...p.next); }
    films.forEach(slLoad); for (const [url, v] of sl.films) if (!films.includes(url) && !v.closest('.fxslide')) { sl.films.delete(url); v.removeAttribute('src'); v.load(); }
  }
  // The slide that comes next, drawn and laid under the one in front, out of sight, with its photos ready to be shown. Drawn anew where an answer leads somewhere else
  function slAhead() {
    if (!slOn() || sl.drag || fx.moving) return; const to = fxPeek(1), had = sl.next; if (!to || !had || had.html !== to.html) { if (had) had.el.remove(); sl.next = null; if (to) sl.next = slLay(to, 1); }
    const at = [fxCur().tag, ...fxAns(fxCur().tag).picks, '', to ? to.tag : ''].join(' '); if (sl.for !== at) { sl.for = at; slFetch(); }      // (not at every letter that is typed: a tree can have a thousand intents)
  }
  function slLay(to, dir) { const el = slDraw(to.html); el.classList.add('out'); el.inert = true; el.style.transform = 'translateY(' + dir * 100 + '%)'; fx.box.querySelector('.fxstage').appendChild(el); slRoom(el); return { ...to, el }; }

  // ---- from one slide to the next
  const slGo = (el, from, to, ms) => { el.style.transform = to ? 'translateY(' + to + 'px)' : ''; return el.animate([{ transform: 'translateY(' + from + 'px)' }, { transform: 'translateY(' + to + 'px)' }], { duration: ms, easing: 'cubic-bezier(.22, .72, .24, 1)' }); };
  const slStop = () => { if (sl.moved) sl.moved(); };       // a move that is under way is over at once
  function slPut(stage, old, html, dir) {
    slStop(); const el = sl.next && sl.next.html === html ? sl.next.el : slDraw(html), from = sl.y, h = stage.clientHeight; sl.next = null; sl.y = 0; slAlone(false);
    for (const x of stage.querySelectorAll('.fxslide')) if (x !== old && x !== el) x.remove();
    el.classList.remove('out'); el.inert = false; slUnder(el); if (!el.isConnected) stage.appendChild(el); slRoom(el); if (old) old.classList.add('out'); fx.box.classList.remove('reads');
    const film = slFront(el) && slFront(el).querySelector('video'); if (film && film.currentTime) film.currentTime = 0;
    if (!dir || !old || slCalm()) { if (old) old.remove(); el.style.transform = ''; slPlay(); return el; }
    const left = h - Math.abs(from), ms = Math.max(140, Math.min(280, left * 0.45)), both = [slGo(old, from, -dir * h, ms), slGo(el, from + dir * h, 0, ms)]; fx.moving = true;
    sl.moved = () => { sl.moved = null; both.forEach(a => a.cancel()); old.remove(); el.style.transform = ''; fx.moving = false; fx.look.ahead(); }; both[1].onfinish = slStop; const over = sl.moved; setTimeout(() => { if (sl.moved === over) over(); }, ms + 200); slPlay();      // (a page that is out of sight may never say that it finished)
    return el;
  }
  // The video in front plays, every other one is still. A browser that lets none play with its sound before a press plays it without
  function slPlay() {
    const v = slFilm(); for (const x of fx.box.querySelectorAll('.fxstage video[data-film]')) if (x !== v) x.pause(); slSide();
    if (!v || document.hidden || slCalm()) { if (v && slCalm()) v.closest('.slpic').classList.toggle('held', v.paused); return; }
    v.muted = !sl.sound; v.closest('.slpic').classList.remove('held'); v.play().catch(() => { if (v !== slFilm() || !v.paused) return; if (v.muted) return v.closest('.slpic').classList.add('held'); sl.sound = false; slPlay(); });
  }
  // to another photo of the slide in front
  function slTo(i, from = null) {
    const el = fxNow(), box = slBox(el), all = slMany(el), at = Math.max(0, Math.min(all - 1, i)), w = box.clientWidth, was = Number(box.dataset.at) || 0; box.dataset.at = at; sl.at.set(box.dataset.of, at); box.style.transform = 'translateX(' + -100 * at + '%)';
    if (!slCalm()) box.animate([{ transform: 'translateX(' + (from === null ? -was * w : from) + 'px)' }, { transform: 'translateX(' + -at * w + 'px)' }], { duration: 260, easing: 'cubic-bezier(.22, .72, .24, 1)' });
    const dots = el.querySelector('.sldots'), says = el.querySelector('.slsays'); if (dots.querySelector('b')) dots.querySelector('b').textContent = (at + 1) + ' / ' + all; else [...dots.children].forEach((x, n) => x.classList.toggle('on', n === at)); if (says) says.textContent = JSON.parse(says.dataset.says)[at];
    slPlay();
  }

  // ---- what is pressed
  // The photo alone, whole, without the words over it; a video then has the browser's own controls, to go to any part of it
  function slAlone(on) { fx.box.classList.toggle('alone', on); const v = slFilm(); for (const x of fx.box.querySelectorAll('.fxstage video[data-film]')) x.controls = on && x === v; slSide(); }
  function slHold() { const v = slFilm(); if (!v) return; if (v.paused) { v.closest('.slpic').classList.remove('held'); v.play().catch(() => v.closest('.slpic').classList.add('held')); } else { v.pause(); v.closest('.slpic').classList.add('held'); } }
  const slSays = v => !!(v.mozHasAudio || v.webkitAudioDecodedByteCount || (v.audioTracks && v.audioTracks.length));      // whether a video has a sound at all, which a browser tells once it plays, each in its own way: only then is there a button for it
  function slSide() {
    const side = fx.box.querySelector('.slside'); if (!side) return; const v = slFilm(), pic = slFront(fxNow()), alone = fx.box.classList.contains('alone'), [sound, whole] = side.children;
    sound.hidden = !v || alone || !slSays(v); whole.hidden = !pic; const says = sl.sound ? Tx('SayTurnTheSoundOff', "Turn the sound off") : Tx('SayTurnTheSoundOn', "Turn the sound on"), word = alone ? Tx('SayShowTheWordsAgain', "Show the words again") : Tx('SayShowItWithoutTheWords', "Show it without the words");
    for (const [b, sign, text] of [[sound, sl.sound ? 'volume-high' : 'volume-xmark', says], [whole, alone ? 'bars' : 'image', word]]) if (b.dataset.is !== sign) { b.dataset.is = sign; b.innerHTML = icon(sign); b.title = text; b.setAttribute('aria-label', text); }
  }

  // ---- what is heard, once for the window every walk stands in
  function slHear(d) {
    if (sl.hears) return; sl.hears = true;
    d.insertAdjacentHTML('beforeend', '<div class="slside"><button type="button" class="fxx" data-slsound hidden></button><button type="button" class="fxx" data-slwhole hidden></button></div>');
    d.addEventListener('click', e => {
      if (!slOn()) return; const step = e.target.closest('[data-slstep]');
      if (e.target.closest('[data-slsound]')) { sl.sound = !sl.sound; const v = slFilm(); slSide(); if (v) { v.muted = !sl.sound; if (v.paused) slPlay(); } }
      else if (e.target.closest('[data-slwhole]')) slAlone(!d.classList.contains('alone'));
      else if (step) slTo((Number(slBox(fxNow()).dataset.at) || 0) + Number(step.dataset.slstep));
      else if (e.target.closest('.fxstage') && slFront(fxNow()) && !e.target.closest('.fxin, a, button, video[controls]')) { if (slFilm()) slHold(); else slAlone(!d.classList.contains('alone')); }
    });
    d.addEventListener('scroll', e => { const o = e.target; if (slOn() && o.matches && o.matches('.fxslide:not(.out) > .slover')) d.classList.toggle('reads', o.scrollTop > 40); }, { passive: true, capture: true });      // words that run up under the buttons at the side have that room to themselves
    d.addEventListener('cancel', e => { if (slOn() && d.classList.contains('alone')) { e.preventDefault(); e.stopImmediatePropagation(); slAlone(false); } }, true);      // Escape brings the words back first
    // A finger: across moves among the photos of the slide, up and down moves the slide itself, once what stands on it has no further to scroll that way. Which of them it is, its first few points decide
    const wide = el => { for (let x = el; x && x !== d; x = x.parentElement) if (x.scrollWidth > x.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return true; return false; };      // (what scrolls across by itself keeps the finger)
    const writes = el => { const t = el.closest('textarea'); return !!t && (t === document.activeElement || t.scrollHeight > t.clientHeight + 2); };      // (a box somebody writes in, or whose words are longer than it is)
    const speed = (g, k) => { const a = g.last[0], b = g.last[g.last.length - 1]; return !a || b.t - a.t < 8 ? 0 : (b[k] - a[k]) / (b.t - a.t); };
    d.addEventListener('touchstart', e => {
      sl.drag = null; if (!slOn() || e.touches.length > 1 || e.target.closest('.fxfoot, .fxtop, .slside, select, input[type=range], .fxsigbox, .exlist, audio, video[controls]') || writes(e.target)) return;
      slStop(); const t = e.touches[0]; sl.drag = { x: t.clientX, y: t.clientY, way: '', on: fxEdge(1), back: fxEdge(-1), wide: wide(e.target), dir: 0, by: null, last: [] };
    }, { passive: true });
    d.addEventListener('touchmove', e => {
      const g = sl.drag; if (!g) return; if (e.touches.length > 1) return drop(); const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y, el = fxNow(), stage = d.querySelector('.fxstage'), h = stage.clientHeight;
      if (!g.way) { if (Math.hypot(dx, dy) < 5) return; const across = Math.abs(dx) > Math.abs(dy) * 1.1; g.way = across ? (slMany(el) > 1 && !g.wide ? 'x' : '') : (dy < 0 ? g.on : g.back) ? 'y' : ''; if (!g.way) { sl.drag = null; return; } }
      if (e.cancelable) e.preventDefault(); g.last.push({ t: e.timeStamp, x: t.clientX, y: t.clientY }); while (g.last.length > 2 && e.timeStamp - g.last[0].t > 90) g.last.shift();
      if (g.way === 'x') { const box = slBox(el), at = Number(box.dataset.at) || 0, end = (at === 0 && dx > 0) || (at === slMany(el) - 1 && dx < 0); g.go = -at * box.clientWidth + (end ? dx * 0.28 : dx); box.style.transform = 'translateX(' + g.go + 'px)'; return; }
      const dir = dy < 0 ? 1 : -1; if (dir !== g.dir) { side(g, dir); g.dir = dir; }
      sl.y = !(dir > 0 ? g.on : g.back) ? 0 : g.by ? Math.max(-h, Math.min(h, dy)) : Math.max(-90, Math.min(90, dy * 0.24)); el.style.transform = 'translateY(' + sl.y + 'px)'; if (g.by) g.by.el.style.transform = 'translateY(' + (sl.y + dir * h) + 'px)';
    }, { passive: false });
    // the slide the finger uncovers: the next one, which is drawn already, or the one before
    function side(g, dir) {
      if (g.by) { g.by.el.style.transform = 'translateY(' + g.dir * 100 + '%)'; if (g.by !== sl.next) g.by.el.remove(); } const to = (dir > 0 ? g.on : g.back) ? fxPeek(dir) : null; g.by = null; if (!to) return;
      if (dir > 0) { if (sl.next && sl.next.html !== to.html) { sl.next.el.remove(); sl.next = null; } g.by = sl.next = sl.next || slLay(to, 1); } else g.by = slLay(to, -1);
    }
    const drop = () => { const g = sl.drag; sl.drag = null; if (g && g.way === 'x') slTo(Number(slBox(fxNow()).dataset.at) || 0, g.go); else if (g && g.way) rest(g); };
    // back where it was
    function rest(g) {
      const el = fxNow(), h = d.querySelector('.fxstage').clientHeight, from = sl.y, by = g.by; sl.y = 0; if (!from) return; const anim = slGo(el, from, 0, 200), other = by && slGo(by.el, from + g.dir * h, g.dir * h, 200);
      if (by) anim.onfinish = () => { other.cancel(); by.el.style.transform = 'translateY(' + g.dir * 100 + '%)'; if (by !== sl.next) by.el.remove(); };
    }
    const up = e => {
      const g = sl.drag; if (!g) return; if (!g.way || e.type === 'touchcancel') return drop(); const t = e.changedTouches[0], dx = t.clientX - g.x, dy = t.clientY - g.y, el = fxNow(), h = d.querySelector('.fxstage').clientHeight;
      if (g.way === 'x') { sl.drag = null; const v = speed(g, 'x'), at = Number(slBox(el).dataset.at) || 0; return slTo(at + (Math.abs(dx) > el.clientWidth * 0.24 || (Math.abs(v) > 0.3 && v * dx > 0 && Math.abs(dx) > 18) ? (dx < 0 ? 1 : -1) : 0), g.go); }
      const v = speed(g, 'y'), far = Math.abs(dy) > (g.by ? h * 0.18 : 70) || (Math.abs(v) > 0.35 && v * dy > 0 && Math.abs(dy) > 22); sl.drag = null;
      if (far && sl.y) {      // it goes on, or back, as a press on the button does. The slide before was drawn for this: it is the one that is laid
        if (g.dir < 0 && g.by) { if (sl.next) sl.next.el.remove(); sl.next = g.by; } if (g.dir > 0) fxNext(); else fxBack(); if (fxNow() !== el) return; }
      rest(g); fx.look.ahead();
    };
    d.addEventListener('touchend', up, { passive: true }); d.addEventListener('touchcancel', up, { passive: true });
    // A wheel, or two fingers on a trackpad: one push is one step, however long it runs on
    d.addEventListener('wheel', e => {
      if (!slOn() || e.ctrlKey || e.target.closest('textarea, .fxsigbox, .exlist')) return; const w = sl.wheel, across = Math.abs(e.deltaX) > Math.abs(e.deltaY), dir = (across ? e.deltaX : e.deltaY) > 0 ? 1 : -1;
      if (e.timeStamp - w.last > 170) Object.assign(w, { sum: 0, done: false, across, free: across || fxEdge(dir) }); w.last = e.timeStamp; if (w.done || across !== w.across || !w.free || (across && slMany(fxNow()) < 2)) return;
      w.sum += across ? e.deltaX : e.deltaY; if (Math.abs(w.sum) < 36) return; w.done = true; if (across) slTo((Number(slBox(fxNow()).dataset.at) || 0) + dir); else if (dir > 0) fxNext(); else fxBack();
    }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!slOn()) return; if (document.hidden) { const v = slFilm(); if (v) v.pause(); } else slPlay(); });
    window.addEventListener('resize', () => { if (!slOn()) return; d.querySelectorAll('.fxslide').forEach(slRoom); });
  }
  // a key: ← and → among the photos of the slide, the space bar for its video, and up and down through words that are longer than the screen before they lead to another slide
  function slKey(e) {
    const el = fxNow(), roll = el.querySelector('[data-fxroll]'), across = { ArrowLeft: -1, ArrowRight: 1 }[e.key], down = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (across && slMany(el) > 1) { e.preventDefault(); slTo((Number(slBox(el).dataset.at) || 0) + across); return true; }
    if (e.key === ' ' && slFilm() && !e.target.closest('button, a, summary, label')) { e.preventDefault(); slHold(); return true; }
    if (down && !fxEdge(down)) { e.preventDefault(); roll.scrollBy({ top: down * roll.clientHeight * 0.6, behavior: slCalm() ? 'auto' : 'smooth' }); return true; }
    return false;
  }
  const slShow = {
    app: 'slide', turns: true, takes: p => fxPics(p), frame: slFrame, put: slPut, key: slKey, hurry: slStop, draws: slEntity, counts: slCounts, further: slFurther, again: () => slOpen(fx.data.list.handle, { first: true }), back: slBack, from: slFrom, returns: slReturns,
    ahead() { clearTimeout(sl.wait); sl.wait = setTimeout(slAhead, 40); if (fx.data && fx.data.list) slNear(); },
    foot() { slShow.ahead(); const say = fx.box.querySelector('.fxsay'); if (fx.path.length === 1 && !fx.done && !fx.check && !slFrom() && !say.textContent && window.matchMedia('(pointer: coarse)').matches) say.textContent = Tx('SaySwipeUp', "Swipe up"); },
    sized() { fx.box.querySelectorAll('.fxslide').forEach(slRoom); },
    left() { slStop(); clearTimeout(sl.sees); fx.box.classList.remove('reads'); clearTimeout(sl.wait); slAlone(false); for (const v of [...sl.films.values(), ...fx.box.querySelectorAll('video[data-film]')]) { v.pause(); v.removeAttribute('src'); v.load(); } Object.assign(sl, { next: null, for: '', drag: null, y: 0 }); sl.films.clear(); sl.frames.clear(); sl.at.clear(); sl.got.clear(); }
  };
  function slideLook() { slHear(fx.box); return slShow; }
  views.slide = on => (!on ? slHome() : on[0] === '@' ? slPage(onOf(on).entity) : fxPage('slide', on));
