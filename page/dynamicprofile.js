  /* ---------- a user's dynamic profile, in the editor ----------
     What the ledger asks of a user beyond its handle, name, picture and description (profiles.js on the server). The
     users it is placed under that the ledger lists as dynamic users (@AtlasCamp, @ActiveUsers...) give it their profiles;
     each profile is a part that opens, under its own name and picture, holding its fields under theirs. A field is
     answered as its data type says: typed in, or chosen among the users the ledger places under it. Every name and
     picture here is a user's own, read from the ledger. Only the fields someone changed are sent when the editor is saved. */
  const dpDate = (f, v) => f.input === 'date' ? (!v || /^\d{4}-\d{2}-\d{2}$/.test(v) ? 'date' : 'text') : f.input === 'datetime-local' ? (!v || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? 'datetime-local' : 'text')
    : f.input === 'time' ? (!v || /^\d{2}:\d{2}/.test(v) ? 'time' : 'text') : f.input === 'month' ? (!v || /^\d{4}-\d{2}$/.test(v) ? 'month' : 'text') : f.input;      // a value kept in another shape is shown as it is, not as an empty date
  const dpBox = (f, v) => { const at = ' data-dpv data-link="' + esc(v.link || '') + '" data-was="' + esc(v.value) + '" placeholder="' + esc(f.hint || f.type.name) + '" aria-label="' + esc(f.name) + '" maxlength="4000" autocomplete="off"' + (f.locked || v.fixed ? ' disabled' : '');
    return f.input === 'text' ? '<textarea class="field dpta" rows="1"' + at + '>' + esc(v.value) + '</textarea>'      // words: one line that grows as more is written
      : '<input class="field" type="' + dpDate(f, v.value) + '"' + at + ' value="' + esc(v.value) + '"' + (f.input === 'number' ? ' step="any" inputmode="decimal"' : '') + '>'; };
  /* A site's Default Left Menu (Shervin, 16 December 2026, 1:03 am, and 1:35 am: "When I'm selecting the left menu, apps
     also allow me to select the widgets that may or may not load by default for each website. They then allow me to sort
     the apps and the widgets (the ones that I selected) so that it can store that order properly for everyone to load by
     default"). Two parts, the apps and the widgets, each in two lists side by side (one under the other on a phone): what
     is in the menu, checked, in its order, dragged into place by its grip as in the Left Menu Editor (rowSorter); and
     what can be added, A to Z. Checking one puts it at the foot of the first list, unchecking one takes it back to the
     second. Saving writes the site's follows and blocks, and its order and widgets (leftmenu.js). */
  const dpMenuSaid = (a, ofA, w, ofW) => Hx('SayOfAppsAndOfWidgetsAreInThisSitesMenu0mcu', "{} of {} apps and {} of {} widgets are in this site's menu", a, ofA, w, ofW);
  const dpMenuGrip = name => '<button type="button" class="lmegrip" data-lmegrip aria-label="' + Hx('SayMoveDragItOrPressTheUpOrDownArrowKey6fj1', "Move {}: drag it, or press the up or down arrow key", esc(name)) + '"></button>';
  const dpMenuRow = (f, o, group, on) => '<li class="dpmi" data-dpmid="' + o.id + '"' + (o.about ? ' title="' + esc(o.about) + '"' : '') + '>' + (on && !f.locked ? dpMenuGrip(o.name) : '')
    + '<label><input type="checkbox" data-dpmk="' + group + '" value="' + o.id + '"' + (on ? ' checked' : '') + (o.on ? ' data-was' : '') + (f.locked ? ' disabled' : '') + '><span class="dpmic">' + coverIcon(o.cover, 'grid') + '</span><span class="dpmn">' + esc(o.name) + '</span></label></li>';
  const dpMenuNone = group => '<li class="dpmnone dim">' + (group === 'apps' ? Hx('SayNoAppIsInTheMenuCheckOneToAddIt1s68', "No app is in the menu. Check one to add it.") : Hx('SayNoWidgetIsShownCheckOneToShowIt6kb5', "No widget is shown. Check one to show it.")) + '</li>';
  const dpMenuGroup = (f, group, items, onHead, offHead) => {
    const on = items.filter(o => o.on), off = items.filter(o => !o.on).sort((x, y) => String(x.name).localeCompare(String(y.name)));
    return '<div class="dpmg" data-dpmg="' + group + '" data-was="' + on.map(o => o.id).join(',') + '">'
      + '<section class="dpmcol"><b class="dpmh">' + onHead + ' <span class="dim" data-dpmn>' + on.length + '</span></b><ol class="dpmlist dpmon">' + (on.map(o => dpMenuRow(f, o, group, true)).join('') || dpMenuNone(group)) + '</ol></section>'
      + '<section class="dpmcol"><b class="dpmh">' + offHead + ' <span class="dim" data-dpmn>' + off.length + '</span></b><ul class="dpmlist dpmoff">' + off.map(o => dpMenuRow(f, o, group, false)).join('') + '</ul></section></div>'; };
  const dpField = f => {
    const mark = (f.required ? '<span class="dpm" title="' + esc(W('Required')) + '" aria-label="' + esc(W('Required')) + '">' + pic('Required', 'check') + '</span>' : '') + (f.locked ? '<span class="dpm">' + icon('lock') + '</span>' : '');
    const head = '<div class="dph"><span class="dpn" data-glance="@' + esc(f.handle) + '">' + coverIcon(f.cover) + '<b>' + esc(f.name) + '</b></span>' + mark + '</div>' + (f.about ? '<small>' + esc(f.about) + '</small>' : '');
    /* A site's Default Left Menu (16 December 2026): every app its menu can show, one line each with a box to check, in
       the order the menu draws them and the others after, A to Z. What is checked is in the menu of everyone on the site
       who has no menu of their own; saving writes the site's follows and blocks (leftmenu.js checklist). */
    const wl = f.widgets || [];
    const body = f.kind === 'menu' ? '<div class="dpmenu" role="group" aria-label="' + esc(f.name) + '"><p class="dim dpmc" data-dpmc>' + dpMenuSaid(f.options.filter(o => o.on).length, f.options.length, wl.filter(o => o.on).length, wl.length) + '</p>'
        + dpMenuGroup(f, 'apps', f.options, esc(menuSay('SiteMenuParts', 'apps')), esc(menuSay('SiteMenuParts', 'appsadd')))
        + (wl.length ? dpMenuGroup(f, 'widgets', wl, esc(menuSay('SiteMenuParts', 'widgets')), esc(menuSay('SiteMenuParts', 'widgetsadd'))) : '')
        + '<span class="vh" role="status" aria-live="polite" data-dpmlive></span></div>'
      : f.kind === 'choice' ? '<div class="dpo' + (f.options.length > 12 ? ' many' : '') + '" role="' + (f.multi ? 'group' : 'radiogroup') + '" aria-label="' + esc(f.name) + '">'
        + f.options.map(o => '<label' + (o.about ? ' title="' + esc(o.about) + '"' : '') + '><input type="' + (f.multi ? 'checkbox' : 'radio') + '" name="dp' + f.id + '" value="' + o.id + '"' + (LOOKS[String(o.handle || '').toLowerCase()] !== undefined ? ' data-look="' + LOOKS[String(o.handle).toLowerCase()] + '"' : '') + (o.on ? ' checked data-was' : '') + (f.locked ? ' disabled' : '') + '><span>' + coverIcon(o.cover) + esc(o.name) + '</span></label>').join('') + '</div>'
      : f.kind === 'flag' ? '<label class="dpo one"><input type="checkbox" data-dpflag' + (f.on ? ' checked data-was' : '') + (f.locked ? ' disabled' : '') + '><span>' + coverIcon(f.cover) + esc(f.name) + '</span></label>'
      : (f.values.length ? f.values : [{ link: '', value: '' }]).map(v => dpBox(f, v)).join('');
    return '<div class="dpf" data-dpf="' + f.id + '" data-dph="' + esc(f.handle) + '" data-kind="' + f.kind + '"' + (f.multi ? ' data-multi' : '') + (f.required ? ' data-required' : '') + '>' + (f.kind === 'flag' ? '' : head) + body + '</div>';
  };
  const dpDone = f => f.kind === 'choice' || f.kind === 'menu' ? f.options.some(o => o.on) : !!f.on;
  const dpHtml = (p, want) => !p || !p.profiles.length ? '' : '<div class="dps">' + p.profiles.map(x => x.universal ? x.fields.map(dpField).join('')
    // open: a profile pinned to the site being visited, and every profile of what a connection keeps (a listing, a booking, a person), whose profile is what it is (Shervin, 10 December)
    : '<details class="dp"' + (x.here || p.kept || (want && String(x.handle).toLowerCase() === String(want).toLowerCase()) ? ' open' : '') + (want && String(x.handle).toLowerCase() === String(want).toLowerCase() ? ' data-dpwant' : '') + '><summary><span class="dpt" data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover) + '<b>' + esc(x.name) + '</b></span>'
      + '<span class="dpv">' + x.via.map(v => '<span title="' + esc(v.name) + '">@' + esc(v.handle) + '</span>').join('') + '</span><i>' + x.fields.filter(dpDone).length + '/' + x.fields.length + '</i></summary>'
      + (x.about ? '<p class="dim">' + esc(x.about) + '</p>' : '') + x.fields.map(dpField).join('') + '</details>').join('') + '</div>';
  // what was changed in the profile's fields, as the server takes it: nothing when nothing was
  function dpRead(form) {
    const fields = {};
    for (const el of form.querySelectorAll('[data-dpf]')) {
      const kind = el.dataset.kind;
      if (kind === 'menu') {      // the apps and the widgets checked, each in the order of its list; sent when either changed, or its order did
        const grp = n => el.querySelector('.dpmg[data-dpmg="' + n + '"]'), ids = n => grp(n) ? [...grp(n).querySelectorAll('.dpmon input:checked')].map(i => i.value) : [];
        if (!el.querySelector('.dpmenu input:disabled') && ['apps', 'widgets'].some(n => grp(n) && ids(n).join(',') !== grp(n).dataset.was)) fields[el.dataset.dpf] = { options: ids('apps'), widgets: ids('widgets') };
      }
      else if (kind === 'choice') { const all = [...el.querySelectorAll('input')]; if (all.some(i => !i.disabled && i.checked !== i.hasAttribute('data-was'))) fields[el.dataset.dpf] = { options: all.filter(i => i.checked).map(i => i.value) }; }
      else if (kind === 'flag') { const i = el.querySelector('[data-dpflag]'); if (i && !i.disabled && i.checked !== i.hasAttribute('data-was')) fields[el.dataset.dpf] = { on: i.checked }; }
      else { const boxes = [...el.querySelectorAll('[data-dpv]')].filter(i => !i.disabled); if (boxes.some(i => i.value.trim() !== i.dataset.was)) fields[el.dataset.dpf] = { values: boxes.map(i => ({ link: i.dataset.link, value: i.value })) }; }
    }
    return Object.keys(fields).length ? { fields } : null;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-editme]'); if (b) { e.preventDefault(); act('editUser', { k: 'user', user: b.dataset.editme, own: true }); } });      // a member's own profile: one press opens its editor
  // a choice of one that is not required can be given up: pressing the chosen one again lets it go
  document.addEventListener('click', e => {
    const r = e.target.closest && e.target.closest('.dpf:not([data-required]) .dpo input[type=radio]');
    if (!r) return;
    if (r.dataset.held === '1') { r.checked = false; r.dataset.held = ''; } else { r.closest('.dpo').querySelectorAll('input').forEach(x => { x.dataset.held = ''; }); r.dataset.held = '1'; }
  });
  document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('dp') && d.open) d.querySelectorAll('.dpo input[type=radio][checked]').forEach(x => { if (x.checked) x.dataset.held = '1'; }); }, true);
  // a site's Default Left Menu: a box checked puts its row at the foot of what is in the menu, with its grip; one unchecked
  // takes it back among what can be added, A to Z. The counts follow.
  const dpMenuCount = box => { const n = (g, sel) => g ? g.querySelectorAll(sel).length : 0, a = box.querySelector('[data-dpmg=apps]'), w = box.querySelector('[data-dpmg=widgets]');
    for (const g of box.querySelectorAll('.dpmg')) { const [on, off] = g.querySelectorAll('[data-dpmn]'); on.textContent = n(g, '.dpmon .dpmi'); off.textContent = n(g, '.dpmoff .dpmi');
      const ol = g.querySelector('.dpmon'), none = ol.querySelector('.dpmnone'); if (ol.querySelector('.dpmi') && none) none.remove(); else if (!ol.querySelector('.dpmi') && !none) ol.insertAdjacentHTML('beforeend', dpMenuNone(g.dataset.dpmg)); }
    box.querySelector('[data-dpmc]').innerHTML = dpMenuSaid(n(a, '.dpmon .dpmi'), n(a, '.dpmi'), n(w, '.dpmon .dpmi'), n(w, '.dpmi')); };
  document.addEventListener('change', e => { const i = e.target, g = i.closest && i.closest('.dpmg'); if (!g || !i.matches('input[data-dpmk]')) return;
    const li = i.closest('li'), name = li.querySelector('.dpmn').textContent;
    if (i.checked) { if (!li.querySelector('[data-lmegrip]')) li.insertAdjacentHTML('afterbegin', dpMenuGrip(name)); g.querySelector('.dpmon').appendChild(li);
      li.classList.add('dpmnew'); setTimeout(() => li.classList.remove('dpmnew'), 2600); li.scrollIntoView({ block: 'nearest' }); }
    else { const grip = li.querySelector('[data-lmegrip]'); if (grip) grip.remove(); const ul = g.querySelector('.dpmoff');
      ul.insertBefore(li, [...ul.children].find(x => x.querySelector('.dpmn').textContent.localeCompare(name) > 0) || null); }
    i.focus(); dpMenuCount(g.closest('.dpmenu')); });
  // what is in the menu is put in order by dragging, as in the Left Menu Editor
  rowSorter(document.body, { rows: '.dpmon > li.dpmi', held: 'dpmdrag', can: li => !li.querySelector('input:disabled'), box: ol => ol.closest('dialog form') || ol,
    said: (li, at, of) => { const box = li.closest('.dpmenu'); if (box) box.querySelector('[data-dpmlive]').textContent = Tx('SayIsNowOf26j8', "{} is now {} of {}", li.querySelector('.dpmn').textContent, at, of); } });
  // a box of words is as tall as what it holds
  const dpGrow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 260) + 'px'; };
  document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('dpta')) dpGrow(e.target); });
  document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('dp') && d.open) d.querySelectorAll('.dpta').forEach(dpGrow); }, true);

