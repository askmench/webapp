  // https://mench.com/@4997 Entity Mass Updates
  /* ---------- many at once: select rows, then do one thing to all of them ----------
     An administrator can turn a list into a list to pick from. Each row or card that carries a dropdown can be picked; a bar
     at the foot of the window says how many are, and offers what can be done to them all. Those are Mench's own
     lists of mass actions (@EntityMassUpdates for entities, @IntentMassUpdates for intents) and the removals of the dropdowns, each under
     its own name. Every one picked is changed by the same rules as one at a time; what could not be changed is named. */
  const sel = { on: false, kind: '', items: new Map() };       // items: key → { ref, link }
  const PICKABLE = '#main .row, #main article.intent';
  const pickOf = el => { const b = el.querySelector(':scope > .dd [data-dd], :scope > div > .dd [data-dd]'); if (!b) return null;
    const c = JSON.parse(b.dataset.dd), kind = c.intent ? 'intents' : c.entity ? 'entities' : ''; return kind ? { kind, key: kind + ':' + (kind === 'intents' ? c.intent : c.entity).toLowerCase(), ref: kind === 'intents' ? c.intent : c.entity, link: c.link && (c.between || c.view) ? c.link : '' } : null; };
  const bulkOf = () => { const b = (LEGEND.menus || {}).bulk || {}, items = [...sel.items.values()];
    return [...(b[sel.kind] || []), ...(items.length && items.every(x => x.link) ? (b.links || []) : [])]; };
  function selBar() {
    let bar = $('selbar');
    // the bar shows only once Mass editor is chosen in the ⋯ of an entity or an intent
    if (!sel.on || !MANY.some(given)) { if (bar) bar.remove(); document.body.classList.remove('selecting'); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'selbar'; bar.className = 'selbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', Tx('SaySelectMany', "Select many")); document.body.appendChild(bar); }
    document.body.classList.toggle('selecting', sel.on);
    for (const el of document.querySelectorAll(PICKABLE)) { const p = pickOf(el); el.classList.toggle('picked', sel.on && !!p && sel.items.has(p.key)); }
    const count = sel.items.size;
    bar.innerHTML = !sel.on ? '<button type="button" class="btn line small" data-sel="on">' + icon('check') + Hx('SaySelect', "Select") + '</button>'
      : '<b aria-live="polite">' + Hx('SaySelected4dip', "{} selected", n(count)) + '</b><button type="button" class="btn line small" data-sel="all" data-short="' + Hx('SayAll', "All") + '">' + Hx('SayAllOnThisPage', "All on this page") + '</button>'
        + '<select class="field" id="selact" aria-label="' + Hx('SayWhatToDoWithTheSelected', "What to do with the selected") + '"' + (count ? '' : ' disabled') + '><option value="">' + (count ? Hx('SayChooseWhatToDo075y', "Choose what to do…") : Hx('SayPickRowsFirst', "Pick rows first")) + '</option>'
        + bulkOf().map(a => '<option value="' + a.id + '">' + esc(a.name) + '</option>').join('') + '</select>'
        + '<button type="button" class="btn small" data-sel="off">' + Hx('SayDone', "Done") + '</button>';
  }
  const selStop = () => { sel.on = false; sel.kind = ''; sel.items.clear(); selBar(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sel]');
    if (b) {
      e.preventDefault(); e.stopPropagation();
      if (b.dataset.sel === 'on') sel.on = true;
      else if (b.dataset.sel === 'off') return selStop();
      else for (const el of document.querySelectorAll(PICKABLE)) { const p = pickOf(el); if (p && (!sel.kind || sel.kind === p.kind)) { sel.kind = p.kind; sel.items.set(p.key, p); } }
      return selBar();
    }
    if (!sel.on || e.target.closest('#selbar, dialog, .ddmenu, .head, #nav, #tabbar, .tabs, .chips, [data-adder], .more')) return;
    const row = e.target.closest(PICKABLE), p = row && pickOf(row);
    if (!row) return;
    e.preventDefault(); e.stopPropagation();                // while picking, a press on a row picks it and goes nowhere
    if (!p) return;
    if (sel.kind && sel.kind !== p.kind) return toast(sel.kind === 'entities' ? Tx('SayPickEntitiesOnlyOrPressDoneAndStartAgain46b9', "Pick {entities} only, or press {[Done]} and start again") : Tx('SayPickIntentsOnlyOrPressDoneAndStartAgain81ql', "Pick {intents} only, or press {[Done]} and start again"));
    if (sel.items.has(p.key)) sel.items.delete(p.key); else { if (sel.items.size >= ((LEGEND.menus || {}).many || 200)) return toast(Tx('SayThatIsTheMostForOneGo', "That is the most for one go")); sel.items.set(p.key, p); }
    if (!sel.items.size) sel.kind = ''; else sel.kind = p.kind;
    selBar();
  }, true);
  // what a change asks for: the entries of @MassEditorAsks on Mench (apps/7748583.js), each with what stands in its box
  const askOf = k => { const e = menuEntry('MassEditorAsks', k) || { name: k, about: '' }; return [e.name, k === 'cover' ? Tx('SayAnEmojiAnIconSuchAsFarFaUserOrTheHttpsAddres3cml', "An emoji, an icon such as far fa-user, or the https address of an image") : e.about || '']; };
  document.addEventListener('change', e => {
    if (e.target.id !== 'selact' || !e.target.value) return;
    const a = bulkOf().find(x => String(x.id) === e.target.value), count = sel.items.size;
    e.target.value = '';
    if (!a || !count) return;
    const removes = /^remove/.test(a.does), what = a.does === 'unlink' ? (count === 1 ? Hx('Say1Link0ilm', "1 {link}") : Hx('SayLinks0a8w', "{} {links}", n(count))) : sel.kind === 'entities' ? (count === 1 ? Hx('Say1Entity3xke', "1 {entity}") : Hx('SayEntities8fr6', "{} {entities}", n(count))) : count === 1 ? Hx('Say1Intent2zao', "1 {intent}") : Hx('SayIntents0htp', "{} {intents}", n(count));
    dialog(a.name, coverIcon('', removes ? 'times' : 'check'),
      '<p class="say">' + Hx('SayOn412i', "{} on {}.", esc(a.name), '<b>' + what + '</b>') + (removes ? ' ' + Hx('SayEachIsRemovedByTheSameRulesAsOneAtATimeAndNo8uf5', "Each is removed by the same rules as one at a time, and no press brings it back. {Mench} keeps a history of it.") : a.does === 'unlink' ? ' ' + Hx('SayEachLinkIsTakenBackWhatItJoinedStays1bnx', "Each {link} is taken back; what it joined stays.") : ' ' + Hx('SayEachIsChangedByTheSameRulesAsOneAtATime6223', "Each is changed by the same rules as one at a time.")) + '</p>'
      + a.ask.map(k => fl('bk_' + k, askOf(k)[0], '<input class="field" id="bk_' + k + '" name="' + k + '" maxlength="400" autocomplete="off" autocapitalize="off" spellcheck="false">', esc(askOf(k)[1]))).join('')
      + (removes ? fl('bk_confirm', Tx('SayTypeToGoOn7ja6', "Type {} to go on", count), '<input class="field" id="bk_confirm" name="confirm" inputmode="numeric" autocomplete="off">') : '')
      + dlgEnd(a.name, removes || a.does === 'unlink'), { save: 'bulk', action: a.id, links: a.does === 'unlink' ? '1' : '' });
  });
  async function bulkSend(form, d) {
    const items = [...sel.items.values()], links = form.dataset.links === '1';
    const r = await post('/api/manage/bulk', { on: links ? 'links' : sel.kind, ids: items.map(x => links ? x.link : x.ref), action: Number(form.dataset.action), entity: d.get('entity') || '', text: d.get('text') || '', find: d.get('find') || '', with: d.get('with') || '', cover: d.get('cover') || '', confirm: d.get('confirm') || '' });
    if (!r.ok) return r;
    const left = r.skipped.length + (r.more || 0);
    selStop();
    dialog(r.action, coverIcon('', 'check'), '<p class="say">' + Hx('SayChanged7zwl', "{} changed{}.", '<b>' + n(r.done) + '</b>', '' + (r.same ? Hx('SayAlreadySo50r2', ", {} already so", '<b>' + n(r.same) + '</b>') : '') + (left ? Hx('SayLeftAs8dmf', ", {} left as {}", '<b>' + n(left) + '</b>', (left === 1 ? Hx('SayItWas9ex6', "it was") : Hx('SayTheyWere4xoo', "they were"))) : '')) + '</p>'
      + (r.skipped.length ? '<ul class="left">' + r.skipped.map(x => '<li><b>' + esc(x.name) + '</b> ' + esc(x.why) + '</li>').join('') + (r.more ? '<li>' + Hx('SayAndMore9k2r', "and {} more", n(r.more)) + '</li>' : '') + '</ul>' : '') + dlgEnd(''), {});
    render();
    return r;
  }
  // Adding to the entities above or under a profile (whoever may place entities): "@handle" links an entity that exists, a name makes a new one first.
  const adder = u => !u.adds || !given('MayPlaceEntities') ? '' : '<form class="adder" data-adder data-of="' + u.adds.of + '" data-side="' + u.adds.side + '" novalidate>'
    + '<input class="field" name="who" list="addsug" placeholder="' + esc(Tx('SayHandleAName56ey', "{}: @{handle}   {}: a name", W('LinkEntity'), W('NewEntity'))) + '" aria-label="' + esc(Tx('SayOr2fex', "{}, or {}", W('LinkEntity'), W('NewEntity'))) + '" maxlength="233" autocomplete="off" autocapitalize="off" spellcheck="false"><datalist id="addsug"></datalist>'
    + '<select class="field" name="type" aria-label="' + esc(W('interactiontype')) + '">' + u.adds.types.map(t => '<option value="' + t.id + '"' + (t.id === LEGEND.ids.INCLUDE ? ' selected' : '') + '>' + esc((t.mark ? t.mark + '  ' : '') + t.name) + '</option>').join('') + '</select>'
    + '<input class="field" name="value" placeholder="' + esc(W('interactionvalue')) + '" aria-label="' + esc(W('interactionvalue')) + '" maxlength="4000" autocomplete="off">'
    + '<button class="btn" type="submit">' + pic('EntityAdd', 'plus') + esc(W('EntityAdd')) + '</button>'
    + '<button class="btn line" type="button" data-newentity data-of="' + u.adds.of + '" data-side="' + u.adds.side + '">' + pic('NewEntity', 'user') + esc(W('NewEntity')) + '</button><p class="err" role="alert" hidden></p></form>';
  let addTimer = 0;
  document.addEventListener('input', e => {
    const box = e.target.closest('[data-adder] [name=who]');
    if (!box) return;
    clearTimeout(addTimer);
    const people = box.form.hasAttribute('data-people'), typed = (people ? '@' : '') + box.value.trim().replace(people ? /^@/ : '', '');      // (a member, where only members are asked for: @ or not)
    if (!/^@[A-Za-z0-9]{1,40}$/.test(typed)) return;
    addTimer = setTimeout(async () => { const got = await ask('/api/suggest?sign=@' + (people ? '&of=members' : '') + '&q=' + encodeURIComponent(typed.slice(1))), list = $('addsug'); if (got && list && box.isConnected) list.innerHTML = got.map(x => '<option value="@' + esc(x.name) + '">' + esc(x.title || '') + '</option>').join(''); }, 160);
  });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-adder]');
    if (!form) return;
    e.preventDefault();
    const d = new FormData(form), btn = form.querySelector('[type=submit]');
    if (btn.disabled) return;
    const who = String(d.get('who') || '').trim();
    if (!who) return sayIn(form, Tx('SayTypeHandleForAnEntityThatExistsOrANameForANe0ty4', "Type @{handle} for {an entity} that exists, or a name for a new one"));
    btn.disabled = true; sayIn(form, '');
    try {
      const r = await post('/api/manage/link', { of: form.dataset.of, side: form.dataset.side, who: form.hasAttribute('data-people') ? '@' + who.replace(/^@/, '') : who, type: d.get('type'), value: d.get('value') });
      if (!r.ok) { btn.disabled = false; return sayIn(form, r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
      toast(r.created ? W('NewEntity') + ': @' + r.handle : W('LinkEntity') + ': @' + r.handle);
      render();
    } catch (err) { btn.disabled = false; sayIn(form, Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
  });

  // A reply is an intent like any other, whose text names the intent it answers with the mark of Public Reply ("+#").
  const replyBox = p => { if (!ME) return '<p class="replyin" id="reply"><a class="at" href="' + urlOf('login') + '">' + esc(W('login')) + '</a> ' + Hx('SayToReply4fb7', "to reply.") + '</p>';
    const kept = !!(p.readers && p.readers.length), word = esc(replyWord(kept));      // (who reads it comes with the intent: readers.js)
    return '<form class="reply" id="reply" data-reply="' + esc(p.hashtag) + '">' + avatar(ME) + '<textarea class="field" name="text" rows="1" maxlength="' + longest('intent') + '" placeholder="' + word + '" aria-label="' + word + '"></textarea>'
      + '<button class="btn small" type="submit">' + word + '</button><p class="err" role="alert" hidden></p>'
      + (kept ? '<p class="hint replyto">' + icon('lock') + ' ' + Hx('SayYourReplyIsReadByOnlyAsThisIntentIs7ze9', "Your {reply} is read by {} only, as this {intent} is.", esc(whoList(p.readers))) + (!p.reads ? '' : ' ' + (p.reads === 1 ? Hx('SayThatIsOnlyYou59au', "That is only you.") : Hx('SayThatIsPeople9peb', "That is {} people.", n(p.reads)))) + '</p>' : '') + '</form>'; };
  // which AI answers what is written here, as the reply window says it (writing.js, hearsSync): asked once, when the box is pressed
  document.addEventListener('focusin', async e => { const form = e.target.matches && e.target.matches('.reply textarea') && e.target.closest('[data-reply]'); if (!form || form.dataset.heard) return; form.dataset.heard = '1';
    const r = await get('/api/readers/' + encodeURIComponent(form.dataset.reply)).catch(() => null), h = r && r.ai; if (!h || !h.by || h.off || !form.isConnected) return;
    const p = document.createElement('p'); p.className = 'hint replyto'; p.textContent = Tx('SayAnswersYourReply3g71', "{} answers your {reply}.", h.by.name); form.appendChild(p); });
  document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('.reply textarea')) { t.style.height = 'auto'; t.style.height = Math.min(240, t.scrollHeight + 2) + 'px'; } });
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-reply]');
    if (!form) return;
    e.preventDefault();
    const text = form.text.value.trim(), btn = form.querySelector('[type=submit]'), say = t => { const p = form.querySelector('.err'); p.textContent = t; p.hidden = !t; };
    if (!text || btn.disabled) return;
    btn.disabled = true; say('');
    try {
      const mark = ((word('PublicReply') || {}).cover || '').trim();
      const r = await post('/api/intents', { text: text + '\n' + (/^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : '+#') + form.dataset.reply });
      if (!r.ok) { btn.disabled = false; return say(r.error || Tx('SayThatDidNotGoThrough', "That did not go through")); }
      toast(replyWord(r.limited) + ': #' + r.hashtag);
      if ((r.asks || []).length) return go('/' + r.hashtag);      // an AI answers it: its own page opens, with the conversation above it and the answer coming in under it
      history.replaceState(null, '', '/' + form.dataset.reply + '?links=' + encodeURIComponent(H('NextIntents')) + '#links');
      render();
    } catch (err) { btn.disabled = false; say(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
  });

