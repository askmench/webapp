  /* AI Settings: the fields of the AI Harness and the AI Guardrails, answered on the page. Apply Changes is pressable once
     something differs from what is saved, and sends only that, through the member's own editor's address (the entity's handle,
     name, picture and description go as they are, so only the profile changes). Answers that would be given up are named and
     asked about once, as the editor asks. */
  let aisetEntity = null;
  // the limits on one app or one model whose boxes were changed: [{ to, value }]
  const aisetLimits = f => [...f.querySelectorAll('[data-ailimit]')].filter(i => i.value.trim() !== i.dataset.was).map(i => ({ to: i.dataset.ailimit, value: i.value.trim() }));
  // the AI features whose tick or whose doer was changed: [{ feature, to }] with `to` 'off', '' (their default) or the handle of an app or a model
  const aisetFeatures = f => [...f.querySelectorAll('[data-aifeat]')].map(c => { const by = f.querySelector('[data-aifby="' + CSS.escape(c.dataset.aifeat) + '"]');
      return { feature: c.dataset.aifeat, was: c.dataset.was === '1' ? (by ? by.dataset.was : '') : 'off', to: c.checked ? (by ? by.value : '') : 'off' }; }).filter(x => x.was !== x.to).map(({ feature, to }) => ({ feature, to }))
      .concat([...f.querySelectorAll('[data-aidflt]')].filter(x => x.value !== x.dataset.was).map(x => ({ feature: x.dataset.aidflt, to: x.value })));      // and their Default AI, set the same way
  const aisetDirty = f => { const b = f.querySelector('.aisave [type=submit]'), c = dpRead(f) || (aisetLimits(f).length || aisetFeatures(f).length ? {} : null); if (b) b.disabled = !c; const s = f.querySelector('.aisaid'); if (s && c) s.textContent = ''; return c; };
  function aisetReady() {
    const f = document.querySelector('form[data-aiset]'); if (!f) return;
    f.querySelectorAll('.dpo input[type=radio]').forEach(x => { if (x.checked) x.dataset.held = '1'; });      // a chosen answer pressed again is let go, as in the editor
    f.querySelectorAll('.dpta').forEach(dpGrow);
  }
  ['input', 'change'].forEach(t => document.addEventListener(t, e => { const f = e.target.closest && e.target.closest('form[data-aiset]'); if (!f) return;
    if (e.target.matches('[data-aifeat]')) { const by = f.querySelector('[data-aifby="' + CSS.escape(e.target.dataset.aifeat) + '"]'); if (by) by.disabled = !e.target.checked; }      // a feature turned off is done by nobody
    aisetDirty(f); }));
  document.addEventListener('click', e => { const f = e.target.closest && e.target.closest('form[data-aiset]'); if (f && e.target.closest('.dpo')) setTimeout(() => aisetDirty(f), 0); });      // a choice let go fires no change
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches || !f.matches('form[data-aiset]')) return;
    e.preventDefault();
    const btn = f.querySelector('.aisave [type=submit]'), said = f.querySelector('.aisaid'), changed = dpRead(f), limits = aisetLimits(f), feats = aisetFeatures(f), u = aisetEntity;
    if ((!changed && !limits.length && !feats.length) || !u || String(u.id) !== f.dataset.aiset) return;
    btn.disabled = true;
    const body = { handle: u.handle, name: u.name, cover: u.cover, bio: u.bio, profile: changed };
    try {
      let interactions = 0;
      if (changed) {
        let r = await post('/api/manage/entity/' + encodeURIComponent(u.id), body);
        if (!r.ok && r.ask) {                                 // answers were given up: named, and asked once more before they are taken off Mench
          if (!(await sure(r.ask.join(' · '), W('Unlink')))) { btn.disabled = false; return; }
          r = await post('/api/manage/entity/' + encodeURIComponent(u.id), { ...body, profile: { ...changed, sure: true } });
        }
        if (!r.ok) { btn.disabled = false; if (said) said.textContent = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
        interactions += r.interactions || 0;
      }
      for (const l of limits) {                               // each limit on one app or one model, as its box says (empty: none)
        const r = await post('/api/ai/limit', l);
        if (!r.ok) { btn.disabled = false; if (said) said.textContent = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
        interactions += r.interactions || 0; const box = f.querySelector('[data-ailimit="' + CSS.escape(l.to) + '"]'); if (box) box.dataset.was = l.value;
      }
      for (const x of feats) {                                // each AI feature turned on or off, or given to another model (apps/3895805.js)
        const r = await post('/api/ai/feature', x); if (ME && r.autos) ME.autos = r.autos;      // (which of them the New window asks: apps/44403.page.window.js)
        if (!r.ok) { btn.disabled = false; if (said) said.textContent = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
        interactions += r.interactions || 0;
      }
      toast(interactions ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed"));
      const y = window.scrollY; await render(); window.scrollTo(0, y);      // read again, so every figure above stands as now saved
    } catch (err) { btn.disabled = false; if (said) said.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); }
  });
  // AI Usage: what the member's own keys spent on AI answers, read back from Mench (@InputTokens, @OutputTokens,
  // @AICost): the totals, then each app opening onto its versions, then each month.
  views.usage = async () => {
    document.title = W('AIUsage') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    // Over what time: the choices are Mench's (@TimeRange), in its order, and the one it marks is where the page
    // opens. The address says which is on (?range=, or two dates for a custom one), so a range can be kept, sent and come
    // back to. A day is the member's own day: the server is told their time zone.
    const here = urlOf('usage'), at = new URLSearchParams(location.search), DAY = /^\d{4}-\d{2}-\d{2}$/, tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } })();
    const dates = DAY.test(at.get('from') || '') && DAY.test(at.get('to') || ''), named = /^[A-Za-z0-9]{1,55}$/.test(at.get('range') || '') ? at.get('range') : '';
    const [r, ed] = await Promise.all([get('/api/ai/usage?' + new URLSearchParams({ ...(dates ? { from: at.get('from'), to: at.get('to') } : named ? { range: named } : {}), tz })),
      get('/api/manage/entity/' + encodeURIComponent(ME.handle)).catch(() => null)]);      // AI Settings: the member's own profiles, as their editor reads them
    const options = (r && r.ranges) || [], on = r && r.range ? r.range : null, said = d => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    const first = options.find(o => o.first), open = dates || (!!r && !r.ok && !!at.get('from'));
    const picker = !options.length ? '' : '<div class="urange"><div class="chips" role="group" aria-label="' + Hx('SayOverWhatTime', "Over what time") + '">' + options.map(o => o.kind === 'custom'
          ? '<button type="button" class="uchip" data-ucustom aria-expanded="' + open + '"' + (dates ? ' aria-current="true"' : '') + (o.about ? ' title="' + esc(o.about) + '"' : '') + '>' + esc(o.name) + '</button>'
          : '<a data-keep href="' + here + (first && first.handle === o.handle ? '' : '?range=' + encodeURIComponent(o.handle)) + '"' + (on && !dates && on.handle === o.handle ? ' aria-current="true"' : '') + (o.about ? ' title="' + esc(o.about) + '"' : '') + '>' + esc(o.name) + '</a>').join('') + '</div>'
      + '<form class="udates" data-udates' + (open ? '' : ' hidden') + '><label><span>' + Hx('SayFrom', "From") + '</span><input class="field" type="date" name="from" value="' + esc(dates ? at.get('from') : (on && on.since) || '') + '" required></label>'
        + '<label><span>' + Hx('SayTo', "To") + '</span><input class="field" type="date" name="to" value="' + esc(dates ? at.get('to') : (on && on.until) || '') + '" required></label><button class="btn small">' + Hx('SayShow', "Show") + '</button></form>'
      + (on && on.since ? '<p class="uspan dim">' + icon('calendar') + ' <span>' + esc(on.since === on.until ? said(on.since) : said(on.since) + ' – ' + said(on.until)) + '</span></p>' : '') + '</div>';
    if (!r || !r.ok) return appHead('AIUsage') + picker + empty(Tx('SayYourUsageCouldNotBeRead', "Your usage could not be read"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    // AI Settings: "Merge the AI Settings app idea I told you before with the AI usage app idea that we currently have, and call
    // it AI Settings ... so that we get all the settings, the budget, and the budget restrictions all in one place, so it can be
    // easily controlled." So every field of the member's AI Harness and AI Guardrails is answered here, on the page, as the
    // editor answers it (dpField): in Mench's order, under Mench's names, and Apply Changes writes only what changed
    // (dpRead), as the editor does. Above the fields, where each budget stands. The profiles are read as the member's own editor
    // reads them; where they cannot be, the summary below is shown with its Edit buttons, as before.
    // The harness: where the member's budgets stand over the last 24 hours and the last 30 days, and what they chose for @Auto,
    // for a fallback and for a budget that is spent. Every name here is Mench's: the profile @AIHarness, its fields and the
    // options the member is placed under. It is changed in the editor, which opens on it.
    const B = r.budget && r.budget.ok && r.budget.profile ? r.budget : null, near = decides('PercentOfABudgetThatIsNear') / 100, edits = entryOf('entity', 'editEntity');
    const cap = (k, h) => { const c = B.caps[k], s = B.spent[k], at = c ? Math.round(s / c * 100) : 0;
      return '<div class="ubud"><span class="ubn" data-glance="@' + esc((word(h) || {}).handle || h) + '">' + pic(h, 'gauge-high') + '<b>' + esc(W(h)) + '</b></span><span class="ubv">' + cash(s) + (c ? ' / ' + cash(c) : '') + '</span>'
        + (c ? '<span class="ubar' + (s >= c ? ' over' : s >= c * near ? ' near' : '') + '" role="img" aria-label="' + at + '%"><i style="width:' + Math.min(100, at) + '%"></i></span>' : '<small class="dim">' + Hx('SayNoLimit', "No limit") + '</small>') + '</div>'; };
    /* The limits on one app and one model: every app the member connected and every model that answered them in the last
       30 days, what each cost in those 30 days, and a box for the most it may. Named as Mench names the two types of
       link that keep them (@AIAppBudget, @AIModelBudget). Apply Changes saves a box changed with the rest. Empty: no
       limit. */
    const L = B && B.limits ? B.limits : null;
    const limRow = (x, pict) => { const c = x.cap, at = c ? Math.round(x.spent / c * 100) : 0;
      return '<div class="ulim"><span class="ubn" data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover, pict) + '<b>' + esc(x.name) + '</b></span><span class="ubv">' + cash(x.spent) + (c ? ' / ' + cash(c) : '') + '</span>'
        + (c ? '<span class="ubar' + (x.spent >= c ? ' over' : x.spent >= c * near ? ' near' : '') + '" role="img" aria-label="' + at + '%"><i style="width:' + Math.min(100, at) + '%"></i></span>' : '<span></span>')
        + '<input class="field" type="number" min="0" step="any" inputmode="decimal" data-ailimit="' + esc(x.handle) + '" data-was="' + esc(c ? String(c) : '') + '" value="' + esc(c ? String(c) : '') + '" placeholder="' + Hx('SayNoLimit', "No limit") + '" aria-label="' + esc(x.name) + '"></div>'; };
    // the first few (those with a limit first, then by what they cost), and the rest behind one line that opens them
    const limPart = (type, list, pict) => { if (!type || !list.length) return ''; const first = list.filter((x, i) => x.cap || i < Number(decides('RowsShownOfWhatAIMayCost'))), rest = list.filter(x => !first.includes(x));
      return '<div class="ulims"><h3 class="ulh"><span data-glance="@' + esc(type.handle) + '">' + coverIcon(type.cover, pict) + ' ' + esc(type.name) + '</span><small class="dim">' + Hx('SayTheLast30Days0qm1', "the last 30 days") + '</small></h3>' + first.map(x => limRow(x, pict)).join('')
        + (rest.length ? '<details class="ulmore"><summary>' + Hx('SayMore4ihj', "{} more", n(rest.length)) + '</summary>' + rest.map(x => limRow(x, pict)).join('') + '</details>' : '') + '</div>'; };
    const limitParts = !L ? '' : limPart(L.app, L.apps || [], 'robot') + limPart(L.model, L.models || [], 'microchip');
    const G = B && B.rules ? B.rules : null, budgetBars = !B ? '' : '<div class="aibars">' + cap('day', 'AIBudgetDaily') + (B.caps.week !== undefined ? cap('week', 'AIBudgetWeekly') : '') + cap('month', 'AIBudgetMonthly') + '</div>' + limitParts;
    const val = (field, value) => '<span class="ubo"><span data-glance="@' + esc((word(field) || {}).handle || field) + '">' + esc(W(field)) + '</span> <b>' + value + '</b></span>';
    const opt = (field, option) => '<span class="ubo"><span data-glance="@' + esc((word(field) || {}).handle || field) + '">' + esc(W(field)) + '</span> <b data-glance="@' + esc((word(option) || {}).handle || option) + '">' + pic(option, 'check') + esc(W(option)) + '</b></span>';
    const summary = !B ? '' : '<section class="uhar"><h2 class="sec"><span data-glance="@' + esc(B.profile.handle) + '">' + coverIcon(B.profile.cover, 'gauge-high') + ' ' + esc(B.profile.name) + '</span>'
        + '<button type="button" class="btn small line" data-uharness="' + esc(B.profile.handle) + '">' + coverIcon(edits.cover, 'pen') + '<span>' + (edits.name ? esc(edits.name) : Hx('SayEdit', "Edit")) + '</span></button></h2>'
      + cap('day', 'AIBudgetDaily') + cap('month', 'AIBudgetMonthly')
      + '<p class="uopts">' + opt('AIRouting', B.policy === 'lowest' ? 'RouteLowestCost' : B.policy === 'best' ? 'RouteBestQuality' : B.policy === 'picks' ? 'RouteMyPicks' : 'RouteBalanced') + opt('AIFallback', B.fallback ? 'FallbackOn' : 'FallbackOff') + opt('AIBudgetSpent', B.over === 'cheapest' ? 'BudgetCheapest' : 'BudgetStop')
        + (B.answer ? val('AIBudgetAnswer', cash(B.answer)) : '') + (B.loopEvery ? val('AILoopEvery', n(B.loopEvery)) : '') + '</p>'
      // the member's guardrails (apps/5706500.js): which masks are on and how many words each list holds, by Mench's names. The words themselves are in the editor, and nowhere else.
      + (G && G.profile ? '<h2 class="sec ugh"><span data-glance="@' + esc(G.profile.handle) + '">' + coverIcon(G.profile.cover, 'shield') + ' ' + esc(G.profile.name) + '</span>'
          + '<button type="button" class="btn small line" data-uharness="' + esc(G.profile.handle) + '">' + coverIcon(edits.cover, 'pen') + '<span>' + (edits.name ? esc(edits.name) : Hx('SayEdit', "Edit")) + '</span></button></h2>'
        + '<p class="uopts">' + (G.mask ? '<span class="ubo"><span data-glance="@' + esc(G.mask.handle) + '">' + esc(G.mask.name) + '</span> ' + (G.masks.length ? G.masks.map(m => '<b data-glance="@' + esc(m.handle) + '">' + icon('check') + esc(m.name) + '</b>').join(' ') : '<small class="dim">' + Hx('SayNothing', "Nothing") + '</small>') + '</span>' : '')
          + G.lists.map(l => '<span class="ubo"><span data-glance="@' + esc(l.handle) + '">' + esc(l.name) + '</span> ' + (l.count ? '<b>' + n(l.count) + '</b>' : '<small class="dim">' + Hx('SayNone', "None") + '</small>') + '</span>').join('') + '</p>' : '')
      + (B.auto ? '<p class="hint">' + Hx('SayReferenceInAnIntentAndTheRulesAboveChooseWhi40o6', "Reference {}@{}{} in {an intent} and the rules above choose which of your connected {models} answers. Choosing spends no tokens, and the answer says which {model} was chosen and why.", '<a class="at" href="/@' + esc(B.auto.handle) + '" data-glance="@' + esc(B.auto.handle) + '">', esc(B.auto.handle), '</a>') + '</p>' : '') + '</section>';

    const profOf = h => ed && ed.ok !== false && ed.profile && h ? (ed.profile.profiles || []).find(x => String(x.handle).toLowerCase() === String(h).toLowerCase()) || null : null;
    const PH = B && ed && ed.entity ? profOf(B.profile.handle) : null, PG = PH && G && G.profile ? profOf(G.profile.handle) : null;
    const part = (p, pict, top) => '<section class="uhar aiset"><h2 class="sec"><span data-glance="@' + esc(p.handle) + '">' + coverIcon(p.cover, pict) + ' ' + esc(p.name) + '</span></h2>'
      + (p.about ? '<p class="aisay dim">' + esc(p.about) + '</p>' : '') + (top || '') + '<div class="dps">' + p.fields.map(f => dpField(f)).join('') + '</div></section>';
    const told = ME ? '<p class="utold"><a class="u" href="' + ctxAt('@' + ME.handle) + '">' + pic('Context', 'list-ul') + ' ' + Hx('SayWhatGoesWithEveryQuestionOfYours', "What goes with every question of yours") + '</a></p>' : '';
    const autoHint = B && B.auto ? '<p class="hint">' + Hx('SayReferenceInAnIntentAndTheRulesAboveChooseWhi40o6', "Reference {}@{}{} in {an intent} and the rules above choose which of your connected {models} answers. Choosing spends no tokens, and the answer says which {model} was chosen and why.", '<a class="at" href="/@' + esc(B.auto.handle) + '" data-glance="@' + esc(B.auto.handle) + '">', esc(B.auto.handle), '</a>') + '</p>' : '';
    /* AI Features (apps/3895805.js). The list, each feature and what it says are Mench's (@AIFeatures and the entities under
       it). A tick is the feature on, and none is until its member ticks it; beside it, who does it: @Auto, which chooses the
       lowest cost of their models that is good enough (the percent of the best beside its name), their Default AI, an AI app they connected, or one of its models. Under
       it, what it did for them in the last 30 days and what that cost, and before it is on what one use is taken to cost.
       Apply Changes saves what was changed with the rest. With no AI app connected nothing can be ticked. */
    const F = B && B.features && B.features.list && (B.features.features || []).length ? B.features : null;
    const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
    const featBy = x => '<select class="field aifby" data-aifby="' + esc(x.handle) + '" data-was="' + esc(x.to) + '" aria-label="' + Hx('SayWhoDoesIt3wd8', "Who does it: {}", esc(x.name)) + '"' + (x.on ? '' : ' disabled') + '>'
        + '<option value=""' + (x.to ? '' : ' selected') + '>' + esc(menuSay('AIDoneBy', 'auto', x.auto ? x.auto.name : '…')) + '</option>'
        + (F.default && F.default.now ? '<option value="' + esc(F.default.handle) + '"' + (same(x.to, F.default.handle) ? ' selected' : '') + '>' + esc(menuSay('AIDoneBy', 'default', F.default.now.name)) + '</option>' : '')
        + F.choices.map(c => '<optgroup label="' + esc(c.app.name) + '"><option value="' + esc(c.app.handle) + '"' + (same(x.to, c.app.handle) ? ' selected' : '') + '>' + esc(menuSay('AIDoneBy', 'any', c.app.name)) + '</option>'
          + c.versions.map(v => '<option value="' + esc(v.handle) + '"' + (same(x.to, v.handle) ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</optgroup>').join('') + '</select>';
    const featRow = x => '<div class="aif"><label class="aifon"><input type="checkbox" data-aifeat="' + esc(x.handle) + '" data-was="' + (x.on ? '1' : '') + '"' + (x.on ? ' checked' : '') + (F.connected || x.included ? '' : ' disabled') + '>'
        + '<span data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover, 'wand-magic-sparkles') + '<b>' + esc(x.name) + '</b></span>' + (x.good ? ' <small class="dim">' + n(x.good) + '%</small>' : '') + '</label>'
        + (F.connected ? featBy(x) : x.included ? '<small class="dim">' + Hx('SayInWhatGenieCosts65gw', "in what {Genie} costs") + '</small>' : '') + (x.about ? '<p class="aifsay dim">' + esc(x.about) + '</p>' : '')
        + (x.did ? '<p class="aifsay"><a href="/@' + esc(x.handle) + '">' + (x.did.times === 1 ? Hx('SayOnceInTheLast30Days0sov', "Once in the last 30 days") : Hx('SayTimesInTheLast30Days7d0j', "{} times in the last 30 days", n(x.did.times)))
            + (!x.did.cost ? '' : ', ' + (x.did.cost < 0.01 ? Hx('SayForLessThanACent9qrn', "for less than a cent") : Hx('SayFor6xk3', "for {}", cash(x.did.cost)))) + '</a></p>'
          : x.most ? '<p class="aifsay dim">' + Hx('SayAtTheMostEachTimeOnYourKey33ob', "{} at the most each time, on your key", cash(x.most)) + '</p>' : x.auto && x.auto.cost ? '<p class="aifsay dim">' + Hx('SayAboutEachTimeWith6d5j', "About {} each time with {}", cash(x.auto.cost), esc(x.auto.name)) + '</p>' : '') + '</div>';
    // Default AI (apps/3895805.js): who answers an intent that references it and does the features given to nobody else. The AI app
    // connected first until another is chosen here, or in Connectors: the same setting
    const D = F && F.default && F.connected ? F.default : null;
    const dfltRow = !D ? '' : '<div class="aif aidf" id="defaultai"><span class="aifon"><span data-glance="@' + esc(D.handle) + '">' + coverIcon(D.cover, 'star') + '<b>' + esc(D.name) + '</b></span></span>'
        + '<select class="field aifby" data-aidflt="' + esc(D.handle) + '" data-was="' + esc(D.to) + '" aria-label="' + esc(D.name) + '">'
        + '<option value=""' + (D.to ? '' : ' selected') + '>' + esc(D.now && D.now.first ? menuSay('AIDoneBy', 'firstof', D.now.name) : menuSay('AIDoneBy', 'first')) + '</option>'
        + F.choices.map(c => '<optgroup label="' + esc(c.app.name) + '"><option value="' + esc(c.app.handle) + '"' + (same(D.to, c.app.handle) ? ' selected' : '') + '>' + esc(menuSay('AIDoneBy', 'any', c.app.name)) + '</option>'
          + c.versions.map(v => '<option value="' + esc(v.handle) + '"' + (same(D.to, v.handle) ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</optgroup>').join('') + '</select>'
        + (D.about ? '<p class="aifsay dim">' + esc(D.about) + '</p>' : '') + '</div>';
    const featPart = !F ? '' : '<section class="uhar aiset aifeat" id="aifeatures"><h2 class="sec"><span data-glance="@' + esc(F.list.handle) + '">' + coverIcon(F.list.cover, 'wand-magic-sparkles') + ' ' + esc(F.list.name) + '</span></h2>'
        + (F.list.about ? '<p class="aisay dim">' + esc(F.list.about) + '</p>' : '')
        + (F.connected || F.features.some(x => x.included) ? '' : '<p class="hint">' + Hx('SayNoneOfTheseIsOnYetConnectAnAIModelWithYourOw3wau', "None of these is on yet: connect {an AI model} with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
        + '<div class="aifs">' + dfltRow + F.features.map(featRow).join('') + '</div></section>';
    if (PH) { aisetEntity = ed.entity; ready = aisetReady; }
    else if (featPart && ME) { aisetEntity = { id: ME.id, handle: ME.handle }; ready = aisetReady; }      // where the profiles cannot be read, the AI features are still the member's to set
    const saveBar = '<div class="aisave"><span class="aisaid dim" role="status" aria-live="polite"></span><button class="btn" type="submit" disabled>' + pic('ApplyChanges', 'check') + '<span>' + esc(W('ApplyChanges')) + '</span></button></div>';
    const harness = !PH ? summary + (featPart && ME ? '<form class="aisets" data-aiset="' + esc(ME.id) + '" novalidate>' + featPart + saveBar + '</form>' : '') : '<form class="aisets" data-aiset="' + esc(ed.entity.id) + '" novalidate>'
        + part(PH, 'gauge-high', budgetBars) + featPart + (PG ? part(PG, 'shield') : '')
        + saveBar + '</form>'
      + (told || autoHint ? '<section class="uhar">' + told + autoHint + '</section>' : '');
    // a cost is kept in the currency it was priced in: one line for each currency, never added together
    const t = r.total, money = x => (r.currencies.length ? r.currencies : [{ cost: '', currency: { name: '', cover: '' } }]).filter(c => !c.cost || x.cost[c.cost] !== undefined || r.currencies.length === 1)
      .map(c => '<span class="um" title="' + esc(c.currency.name) + '">' + (c.currency.cover && r.currencies.length > 1 ? esc(c.currency.cover) + ' ' : '') + cash(x.cost[c.cost] || 0) + '</span>').join('')
      + (x.answers > x.priced ? '<small title="' + Hx('SayAnswersByVersionsMenchHasNoPriceFor28oa', "Answers by {versions} {Mench} has no price for") + '">' + Hx('SayUnpriced6ib2', "+{} unpriced", (n(x.answers - x.priced))) + '</small>' : '');
    const media = t.images > 0 || t.seconds > 0;      // the columns for pictures and video show once an answer has made one
    const cells = x => menuCells('AIUsageColumns', { answers: '<td>' + n(x.answers) + '</td>', input: '<td>' + n(x.input) + (x.cached ? '<small title="' + esc(W('CachedInputTokens')) + '">' + Hx('SayCached1njm', "{} cached", num(x.cached)) + '</small>' : '') + '</td>', output: '<td>' + n(x.output) + '</td>', images: media ? '<td>' + n(x.images || 0) + '</td>' : '', seconds: media ? '<td>' + secs(x.seconds || 0) + '</td>' : '', cost: '<td>' + money(x) + '</td>' });
    // the columns are Mench's (@AIUsageColumns, apps/7748583.js); the cost says its currency where there is only one
    const head = first => '<thead><tr><th scope="col">' + first + '</th>' + menuChoices('AIUsageColumns').filter(e => media || (e.key !== 'images' && e.key !== 'seconds')).map(e => '<th scope="col">' + esc(e.key === 'cost' && r.currencies.length === 1 ? r.currencies[0].name : e.name) + '</th>').join('') + '</tr></thead>';
    const tile = (label, value) => '<div class="ut"><b>' + value + '</b><span>' + esc(label) + '</span></div>';
    /* Traces: how each model did over the stretch of time, each answer in it with what it says of itself, and the apps
       that were asked and did not answer. Every figure is read back from Mench: a count or a reason on an answer's
       own lines, an intent on the list @FailedAnswer, an answer on the list @BestAnswer. The star picks an answer as the best
       its question was given: one for each question. */
    const TR = r.traces || { answers: [], failed: [] }, ST = r.standing || { picked: [], failed: [] }, SP = r.split || { billed: [], askers: [] };
    // The split (shared keys): what this member's keys paid, by who each answer says it is billed to (a space, a listing,
    // an owner), and, where somebody else asked with a key this member shares, by who asked. Read back from the answers' own lines.
    const splitRows = list => list.map(x => '<tr><th scope="row"><a href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + coverIcon(x.cover, 'user') + ' ' + esc(x.name) + '</a></th><td>' + n(x.answers) + '</td><td>'
      + ((r.currencies || []).filter(c => x.cost[c.cost] !== undefined).map(c => '<span class="um">' + cash(x.cost[c.cost] || 0) + '</span>').join('') || '<span class="dim">' + Hx('SayNoPrice5imx', "no price") + '</span>') + '</td></tr>').join('');
    const splitTable = (title, first, list) => !list.length ? '' : '<h2 class="sec"><span>' + title + '</span></h2><div class="utw"><table class="utab usplit"><thead><tr><th scope="col">' + esc(menuSay('AIUsageSplitColumns', first)) + '</th><th scope="col">' + esc(menuSay('AIUsageSplitColumns', 'answers')) + '</th><th scope="col">' + esc(menuSay('AIUsageSplitColumns', 'cost')) + '</th></tr></thead><tbody>' + splitRows(list) + '</tbody></table></div>';
    const splits = splitTable(esc(W('AIBilledTo')), 'who', SP.billed) + splitTable(Hx('SayAskedWithAKeyYouShare', "Asked with a key you share"), 'asked', SP.askers);
    const when = at => { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
    const sec1 = x => (Math.round(Number(x || 0) * 10) / 10) + ' s';
    const allVersions = r.apps.flatMap(a => a.versions.map(v => ({ ...v, app: a.name })));
    const picks = v => (ST.picked.find(x => x.version === v.handle) || {}).n || 0, fails = v => ST.failed.filter(x => x.version && x.version === v.handle).reduce((t, x) => t + x.n, 0);
    const strangers = ST.failed.filter(x => !x.version || !allVersions.some(v => v.handle === x.version));      // a model that never answered has no row of its own above
    const did = !allVersions.length && !strangers.length ? '' : '<h2 class="sec"><span>' + Hx('SayHowEachModelDid', "How each {model} did") + '</span></h2><div class="utw"><table class="utab udid"><thead><tr>' + menuHeads('AIUsageModelColumns') + '</tr></thead><tbody>'
      + allVersions.map(v => '<tr>' + menuCells('AIUsageModelColumns', { model: '<th scope="row">' + (v.handle ? '<a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover, 'robot') + ' ' + esc(v.name) + '</a>' : esc(v.name || '?')) + (v.app && !String(v.name || '').toLowerCase().startsWith(String(v.app).toLowerCase()) ? '<small>' + esc(v.app) + '</small>' : '') + '</th>', answers: '<td>' + n(v.answers) + '</td>', best: '<td>' + (picks(v) ? n(picks(v)) : '<span class="dim">0</span>') + '</td>', seconds: '<td>' + (v.timed ? sec1(v.took / v.timed) : '<span class="dim">' + Hx('SayNotTimed14h0', "not timed") + '</span>') + '</td>', failed: '<td>' + (fails(v) ? '<span class="ufail">' + n(fails(v)) + '</span>' : '<span class="dim">0</span>') + '</td>',
        cost: '<td>' + (v.priced ? (r.currencies.length ? r.currencies : []).filter(c => v.cost[c.cost] !== undefined).map(c => '<span class="um">' + cash((v.cost[c.cost] || 0) / v.priced) + '</span>').join('') : '<span class="dim">' + Hx('SayNoPrice5imx', "no price") + '</span>') + '</td>' }) + '</tr>').join('')
      + strangers.map(x => '<tr>' + menuCells('AIUsageModelColumns', { model: '<th scope="row">' + (x.version ? '<a href="/@' + esc(x.version) + '" data-glance="@' + esc(x.version) + '">' + esc(x.name) + '</a>' : esc(x.name) + (x.appName ? ' <small>' + esc(x.appName) + '</small>' : '')) + '</th>', answers: '<td>0</td>', best: '<td><span class="dim">0</span></td>', seconds: '<td></td>', failed: '<td><span class="ufail">' + n(x.n) + '</span></td>', cost: '<td></td>' }) + '</tr>').join('')
      + '</tbody></table></div>';
    const why = a => [a.auto ? [W('Auto'), a.auto] : null, a.fell ? [W('AIFallback'), a.fell] : null, a.batch ? [(word('Batch') || {}).name || 'Batch', a.batch] : null, a.team ? [W('AITeam'), a.team] : null, a.flow ? [W('WorkflowRun'), a.flow] : null, a.over ? [W('AIBudgetSpent'), a.over] : null,
      a.told ? [W('Context'), a.told] : null].filter(Boolean);
    const each = !TR.answers.length ? '' : '<h2 class="sec"><span>' + Hx('SayEachAnswer', "Each answer") + '</span><small class="dim">' + Hx('SayTheLatest5304', "the latest {}", n(TR.answers.length)) + '</small></h2><ul class="utr">'
      + TR.answers.map(a => '<li><div class="utr1"><button type="button" class="ustar' + (a.best ? ' on' : '') + '" data-aibest="' + esc(a.intent) + '" aria-pressed="' + !!a.best + '" title="' + esc(W('BestAnswer')) + '" aria-label="' + esc(W('BestAnswer')) + '">' + pic('BestAnswer', 'check') + '</button>'
          + '<a class="utq" href="/' + esc(a.intent) + '">' + (a.question ? '#' + esc(a.question) : '#' + esc(a.intent)) + '</a><span class="utm">' + (a.version.handle ? '<a href="/@' + esc(a.version.handle) + '" data-glance="@' + esc(a.version.handle) + '">' + esc(a.version.name) + '</a>' : '') + '</span><time class="dim">' + esc(when(a.at)) + '</time></div>'
        + '<div class="utr2">' + [a.seconds ? sec1(a.seconds) : '', (a.input || a.output) ? Hx('SayInOut2jj3', "{} in, {} out", num(a.input || 0), num(a.output || 0)) : '', a.cached ? Hx('SayCached1njm', "{} cached", num(a.cached)) : '', a.runs ? (a.runs === 1 ? Hx('Say1CodeRun0uoi', "1 code run") : Hx('SayCodeRuns2a3r', "{} code runs", n(a.runs))) : '', a.rounds ? Hx('SayRounds6clm', "{} rounds", n(a.rounds)) : '', a.searches ? Hx('SaySearches51hh', "{} searches", n(a.searches)) : '',
            ...r.currencies.filter(c => a.cost[c.cost] !== undefined).map(c => cash(a.cost[c.cost]))].filter(Boolean).map(x => '<span>' + x + '</span>').join('')
            + (a.asker ? '<span>' + Hx('SayAskedBy2dox', "asked by {}", '<a href="/@' + esc(a.asker.handle) + '" data-glance="@' + esc(a.asker.handle) + '">' + esc(a.asker.name) + '</a>') + '</span>' : '')
            + (a.billed || []).map(b => '<span>' + Hx('SayFor6xk3', "for {}", '<a href="/@' + esc(b.handle) + '" data-glance="@' + esc(b.handle) + '">' + esc(b.name) + '</a>') + '</span>').join('') + '</div>'
        + (why(a).length ? '<details class="utd"><summary>' + why(a).map(([k]) => '<span>' + esc(k) + '</span>').join('') + '</summary>' + why(a).map(([k, v]) => '<p class="utw1"><b>' + esc(k) + '</b> ' + esc(v) + '</p>').join('') + '</details>' : '') + '</li>').join('') + '</ul>';
    const TROUBLE = Object.fromEntries(['credit', 'busy', 'key', 'empty', 'gone', 'batch', 'error', 'restart', 'again'].map(k => [k, esc(menuSay('AIAnswerTroubles', k))]));
    TROUBLE.againloop = TROUBLE.again;      // the same, for an answer a loop asked for (apps/3467924.js, CUT)
    const RULE = { aineversend: 'AINeverSend', aibudgetanswer: 'AIBudgetAnswer', aibudgetspent: 'AIBudgetSpent', aiappbudget: 'AIAppBudget', aimodelbudget: 'AIModelBudget' };      // stopped by a rule of the member's own: named as Mench names the rule
    const lost = !TR.failed.length ? '' : '<h2 class="sec"><span>' + esc(W('FailedAnswer')) + '</span><small class="dim">' + n(TR.failed.length) + '</small></h2><ul class="utr">'
      + TR.failed.map(x => '<li><div class="utr1"><a class="utq" href="/' + esc(x.question) + '">#' + esc(x.question) + '</a><span class="utm">' + esc(x.model) + (x.app ? (x.model ? ' · ' : '') + '<a href="/@' + esc(x.app) + '" data-glance="@' + esc(x.app) + '">' + esc(x.appName) + '</a>' : '') + '</span><time class="dim">' + esc(when(x.at)) + '</time></div><div class="utr2"><span class="ufail">' + (RULE[x.why] ? esc(W(RULE[x.why])) : TROUBLE[x.why] || TROUBLE.error) + '</span>' + (x.took ? '<span>' + Hx('SayInOut2jj3', "{} in, {} out", num(x.took.input), num(x.took.output)) + '</span>' + (x.took.cost ? '<span>' + cash(x.took.cost) + '</span>' : '') : '') + '</div></li>').join('') + '</ul>';
    // a stretch of up to so many days is laid out by its days, a longer one (and everything) by its months
    const days = Number(decides('DaysShownOneByOne')), whole = !on || on.kind === 'all', span = on && on.since && on.until ? Math.round((new Date(on.until + 'T12:00:00') - new Date(on.since + 'T12:00:00')) / 86400000) + 1 : 0, byDay = !whole && span > 1 && span <= days;
    return appHead('AIUsage') + '<p class="note dim">' + esc(ofItself('AIUsage')) + '</p>' + harness + picker
      + (!t.answers ? (whole ? empty(Tx('SayNoAIAnswersYet7y9j', "No AI answers yet"), Tx('SayConnectAnAIModelWithYourOwnKeyReferenceItInA51tc', "Connect {an AI model} with your own key, reference it in {an intent}, and what its answer took is counted here."))
          : empty(Tx('SayNoAIAnswersInThisTime9cc7', "No AI answers in this time"), Tx('SayNothingYourKeysPaidForWasWrittenInThisStretc4ct3', "Nothing your keys paid for was written in this stretch of time. Choose a longer one above.")))
      : '<div class="utiles">' + tile(Tx('SayAnswers', "Answers"), n(t.answers)) + tile(W('InputTokens'), num(t.input)) + (t.cached ? tile(W('CachedInputTokens'), num(t.cached)) : '') + tile(W('OutputTokens'), num(t.output))
          + (t.images ? tile(W('ImagesMade'), n(t.images)) : '') + (t.seconds ? tile(W('VideoSeconds'), secs(t.seconds)) : '')
          + (r.currencies.length ? r.currencies.map(c => tile(c.name, cash(t.cost[c.cost] || 0))).join('') : tile(Tx('SayCost', "Cost"), cash(0)))
          + (r.lost && r.lost.cost ? tile(Tx('SayOfItForAnswersThatNeverCame4wca', "Of it, for {} answers that never came", n(r.lost.n)), cash(r.lost.cost)) : '') + '</div>'
        + '<h2 class="sec"><span>' + Hx('SayByAppAndVersion', "By {app} and {version}") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayApp', "{App}")) + '<tbody>'
        + r.apps.map(a => '<tr class="uapp"><th scope="row">' + (a.handle ? '<a href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + coverIcon(a.cover, 'robot') + ' ' + esc(a.name) + '</a>' : esc(a.name)) + '</th>' + cells(a) + '</tr>'
          + a.versions.map(v => '<tr class="uver"><th scope="row">' + (v.handle ? '<a href="/@' + esc(v.handle) + '" data-glance="@' + esc(v.handle) + '">' + coverIcon(v.cover) + ' ' + esc(v.name) + '</a>' : esc(v.name || '?')) + '</th>' + cells(v) + '</tr>').join('')).join('')
        + '</tbody></table></div>' + did + splits
        + (byDay ? '<h2 class="sec"><span>' + Hx('SayByDay', "By day") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayDay', "Day")) + '<tbody>' + (r.days || []).map(d => '<tr><th scope="row">' + esc(new Date(d.day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })) + '</th>' + cells(d) + '</tr>').join('') + '</tbody></table></div>'
          : whole || span > days ? '<h2 class="sec"><span>' + Hx('SayByMonth', "By month") + '</span></h2><div class="utw"><table class="utab">' + head(Tx('SayMonth', "Month")) + '<tbody>' + r.months.map(m => '<tr><th scope="row">' + esc(new Date(m.month + '-15').toLocaleDateString(undefined, { year: 'numeric', month: 'long' })) + '</th>' + cells(m) + '</tr>').join('') + '</tbody></table></div>' : '')
        + each + lost
        + '<p class="hint pad">' + Hx('SayEveryAnswerSaysOnItsOwnIntentWhatItTookItRef4ty3', "Every answer says on its own {intent} what it took: it references {}{@InputTokens}{} and {}{@OutputTokens}{} with the counts its provider reported, {}{@ImagesMade}{} and {}{@VideoSeconds}{} for the pictures and video it made, and a cost {entity} in the currency its {models} are priced in: one total for the words, pictures and video together. The cost is at list price on the day of the answer, from {}{@InputPrice}{}, {}{@OutputPrice}{}, {}{@ImagePrice}{} and {}{@VideoPrice}{}. What was read from a maker's cache, and an answer that came through {a batch}, are priced as the maker prices them where {Mench} holds those prices. Your provider's bill is the final word: taxes, and a price {Mench} does not hold, can change it.", '<a class="u" href="/@InputTokens">', '</a>', '<a class="u" href="/@OutputTokens">', '</a>', '<a class="u" href="/@ImagesMade">', '</a>', '<a class="u" href="/@VideoSeconds">', '</a>', '<a class="u" href="/@InputPrice">', '</a>', '<a class="u" href="/@OutputPrice">', '</a>', '<a class="u" href="/@ImagePrice">', '</a>', '<a class="u" href="/@VideoPrice">', '</a>') + '</p>');
  };
  // AI Usage, a range of the member's own: the custom choice opens two dates, and showing them puts them in the address,
  // where the page reads its range from
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ucustom]'); if (!b) return;
    const f = document.querySelector('form[data-udates]'); if (!f) return;
    f.hidden = !f.hidden; b.setAttribute('aria-expanded', String(!f.hidden));
    if (!f.hidden) f.querySelector('input').focus();
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches || !f.matches('form[data-udates]')) return;
    e.preventDefault();
    const from = f.from.value, to = f.to.value;
    if (!from || !to) return toast(Tx('SayChooseBothDates', "Choose both dates"));
    if (from > to) return toast(Tx('SayTheFirstDateComesBeforeTheSecond', "The first date comes before the second"));
    go(urlOf('usage') + '?from=' + from + '&to=' + to, true);
  });
  // AI Usage: the star on an answer picks it as the best its question was given (@BestAnswer); pressed again, it is taken back
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-aibest]'); if (!b) return;
    e.preventDefault(); chooseTell(b, b.closest('ul').querySelectorAll('[data-aibest]'), { back: true, to: '/api/ai/best', body: { intent: b.dataset.aibest } });
  });
  // AI Usage: the member's own editor, opened on the profile the button names (the AI Harness)
  document.addEventListener('click', e => { const b = e.target.closest('[data-uharness]'); if (!b || !ME) return; e.preventDefault(); act('editEntity', { k: 'entity', entity: ME.handle, own: true, open: b.dataset.uharness }); });
