  /* ---------- icons: the Font Awesome kit when it loads, a small free set otherwise ---------- */
  let kit = false;
  // An icon is the cover of a user on the ledger: the user born @Icon and the icon's name (registry.js writes them, under
  // @Interface). Its cover says what is drawn, so the ledger decides every icon; until the ledger holds one, its name does.
  const iconUser = name => word(name === 'search' ? 'IconMagnifier' : 'Icon' + name.replace(/[^a-z0-9]/gi, ''));      // @IconSearch was an app already, so the magnifying glass has a handle of its own
  // An icon of the kit, by its classes. rotate-1 to rotate-360 among them (or fa-rotate-) turns it that many degrees and leaves it there
  const iconBy = (classes, more = '') => { const turn = /(?:^| )(?:fa-)?rotate-(\d{1,3})(?= |$)/.exec(classes); return '<i class="' + classes + '"' + (turn ? ' style="rotate:' + turn[1] + 'deg"' : '') + more + ' aria-hidden="true"></i>'; };
  const icon = name => {
    const on = /-on$/.test(name), base = name.replace(/-on$/, ''), u = iconUser(base), c = u ? String(u.cover || '').trim() : '';
    const mine = /^[A-Za-z0-9_ -]*\bfa-[a-z0-9-]+[A-Za-z0-9_ -]*$/.test(c), at = u ? ' data-icon="@' + esc(u.handle) + '"' : '';
    if (kit) return iconBy((mine ? c : 'far fa-' + base) + (on ? ' fas' : ''), at);
    const set = window.MENCH_ICONS || {}, own = mine ? (c.match(/fa-[a-z0-9-]+/g) || []).map(x => x.slice(3)).find(x => set[x]) : '';
    const d = (own && (on ? set[own + '-on'] : null)) || set[own] || set[name] || set[base];
    return d ? '<svg class="ic" viewBox="0 0 ' + d[0] + ' ' + d[1] + '"' + at + ' aria-hidden="true"><path d="' + d[2] + '"/></svg>' : '';
  };
  const ICON_CLASS = /^(?=.*(?:^| )fa-[a-z0-9-]+(?: |$))[A-Za-z0-9_ -]+$/;   // a picture kept on the ledger as icon classes, such as "far fa-deer"
  // The cover of a user on the ledger, as an icon: its own classes when the icon kit has loaded, the nearest of the small
  // free set when it has not, and `or` (a name in that set) when the cover is not an icon at all.
  const coverIcon = (cover, or) => {
    const c = String(cover || '').trim();
    if (/^(https:\/\/|\/)\S+$/.test(c)) return '<img class="cvi" src="' + esc(c) + '" alt="" loading="lazy">';      // a cover that is a picture is drawn as that picture
    if (c && c.length <= 16 && !/[\w<>&\s]/.test(c)) return '<span class="cve">' + esc(c) + '</span>';              // and an emoji as itself
    if (ICON_CLASS.test(c) && kit) return iconBy(c);
    const known = ICON_CLASS.test(c) ? (c.match(/fa-[a-z0-9-]+/g) || []).map(x => x.slice(3)).find(x => (window.MENCH_ICONS || {})[x]) : '';
    // a cover may also name the kind whose colour it wears ("appender_" and the kind's id, as the ledger has always written it)
    const tint = ICON_CLASS.test(c) ? (c.match(/(?:^| )(appender_\d+)(?= |$)/) || [])[1] : '';
    return known || or ? (tint ? '<span class="' + tint + '">' + icon(known || or) + '</span>' : icon(known || or)) : '';
  };
  const pic = (handle, or) => coverIcon((word(handle) || {}).cover, or);     // the icon the ledger gives a part of the interface
  let tries = 0, started = false;                           // started: the reader is known and the page has been drawn for them
  const probe = setInterval(() => {
    // the kit's icons are drawn in place of the small set's; before the page's first drawing there is nothing to draw again,
    // and drawing then would be for a visitor: a member saw the sign-in screen for a moment (Shervin, 9 December)
    if (window.FontAwesome || window.FontAwesomeKitConfig) { kit = true; clearInterval(probe); if (started) render(); } else if (++tries > 20) clearInterval(probe);
  }, 300);

