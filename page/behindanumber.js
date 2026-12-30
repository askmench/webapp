  // https://mench.com/@3898679 Interface
  /* ---------- a look behind a number ----------
     Under an intent and on an entity's row every number counts something: replies, likes, views, saves; followers, followings,
     intents. A press on the number opens the first eight of what it counts, there, with the way to the whole list. */
  let peekBox = null;
  const peekClose = () => { if (peekBox) { peekBox.remove(); peekBox = null; document.querySelectorAll('[data-peek][aria-expanded=true]').forEach(b => b.setAttribute('aria-expanded', 'false')); } };
  async function peekOpen(btn) {
    const was = btn.getAttribute('aria-expanded') === 'true'; peekClose(); if (was) return;
    const c = JSON.parse(btn.dataset.peek), box = document.createElement('div');
    box.className = 'peek'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', c.name);
    box.innerHTML = '<h4>' + esc(c.name) + '</h4><p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    // a number inside a window (a dialog is drawn above the whole page) opens inside that window, or it would open behind it
    const over = btn.closest('dialog[open]');
    (over || document.body).appendChild(box); peekBox = box; btn.setAttribute('aria-expanded', 'true');
    if (over) box.style.position = 'fixed';
    const place = () => { const r = btn.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight; let x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left)), y = r.bottom + 6; if (y + h > window.innerHeight - 8 && r.top - h - 6 > 8) y = r.top - h - 6;
      box.style.left = (x + (over ? 0 : window.scrollX)) + 'px'; box.style.top = (y + (over ? 0 : window.scrollY)) + 'px'; };
    place();
    let r = null; try { r = await get('/api/peek?' + (c.intent ? 'intent=' + encodeURIComponent(c.intent) : 'entity=' + encodeURIComponent(c.entity)) + '&what=' + c.what); } catch (e) { /* said below */ }
    if (peekBox !== box) return;
    const all = c.href ? '<a class="all" href="' + esc(c.href) + '">' + esc(W('SeeMore')) + '</a>' : '';
    box.innerHTML = '<h4>' + esc(c.name) + (r ? ' <span class="dim">' + n(r.count) + '</span>' : '') + '</h4>'
      + (!r ? '<p class="dim">' + Hx('SayThatDidNotLoadTryAgain55cf', "That did not load. Try again") + '</p>'
        : r.closed ? '<p class="dim">' + icon('lock') + ' ' + Hx('SayWhoTheyAreIsShownToTheAuthor7x88', "Who they are is shown to the author.") + '</p>'
        : !r.rows.length ? '<p class="dim">' + Hx('SayNoneYet39id', "None yet.") + '</p>'
        : '<ul>' + r.rows.map(x => x.intent ? '<li><a href="/' + esc(x.intent) + '">' + (x.by ? avatar({ cover: x.cover, name: x.name, handle: x.by }) : '<span class="av sq">#</span>') + '<span><b>' + esc(x.title) + '</b><small>' + (x.by ? '@' + esc(x.by) + ' · ' : '') + ago(x.time) + '</small></span></a></li>'
          : '<li><a href="/@' + esc(x.entity) + '">' + avatar({ cover: x.cover, name: x.name, handle: x.entity }) + '<span><b>' + esc(x.name) + '</b><small>@' + esc(x.entity) + '</small></span></a></li>').join('') + '</ul>'
          + all);
    place();
  }
