  // https://mench.com/@14565 Home
  /* The trees a site chose for whoever comes to it, each as a cover (apps/14565.covers.js): on its home page, and first in the Feed of whoever is not signed in. The whole of a cover is one press, which begins the tree in the app trees
     open in. It shows the picture the intent has of its own. A film plays there without its sound while it is in view (page/inview.js), and where less motion is asked for it stands still, on a moment of it that shows something.
     One with no picture wears the shape of its tree, as the films of About draw one: squares that grow out of the first, on the night. */
  const COVER = { wide: 300, high: 400, root: 178, top: 26, side: 24, apart: 84, sizes: [34, 21, 15, 10, 7, 5] };
  // how a tree branches → where each of its intents stands: [{ x, y, r: its size, up: the one it hangs from, level }]. The leaves share the width, where there are few of them they stand together in the middle, and what leads to several stands in the middle of these
  function coverTree(shape) {
    const levels = [[{ up: null, kids: [] }], ...shape.map(at => at.map(up => ({ up, kids: [] })))], all = []; levels.forEach((l, i) => { if (i) l.forEach(x => { x.up = levels[i - 1][x.up]; x.up.kids.push(x); }); });
    let leaf = 0; const count = x => (x.kids.length ? x.kids.reduce((n, k) => n + count(k), 0) : 1), many = count(levels[0][0]), gap = Math.min(COVER.apart, (COVER.wide - 2 * COVER.side) / Math.max(1, many - 1)), from = (COVER.wide - gap * (many - 1)) / 2, deep = levels.length - 1;
    const place = (x, level) => { x.kids.forEach(k => place(k, level + 1)); x.x = x.kids.length ? (x.kids[0].x + x.kids[x.kids.length - 1].x) / 2 : from + gap * leaf++;
      const i = levels[level].indexOf(x); x.level = level; x.r = Math.min(COVER.sizes[level] || 5, .7 * (COVER.wide - 2 * COVER.side) / Math.max(1, levels[level].length - 1)); x.y = COVER.root - (deep ? (COVER.root - COVER.top) * level / deep : 0) + (level ? (i * 37 + level * 23) % 19 - 9 : 0); all.push(x); };      // (a little up or down, as something grows)
    place(levels[0][0], 0); const first = levels[0][0], off = COVER.wide / 2 - first.x; first.x += off / 2; return all.sort((a, b) => a.level - b.level);
  }
  function coverArt(c) {
    const at = coverTree(c.shape || []), d = v => v.toFixed(1), line = x => { const a = x.up, y0 = a.y - a.r / 2, y1 = x.y + x.r / 2, m = (y0 + y1) / 2; return '<path d="M' + d(a.x) + ' ' + d(y0) + 'C' + d(a.x) + ' ' + d(m) + ' ' + d(x.x) + ' ' + d(m) + ' ' + d(x.x) + ' ' + d(y1) + '" opacity="' + [1, .62, .4, .28, .2, .16][x.level] + '"/>'; };
    return '<svg class="cvpic cvart" viewBox="0 0 ' + COVER.wide + ' ' + COVER.high + '" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><g class="cvln">' + at.filter(x => x.up).map(line).join('') + '</g>'
      + at.map(x => '<rect x="' + d(x.x - x.r / 2) + '" y="' + d(x.y - x.r / 2) + '" width="' + d(x.r) + '" height="' + d(x.r) + '" rx="' + d(x.r * .24) + '"' + (x.level ? ' opacity="' + [1, .96, .74, .52, .38, .3][x.level] + '"' : ' class="cvr"') + '/>').join('')
      + '<text x="' + d(at[0].x) + '" y="' + d(at[0].y + 7.5) + '" text-anchor="middle">#</text></svg>';
  }
  const coverPic = (c, soon) => (!c.pic ? coverArt(c) : c.pic.kind === 'video' ? '<video class="cvpic" src="' + esc(c.pic.url) + '" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>' : '<img class="cvpic" src="' + esc(c.pic.url) + '" alt="" decoding="async"' + (soon ? '' : ' loading="lazy"') + '>');
  const coverBegan = c => (c.began === 1 ? Hx('Say1PersonStarted8gwo', "1 person started") : Hx('SayPeopleStarted1i20', "{} people started", num(c.began)));
  const coverCard = (c, i) => '<a class="cover' + (c.pic ? '' : ' grown') + '" href="' + esc(appOn('slide', c.hashtag)) + '" data-cover="' + esc(c.hashtag) + '">' + coverPic(c, i < 4) + '<span class="cvt"><b>' + esc(c.title) + '</b>' + (c.line ? '<span class="cvs">' + esc(c.line) + '</span>' : '')
    + '<span class="cvb"><span class="cvby"><span>' + avatar(c.by) + '<span>' + esc(c.by.name) + '</span></span>' + (c.began ? '<small>' + coverBegan(c) + '</small>' : '') + '</span><span class="cvgo">' + icon('play') + Hx('SayStart', "Start") + '</span></span></span></a>';
  const coverList = list => '<div class="cvall"><div class="covers" style="--of: ' + Math.min(4, list.length) + '">' + list.map(coverCard).join('') + '</div></div>';
  // a tree opens over the page its cover stands on, so that closing it leads back to the covers. With a key held it opens in a tab of its own, as any link does
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a.cover'); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || busy()) return; e.preventDefault(); e.stopPropagation(); late('focusOpen', a.dataset.cover); }, true);
  // it is asked for as the pointer comes to its cover, so that it is there as the button is pressed
  let coverNear = null; document.addEventListener('pointerover', e => { const a = e.target.closest && e.target.closest('a.cover'); if (a && a !== coverNear && e.pointerType === 'mouse') walkSoon(a.dataset.cover); coverNear = a; });
  // a film that stands still shows the moment two thirds into it, when what it draws is there
  document.addEventListener('loadedmetadata', e => { const v = e.target; if (v.matches && v.matches('video.cvpic') && v.paused && window.matchMedia('(prefers-reduced-motion: reduce)').matches) v.currentTime = v.duration * 2 / 3; }, true);
