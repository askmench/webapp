  /* ---------- an app that is a list ----------
     What stands under an entity of Mench, a line each, with what is said of each in columns (apps/7938657.list.js on the server). It is drawn as any list of such an app is (sapList, apps/7938657.page.js). A list that is longer than a page is looked
     through, narrowed and put in order on the server (`asks`), a shorter one here.
     What stands in a cell is changed there: a press on it opens it, Enter or leaving it keeps what it says then, and Escape leaves it as it was. A list something stands in or not is ticked. Whoever may not change it proposes it, and the cell says what it
     said until somebody says yes. */
  const salAt = s => '?' + [['q', s.find], ['only', Object.entries(s.only).filter(([, v]) => v).map(([k, v]) => k + ':' + v.replace(/[%:;]/g, encodeURIComponent)).join(';')], ['sort', s.by && (s.down ? '-' : '') + s.by]].filter(([, v]) => v).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  // looked through on the server: a moment after the last key, and of several answers the one to what was asked last
  function salAsk(s) {
    clearTimeout(s.soon); s.soon = setTimeout(async () => {
      const at = s.asked = (s.asked || 0) + 1, r = await get('/api/app/' + s.key + salAt(s)).catch(() => null); if (!r || !r.ok || at !== s.asked) return; Object.assign(s, { rows: r.rows, more: r.more || 0 }); Object.assign(s.data, { found: r.found, total: r.total }); sapDraw(s);
    }, 220);
  }
  const salMore = s => '/api/app/' + s.key + salAt(s) + '&before=' + s.more;
  const salHead = (s, r) => (r.total === undefined ? '' : '<b class="hnum">' + n(r.total) + '</b>') + (r.adds ? '<button type="button" class="btn small" data-saladd>' + icon('plus') + ' ' + Hx('SayAdd', "Add") + '</button>' : '');
  const salFoot = r => '<p class="hint pad">' + Hx('SayItShowsWhatStandsUnder7hrx', "It shows what stands under {}.", r.of.map(u => '<a class="at" href="/@' + esc(u.handle) + '">@' + esc(u.handle) + '</a>').join(', ')) + '</p>';
  const salRow = (s, el) => { const td = el.closest('[data-salat]'); if (!td) return {}; const [h, key] = td.dataset.salat.split(' '), row = s.rows.find(r => r.h === h), i = s.data.columns.findIndex(c => c.key === key); return { td, row, i, c: s.data.columns[i] }; };
  const salPen = (c, r) => (!c.edit ? '' : c.edit.how === 'on' ? '' : '<button type="button" class="salpen" data-salpen aria-label="' + esc(Tx('SayChangeOf8cs0', "Change {} of {}", c.name, r.title)) + '">' + icon('pen') + '</button>');
  const salTick = (c, r, cell) => '<input type="checkbox" data-saltick' + (cell ? ' checked' : '') + ' aria-label="' + esc(Tx('SayOf0d97', "{} of {}", c.name, r.title)) + '">';
  // a cell as it is to be read from now on, before the server has said it
  const salSays = (c, v) => { if (!v) return null; if (c.edit.how !== 'says') return { t: v.replace(/(^|[\s,])@/g, '$1') }; const num = c.how === 'number' ? Number(v.replace(/,/g, '')) : NaN; return { t: isNaN(num) ? v : n(num), v: isNaN(num) ? undefined : num, was: v, to: /^https?:\/\/\S+$/.test(v) ? v : undefined }; };
  function salKeep(s, h, c, i, to) {
    const row = s.rows.find(r => r.h === h); if (!row) return; const had = row.cells[i], next = c.edit.how === 'on' ? (to ? { on: true } : null) : salSays(c, to);
    atOnce({ on: 'app/' + s.key + '/' + h, part: c.key, to: '/api/app/' + s.key, body: { set: { of: h, key: c.key, to } }, show: on => { const at = s.rows.find(r => r.h === h); if (at && !c.edit.waits) { at.cells[i] = on ? next : had; sapDraw(s); } },
      yes: got => { if (got.waits) toast(Tx('SayProposedItWaitsForAYes19fq', "Proposed. It waits for a yes")); } }); if (c.edit.waits) sapDraw(s);
  }
  function salOpen(s, el) {
    const { td, row, i, c } = salRow(s, el); if (!td || !c || !c.edit || td.querySelector('.salbox')) return; const cell = row.cells[i], e = c.edit, was = e.how === 'says' ? (cell && cell.was) || '' : e.how === 'names' ? (cell ? (cell.h ? '@' + cell.h : '') : '') : (cell && cell.t) || '', say = ' aria-label="' + esc(Tx('SayOf0d97', "{} of {}", c.name, row.title)) + '"';
    if (cell && cell.more) return toast(Tx('SayItSaysSeveralThingsChangeItOnThePageOf60k0', "It says several things. Change it on the page of {}", row.title));
    td.innerHTML = '<span class="salbox">' + (e.how === 'picks' && e.options && !e.several ? '<select class="field" data-salto' + say + '><option value=""></option>' + e.options.map(o => '<option' + (o === was ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>'
      : '<input class="field" data-salto' + say + (e.how === 'names' ? ' data-whom="any" list="salwhom" placeholder="@' + esc(Tx('SayHandle72zy', "{handle}")) + '"' : e.is === 'date' ? ' type="date"' : e.is === 'url' ? ' type="url" placeholder="https://"' : c.how === 'number' ? ' inputmode="decimal"' : '') + ' maxlength="' + longest('CharactersInAValue') + '" autocomplete="off" value="' + esc(was) + '">' + (e.how === 'names' ? '<datalist id="salwhom"></datalist>' : '')) + '</span>';
    const box = td.querySelector('[data-salto]'); let over = false; const end = keep => { if (over) return; over = true; const to = box.value.trim(); if (keep && to !== was) salKeep(s, row.h, c, i, to); else sapDraw(s); };
    box.focus(); if (box.select) box.select(); box.addEventListener('keydown', k => { if (k.key === 'Enter') { k.preventDefault(); end(true); } else if (k.key === 'Escape') { k.stopPropagation(); end(false); } }); box.addEventListener('blur', () => end(true)); if (box.tagName === 'SELECT') box.addEventListener('change', () => end(true));
  }
  const salAdd = windowOnce(async s => { dialog(Tx('SayAddTo9rm9', "Add to {}", s.data.app.name), coverIcon(s.data.app.cover, 'plus'), fl('salwho', Tx('SayName', "Name"), whomBox('who', Tx('SayName', "Name"), Tx('SayANameOrForOneThatIsThere4he8', "A name, or @ for one that is there")).replace('data-whom', 'data-whom="any" id="salwho"')) + dlgEnd(Tx('SayAdd', "Add")), { save: 'saladd', key: s.key }); });
  saves.saladd = async (form, d) => { const s = sapOf(form.dataset.key), r = await post('/api/app/' + s.key, { put: String(d.get('who') || '').trim() }).catch(() => null); if (!r || !r.ok) return (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); $('dlg').close(); toast(Tx('SayAdded', "Added")); render(); };
  document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('a, input, select, [data-salpen], [data-saladd], [data-salat]'), s = el && !el.matches('a, input, select') && sapAt(el); if (!s) return; if (el.matches('[data-saladd]')) return salAdd(s); const { c } = salRow(s, el); if (c && c.edit && c.edit.how !== 'on') salOpen(s, el); });
  document.addEventListener('change', e => { const s = e.target.matches && e.target.matches('[data-saltick]') && sapAt(e.target); if (!s) return; const { row, i, c } = salRow(s, e.target); if (row) salKeep(s, row.h, c, i, e.target.checked ? '1' : ''); });
