  /* ---------- a new app ----------
     One window asks what an app is called (its handle and its picture come from the name, apps/6198.page.js), what each thing in it says, and who may open it; the server writes the entity and the intents it is made of (apps/7938657.js, make).
     It is opened by the button Add of Marketplace, among the apps, by whoever may make apps (@MayMakeApps) */
  const na = { rows: [], name: 0, most: 0 }, naField = (name = '') => ({ name, kind: 'text', optional: true, options: '' });
  const naRow = (f, i) => { const picks = f.kind === 'choice' || f.kind === 'several', once = na.rows.some(x => x !== f && x.kind === 'listing');
    return '<li class="narow" data-narow="' + i + '"><input class="field" data-na="name" maxlength="' + esc(na.name) + '" value="' + esc(f.name) + '" placeholder="' + esc(Tx('SayWhatItIsCalledSuchAsStage8d82', "What it is called, such as Stage")) + '" aria-label="' + esc(Tx('SayNameOfAField', "Name of a field")) + '" autocomplete="off"><select class="field" data-na="kind" aria-label="' + esc(Tx('SayWhatItHolds', "What it holds")) + '">' + menuChoices('AppAsks').filter(k => !(once && k.key === 'listing')).map(k => '<option value="' + esc(k.key) + '"' + (k.key === f.kind ? ' selected' : '') + '>' + esc(k.name) + '</option>').join('') + '</select>'
      + '<button type="button" class="nax" data-naout aria-label="' + esc(Tx('SayTakeItOut', "Take it out")) + '">×</button>' + (picks ? '<input class="field nawide" data-na="options" maxlength="600" value="' + esc(f.options) + '" placeholder="' + esc(Tx('SayWhatItCanBeSuchAsNewStartedDone3u1g', "What it can be, such as New, Started, Done")) + '" aria-label="' + esc(Tx('SayWhatItCanBe', "What it can be")) + '" autocomplete="off">' : '')
      + '<label class="nawide nahow"><input type="checkbox" data-na="needed"' + (f.optional ? '' : ' checked') + '> ' + Hx('SayMustBeFilledIn', "Must be filled in") + '</label></li>'; };
  const naDraw = () => { const at = $('narows'), more = document.querySelector('[data-namore]'); if (at) at.innerHTML = na.rows.map(naRow).join(''); if (more) more.hidden = na.rows.length >= na.most; };
  async function naOpen() {
    const r = await get('/api/app').catch(() => null), mine = (r && r.spaces) || []; if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); Object.assign(na, { name: r.name, most: r.fields, rows: [naField(Tx('SayDetails', "Details"))] });
    dialog(Tx('SayNewApp', "New {app}"), icon('plus'), fl('nu_name', W('username'), '<input class="field" id="nu_name" name="name" maxlength="' + esc(r.name) + '" placeholder="' + esc(Tx('SayWhatItListsSuchAsIdeas6mmu', "What it lists, such as Ideas")) + '" autocomplete="off" required>')
      + fl('nu_handle', W('entityhandle'), '<div class="tagin"><span>@</span><input id="nu_handle" name="handle" data-handle data-was="" maxlength="30" autocomplete="off" autocapitalize="off" spellcheck="false"></div><span class="hsay" role="status" aria-live="polite"></span>', Hx('SayLettersAndDigitsMadeFromTheNameWhenYouMoveOn3j0l', "Letters and digits. Made from the name when you move on from it; change it if you like.")) + coverField('nu_cover', { cover: '', name: '' }, true)
      + fl('na_about', Tx('SayWhatItIsFor', "What it is for"), '<input class="field" id="na_about" name="about" maxlength="' + esc(r.about) + '" autocomplete="off">')
      + '<div class="fl"><span>' + Hx('SayWhatEachThingInItSays', "What each thing in it says") + '</span><ol class="narows"><li class="narow"><input class="field" name="title" maxlength="' + esc(r.name) + '" value="' + esc(Tx('SayTitle', "Title")) + '" aria-label="' + esc(Tx('SayWhatItsTitleIsCalled', "What its title is called")) + '" autocomplete="off"><span class="dim">' + Hx('SayItsFirstLine', "Its first line") + '</span></li></ol><ol class="narows" id="narows"></ol><button type="button" class="btn small line" data-namore>' + icon('plus') + ' ' + Hx('SayAddAField', "Add a field") + '</button></div>'
      + (mine.length ? fl('na_space', Tx('SayWhoMayOpenIt', "Who may open it"), '<select class="field" id="na_space" name="space"><option value="">' + Hx('SayEveryoneWhoSignsIn', "Everyone who signs in") + '</option>' + mine.map(p => '<option value="' + esc(p.handle) + '">' + esc(p.name) + '</option>').join('') + '</select>') : '')
      + dlgEnd(Tx('SayMakeTheApp', "Make the {app}")), { save: 'newapp' });
    naDraw();
  }
  naOpen = windowOnce(naOpen);
  // Once made, the app is opened: what the site is called is read again, so that this page knows it
  saves.newapp = async (form, d) => {
    const r = await post('/api/app', { make: { name: d.get('name'), handle: d.get('handle'), cover: d.get('cover'), about: d.get('about'), title: d.get('title'), space: d.get('space') || '', fields: na.rows } }).catch(() => null);
    if (!r || !r.ok) return (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again");
    const l = await ask('/api/legend?menus=1').catch(() => null); if (l && l.tree) { LEGEND = l; saidIn(); } $('dlg').close(); toast(Tx('SayIsReady4mqe', "{} is ready", r.name)); go('/' + r.handle.toLowerCase());
  };
  document.addEventListener('input', e => { const at = e.target.closest && e.target.closest('#narows [data-narow]'); if (at && ['name', 'options'].includes(e.target.dataset.na)) na.rows[Number(at.dataset.narow)][e.target.dataset.na] = e.target.value; });
  document.addEventListener('change', e => { const at = e.target.closest && e.target.closest('#narows [data-narow]'), f = at && na.rows[Number(at.dataset.narow)], what = f && e.target.dataset.na; if (what === 'needed') f.optional = !e.target.checked; else if (what === 'kind') { f.kind = e.target.value; naDraw(); } });
  document.addEventListener('click', e => { if (!e.target.closest) return;
    if (e.target.closest('[data-namore]')) { na.rows.push(naField()); naDraw(); const all = document.querySelectorAll('#narows [data-na=name]'); return all[all.length - 1].focus(); }
    const out = e.target.closest('[data-naout]'); if (out) { na.rows.splice(Number(out.closest('[data-narow]').dataset.narow), 1); naDraw(); } });
