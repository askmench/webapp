  // https://mench.com/@3898679 Interface
  /* ---------- icons: Font Awesome's, once its kit has come, and a small free set until then ---------- */
  let kit = false;
  // An icon is the cover of an entity on Mench: the entity born @Icon and the icon's name (registry.js writes them, under
  // @Interface). Its cover says what is drawn, so Mench decides every icon; until Mench holds one, its name does.
  const iconEntity = name => word(name === 'search' ? 'IconMagnifier' : 'Icon' + name.replace(/[^a-z0-9]/gi, ''));      // @IconSearch was an app already, so the magnifying glass has a handle of its own
  // An icon of the kit, by its classes. rotate-1 to rotate-360 among them (or fa-rotate-) turns it that many degrees and leaves it there
  // the faces of a style few icons are worn in, and the names of an earlier Font Awesome, come with the first icon that needs them, where the icons are this site's own (apps/3898679.iconfiles.js)
  const RARE = /(?:^| )(?:fa[lt]?|fad[rlt]?|fass|fas[rlt]|fasd[srlt]|fa-(?:light|thin|duotone|sharp)[a-z-]*)(?= |$)/; let rare = false;
  const bringRare = () => { rare = true; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/icons.more.css?v=' + window.MENCH_KIT; document.head.append(l); };
  const iconBy = (classes, more = '') => { if (!rare && window.MENCH_KIT && RARE.test(classes)) bringRare(); const turn = /(?:^| )(?:fa-)?rotate-(\d{1,3})(?= |$)/.exec(classes); return '<i class="' + classes + '"' + (turn ? ' style="rotate:' + turn[1] + 'deg"' : '') + more + ' aria-hidden="true"></i>'; };
  // Until the kit has come an icon is drawn from the small set, or its place is kept where that has none, and it says which of the kit's it stands for (data-fa). That one
  // takes its place by itself (kitDraws): the page is not read and drawn again for it
  const iconSoon = (d, classes, more = '') => '<svg class="ic" data-fa="' + esc(classes) + '"' + (d ? ' viewBox="0 0 ' + d[0] + ' ' + d[1] + '"' : '') + more + ' aria-hidden="true">' + (d ? '<path d="' + d[2] + '"/>' : '') + '</svg>';
  // `as`: the classes a cover names, to which `name` is the nearest of the small set
  const icon = (name, as = '') => {
    const on = /-on$/.test(name), base = name.replace(/-on$/, ''), u = iconEntity(base), c = u ? String(u.cover || '').trim() : '';
    const mine = /^[A-Za-z0-9_ -]*\bfa-[a-z0-9-]+[A-Za-z0-9_ -]*$/.test(c), at = u && !as ? ' data-icon="@' + esc(u.handle) + '"' : '', classes = as || (mine ? c : 'far fa-' + base) + (on ? ' fas' : '');
    if (kit) return iconBy(classes, at);
    const set = window.MENCH_ICONS || {}, own = mine ? (c.match(/fa-[a-z0-9-]+/g) || []).map(x => x.slice(3)).find(x => set[x]) : '';
    return iconSoon((own && (on ? set[own + '-on'] : null)) || set[own] || set[name] || set[base], classes, at);
  };
  const ICON_CLASS = /^(?=.*(?:^| )fa-[a-z0-9-]+(?: |$))[A-Za-z0-9_ -]+$/;   // a picture kept on Mench as icon classes, such as "far fa-deer"
  // The cover of an entity on Mench, as an icon: its own classes when the icon kit has loaded, the nearest of the small
  // free set when it has not, and `or` (a name in that set) when the cover is not an icon at all.
  const coverIcon = (cover, or) => {
    const c = String(cover || '').trim();
    if (/^(https:\/\/|\/)\S+$/.test(c)) return '<img class="cvi" src="' + esc(c) + '" alt="" loading="lazy">';      // a cover that is a picture is drawn as that picture
    if (c && c.length <= 16 && !/[\w<>&\s]/.test(c)) return '<span class="cve">' + esc(c) + '</span>';              // and an emoji as itself
    if (!ICON_CLASS.test(c)) return or ? icon(or) : '';
    if (kit) return iconBy(c);
    const near = (c.match(/fa-[a-z0-9-]+/g) || []).map(x => x.slice(3)).find(x => (window.MENCH_ICONS || {})[x]) || or || '';
    // a cover may also name the kind whose colour it wears ("appender_" and the kind's id, as Mench has always written it)
    const tint = (c.match(/(?:^| )(appender_\d+)(?= |$)/) || [])[1];
    return tint ? '<span class="' + tint + '">' + icon(near, c) + '</span>' : icon(near, c);
  };
  const pic = (handle, or) => coverIcon((word(handle) || {}).cover, or);     // the icon Mench gives a part of the interface
  // The kit's own take the place of what stands for them once its styles and the fonts these need are here, so none is missing for a moment; what is drawn from then on has them at once
  const kitDraws = () => { kit = true; document.querySelectorAll('[data-fa]').forEach(x => { x.outerHTML = iconBy(x.dataset.fa, x.dataset.icon ? ' data-icon="' + esc(x.dataset.icon) + '"' : ''); }); };
  (function kitLook(wait, left) {
    const box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;pointer-events:none';
    if (window.MENCH_KIT || window.FontAwesomeKitConfig) { box.innerHTML = [...new Set(['far fa-check', ...[...document.querySelectorAll('[data-fa]')].map(x => x.dataset.fa)])].map(c => iconBy(c)).join(''); document.body.append(box); }
    const read = box.firstChild && box.offsetWidth >= 0 && getComputedStyle(box.firstChild, '::before').content !== 'none';      // (laid out, so the fonts they need are asked for)
    if (read) return Promise.race([document.fonts.ready, new Promise(done => setTimeout(done, 3000))]).then(() => { box.remove(); for (const ms of [0, 1000, 5000]) setTimeout(kitDraws, ms); });      // (and once more for what was put together before and shown after)
    box.remove(); if (left > 0) setTimeout(kitLook, wait, Math.min(1000, wait * 1.3), left - wait);
  })(40, 60000);
