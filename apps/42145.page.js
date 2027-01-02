  /* ---------- an entity's dynamic profile, in the editor ----------
     What Mench asks of an entity beyond its handle, name, picture and description (apps/42145.js on the server). The
     entities it is placed under that Mench lists as dynamic entities (@AtlasCamp, @ActiveMembers...) give it their profiles;
     each profile is a part that opens, under its own name and picture, holding its fields under theirs. A field is
     answered as its data type says: typed in, or chosen among the entities Mench places under it. Every name and
     picture here is an entity's own, read from Mench. Only the fields someone changed are sent when the editor is saved. */
  const dpDate = (f, v) => f.input === 'date' ? (!v || /^\d{4}-\d{2}-\d{2}$/.test(v) ? 'date' : 'text') : f.input === 'datetime-local' ? (!v || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? 'datetime-local' : 'text')
    : f.input === 'time' ? (!v || /^\d{2}:\d{2}/.test(v) ? 'time' : 'text') : f.input === 'month' ? (!v || /^\d{4}-\d{2}$/.test(v) ? 'month' : 'text') : f.input;      // a value kept in another shape is shown as it is, not as an empty date
  const dpBox = (f, v) => { const at = ' data-dpv data-link="' + esc(v.link || '') + '" data-was="' + esc(v.value) + '" placeholder="' + esc(f.hint || f.type.name) + '" aria-label="' + esc(f.name) + '" maxlength="' + longest('CharactersInAValue') + '" autocomplete="off"' + (f.locked || v.fixed ? ' disabled' : '');
    return f.input === 'text' ? '<textarea class="field dpta" rows="1"' + at + '>' + esc(v.value) + '</textarea>'      // words: one line that grows as more is written
      : '<input class="field"' + at + (f.input === 'url' ? webBox() : ' type="' + dpDate(f, v.value) + '"') + ' value="' + esc(v.value) + '"' + (f.input === 'number' ? ' step="any" inputmode="decimal"' : '') + '>'; };
  /* a choice of a whole list: what holds while nothing is chosen, then all there is to choose from, by name. The time zones by the part of the world, with the time it is there, and first those near at hand (`near`: as the time zone database
     calls them) */
  const clockIn = z => { try { return new Date().toLocaleTimeString(undefined, { timeZone: z, hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
  function dpWhole(f, near) {
    const now = f.options.find(o => o.on), all = [...f.options].sort((a, b) => a.name.localeCompare(b.name)), opt = o => '<option value="' + o.id + '"' + (o.on ? ' selected' : '') + '>' + esc(o.name) + '</option>', group = (name, list) => (!list.length ? '' : '<optgroup label="' + esc(name) + '">' + list.map(opt).join('') + '</optgroup>');
    const first = [...new Set([...near, now && now.called, Intl.DateTimeFormat().resolvedOptions().timeZone].filter(Boolean))].map(z => all.find(o => o.called === z)).filter(Boolean), parts = new Map(); if (first.length) for (const o of all) if (!first.includes(o)) { const part = o.called.split('/')[0].replace(/_/g, ' '); parts.set(part, [...(parts.get(part) || []), o]); }
    return '<select class="field" data-dps data-was="' + (now ? now.id : '') + '" aria-label="' + esc(f.name) + '"' + (f.locked ? ' disabled' : '') + '><option value="">' + (f.unsaid ? esc(f.unsaid) : Hx('SayNoneChosen', "None chosen")) + '</option>' + (parts.size ? group(Tx('SayTheOnesYouUseMost', "The ones you use most"), first) + [...parts].map(([name, list]) => group(name, list)).join('') : all.map(opt).join('')) + '</select>'
      + (now && now.called && first.length ? '<small class="dim">' + esc(clockIn(now.called)) + '</small>' : '');
  }
  const dpField = (f, near = []) => {
    const mark = (f.required ? '<span class="dpm" title="' + esc(W('Required')) + '" aria-label="' + esc(W('Required')) + '">' + pic('Required', 'check') + '</span>' : '') + (f.locked ? '<span class="dpm">' + icon('lock') + '</span>' : '');
    const head = '<div class="dph"><span class="dpn" data-glance="@' + esc(f.handle) + '">' + coverIcon(f.cover) + '<b>' + esc(f.name) + '</b></span>' + mark + '</div>' + (f.about ? '<small>' + esc(f.about) + '</small>' : '');
    // a site's left menu, what its phone app holds, or the menu every page of an entity or an intent has: what it holds, and the window that changes it (apps/7661209.page.js, apps/31916.page.js)
    const body = f.kind === 'menu' && f.holds.page ? '<div class="dpmenu"><span class="dim" data-pmheld="' + esc(f.holds.page) + '">' + (esc(f.holds.names.join(', ')) || Hx('SayNoAppYet', "No app yet")) + '</span>' + (f.locked ? '' : '<button type="button" class="btn line small" data-pagemenu="' + esc(f.holds.page) + '"' + (f.holds.of ? ' data-pmof="' + esc(f.holds.of) + '"' : '') + '>' + icon('gear') + '<span>' + Hx('SayChangeIt', "Change it") + '</span></button>') + '</div>'
      : f.kind === 'menu' ? '<div class="dpmenu"><span class="dim">' + dpHeld(f.holds.apps, f.holds.widgets) + '</span>' + (f.locked ? '' : '<button type="button" class="btn line small" data-mymenu="' + esc(f.holds.site) + '">' + icon('gear') + '<span>' + Hx('SayChangeTheLeftMenu', "Change the {left menu}") + '</span></button>') + '</div>'
      : f.kind === 'choice' && f.whole && !f.multi ? dpWhole(f, near)
      : f.kind === 'choice' ? '<div class="dpo' + (f.options.length > 12 ? ' many' : '') + '" role="' + (f.multi ? 'group' : 'radiogroup') + '" aria-label="' + esc(f.name) + '">'
        + f.options.map(o => ({ ...o, tip: [o.about, o.usual ? Tx('SayItHoldsUntilSomethingElseIsChosen1zga', "It holds until something else is chosen.") : ''].filter(Boolean).join(' ') })).map(o => '<label' + (o.tip ? ' title="' + esc(o.tip) + '"' : '') + '><input type="' + (f.multi ? 'checkbox' : 'radio') + '" name="dp' + f.id + '" value="' + o.id + '"' + (LOOKS[String(o.handle || '').toLowerCase()] !== undefined ? ' data-look="' + LOOKS[String(o.handle).toLowerCase()] + '"' : '') + (o.on ? ' checked data-was' : '') + (f.locked ? ' disabled' : '') + '><span>' + coverIcon(o.cover) + esc(o.name) + '</span></label>').join('') + '</div>'
      : f.kind === 'flag' ? '<label class="dpo one"><input type="checkbox" data-dpflag' + (f.on ? ' checked data-was' : '') + (f.locked ? ' disabled' : '') + '><span>' + coverIcon(f.cover) + esc(f.name) + '</span></label>' + (f.about ? '<small>' + esc(f.about) + '</small>' : '')
      : (f.values.length ? f.values : [{ link: '', value: '' }]).map(v => dpBox(f, v)).join('');
    return '<div class="dpf" data-dpf="' + f.id + '" data-dph="' + esc(f.handle) + '" data-kind="' + f.kind + '"' + (f.multi ? ' data-multi' : '') + (f.required ? ' data-required' : '') + '>' + (f.kind === 'flag' ? '' : head) + body + '</div>';
  };
  const dpDone = f => f.kind === 'choice' ? f.options.some(o => o.on) : !!f.on;
  const dpHtml = (p, want) => !p || !p.profiles.length ? '' : '<div class="dps">' + p.profiles.map(x => x.universal ? x.fields.map(f => dpField(f)).join('')
    // open: a profile pinned to the site being visited, and every profile of what a connection keeps (a listing, a booking, a
    // person), whose profile is what it is
    : '<details class="dp"' + (x.here || p.kept || (want && String(x.handle).toLowerCase() === String(want).toLowerCase()) ? ' open' : '') + (want && String(x.handle).toLowerCase() === String(want).toLowerCase() ? ' data-dpwant' : '') + '><summary><span class="dpt" data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover) + '<b>' + esc(x.name) + '</b></span>'
      + '<span class="dpv">' + x.via.map(v => '<span title="' + esc(v.name) + '">@' + esc(v.handle) + '</span>').join('') + '</span><i>' + x.fields.filter(dpDone).length + '/' + x.fields.length + '</i></summary>'
      + (x.about ? '<p class="dim">' + esc(x.about) + '</p>' : '') + x.fields.map(f => dpField(f)).join('') + '</details>').join('') + '</div>';
  // what was changed in the profile's fields, as the server takes it: nothing when nothing was
  function dpRead(form) {
    const fields = {};
    for (const el of form.querySelectorAll('[data-dpf]')) {
      const kind = el.dataset.kind;
      if (kind === 'choice') { const s = el.querySelector('[data-dps]'), all = [...el.querySelectorAll('input')]; if (s && !s.disabled && s.value !== s.dataset.was) fields[el.dataset.dpf] = { options: s.value ? [s.value] : [] }; if (all.some(i => !i.disabled && i.checked !== i.hasAttribute('data-was'))) fields[el.dataset.dpf] = { options: all.filter(i => i.checked).map(i => i.value) }; }
      else if (kind === 'flag') { const i = el.querySelector('[data-dpflag]'); if (i && !i.disabled && i.checked !== i.hasAttribute('data-was')) fields[el.dataset.dpf] = { on: i.checked }; }
      else { const boxes = [...el.querySelectorAll('[data-dpv]')].filter(i => !i.disabled); if (boxes.some(i => i.value.trim() !== i.dataset.was)) fields[el.dataset.dpf] = { values: boxes.map(i => ({ link: i.dataset.link, value: i.value })) }; }
    }
    return Object.keys(fields).length ? { fields } : null;
  }
  // a choice of one that is not required can be given up: pressing the chosen one again lets it go
  document.addEventListener('click', e => {
    const r = e.target.closest && e.target.closest('.dpf:not([data-required]) .dpo input[type=radio]');
    if (!r) return;
    if (r.dataset.held === '1') { r.checked = false; r.dataset.held = ''; } else { r.closest('.dpo').querySelectorAll('input').forEach(x => { x.dataset.held = ''; }); r.dataset.held = '1'; }
  });
  document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('dp') && d.open) d.querySelectorAll('.dpo input[type=radio][checked]').forEach(x => { if (x.checked) x.dataset.held = '1'; }); }, true);
  // a box of words is as tall as what it holds
  const dpGrow = t => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 260) + 'px'; };
  document.addEventListener('input', e => { if (e.target.classList && e.target.classList.contains('dpta')) dpGrow(e.target); });
  document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('dp') && d.open) d.querySelectorAll('.dpta').forEach(dpGrow); }, true);

