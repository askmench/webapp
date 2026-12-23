  /* Custom Agents, with Agent Notebooks (apps/7694826.js): the agents a member made. Each is a user: its name, what it is for,
     and the model that answers as it. Referenced in a post, its model answers as the agent, told what it is for, the posts of
     context that name it, and its notebook. The page makes one, changes who answers as it, turns its notebook on or off and opens
     it to rewrite, says which connections it may use, what it may spend and which spaces may ask it, and removes it (asked once
     more). One that somebody else shares with a space of the member's is theirs to ask: its model and its notebook are for them
     alone, the rest is its maker's. Its name and what it is for are changed in the user editor, as any user's are. The names of
     the app and of the notebooks are the ledger's. */
  const ag = { data: null, open: '' };                                   // open: the agent whose connections are being chosen
  const agModel = (to, choices, label) => '<select class="field aifby agm" ' + label + '><option value=""' + (to ? '' : ' selected') + '>' + esc(W('DefaultAI') === 'DefaultAI' ? Tx('SayYourDefaultAI1mxx', "Your default AI") : W('DefaultAI')) + '</option>'
    + choices.map(c => '<optgroup label="' + esc(c.app.name) + '"><option value="' + esc(c.app.handle) + '"' + (String(to).toLowerCase() === c.app.handle.toLowerCase() ? ' selected' : '') + '>' + Hx('SayWhicheverModelItAnswersWith3zvd', "{}, whichever {model} it answers with", esc(c.app.name)) + '</option>'
      + c.versions.map(v => '<option value="' + esc(v.handle) + '"' + (String(to).toLowerCase() === String(v.handle).toLowerCase() ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</optgroup>').join('') + '</select>';
  function agCard(a, d) {
    const nb = a.notebook, notes = d.notebooks ? d.notebooks.name : W('AgentNotebooks'), own = !a.maker;
    return '<article class="agc" data-agent="' + esc(a.handle) + '"><div class="agh"><span class="agi">' + coverIcon(a.cover, 'user-gear') + '</span><div class="agn"><a class="u" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '"><b>' + esc(a.name) + '</b></a> <code class="dim">@' + esc(a.handle) + '</code>'
      + (a.about ? '<p class="dim">' + esc(a.about.split('\n')[0].slice(0, 240)) + '</p>' : '<p class="dim">' + Hx('SayItSaysNothingYetOfWhatItIsForAddThatWithEdit2wzk', "It says nothing yet of what it is for. Add that with Edit.") + '</p>')
        + (own ? '' : '<p class="dim small">' + Hx('SayMadeByAndSharedWith3lvm', "Made by {} and shared with {}.", '<a class="u" href="/@' + esc(a.maker) + '">@' + esc(a.maker) + '</a>', a.spaces.map(t => esc(t.name)).join(', ')) + '</p>') + '</div></div>'
      + '<div class="agr"><span class="agl">' + Hx('SayAnswersWith', "Answers with") + '</span>' + (d.connected ? agModel(a.model ? a.model.to : '', d.choices, 'data-agmodel="' + esc(a.handle) + '" data-was="' + esc(a.model ? a.model.to : '') + '" aria-label="' + Hx('SayTheModelThatAnswersAs5xjc', "The {model} that answers as {}", esc(a.name)) + '"') + (a.model && !a.model.to ? '<small class="dim">' + Hx('SayNow7hiz', "now {}", esc(a.model.name)) + '</small>' : '')
        : '<span class="dim">' + (!own ? Hx('SayAnAIModelSharedWithTheSpaceWhereThereIsOneOr7fx5', "{An AI model} shared with the {space}, where there is one. Or connect your own in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') : Hx('SayNobodyYetConnectAnAIModelWithYourOwnKeyIn9o5f', "Nobody yet: connect {an AI model} with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>')) + '</span>') + '</div>'
      + (own ? agUses(a, d) + agSpend(a) + agSpaces(a, d) : '')
      + '<div class="agr"><span class="agl">' + Hx('SayItsContext', "Its {context}") + '</span><span>' + (a.posts ? own ? Hx('SayNotesOfYoursNameIt1x9g', "{} {notes} of yours name it", n(a.posts)) : Hx('SayNotesOfItsMakersNameItAnAnswerIsToldThoseIts5mfr', "{} {notes} of its maker's name it: an answer is told those its readers may read", n(a.posts)) : Hx('SayNoNoteNamesItYet', "No {note} names it yet")) + ' · <a class="u" href="' + urlOf('context') + '/' + encodeURIComponent(a.handle) + '">' + esc(W('Context')) + '</a></span>'
        + (!own ? '' : '<button type="button" class="btn small line" data-agadd="' + esc(a.handle) + '">' + icon('plus') + ' ' + Hx('SayAddAnInstruction', "Add an instruction") + '</button>') + '</div>'
      + '<div class="agr"><span class="agl" data-glance="@' + esc(d.notebooks ? d.notebooks.handle : 'AgentNotebooks') + '">' + esc(notes) + '</span>'
        + '<button type="button" class="lmesw" role="switch" aria-checked="' + !!nb.on + '" data-agnb="' + esc(a.handle) + '" aria-label="' + Hx('SayKeepsANotebook9tw6', "{} keeps a notebook", esc(a.name)) + '"><i></i></button>'
        + '<span class="dim">' + (!nb.on ? Hx('SayOffOnEachAnswerItWritesIsToldItsNotebookAndH89b2', "Off. On, each answer it writes is told its notebook and hands it back: a little more to read and to write, paid with your key.") : nb.chars ? Hx('SayCharacters19qt', "{} characters{}", n(nb.chars), nb.mine ? Hx('SayInYourWords28gt', ", in your words") : '') : Hx('SayOnAndEmptyUntilItsNextAnswer5au9', "On, and empty until its next answer")) + '</span>'
        + (nb.on ? '<button type="button" class="btn small line" data-agnotes="' + esc(a.handle) + '">' + icon('book') + ' ' + Hx('SayOpen', "Open") + '</button>' : '') + '</div>'
      + '<div class="agr aga"><span class="dim">' + Hx('SayReferenceInANoteAndItAnswers1w9f', "Reference {} in {a note}, and it answers.", '<b>@' + esc(a.handle) + '</b>') + '</span>' + (!own ? '' : '<span><button type="button" class="btn small line" data-agedit="' + esc(a.handle) + '">' + icon('pen') + ' ' + Hx('SayEdit', "Edit") + '</button> <button type="button" class="btn small line" data-agremove="' + esc(a.handle) + '">' + icon('times') + ' ' + Hx('SayRemove', "Remove") + '</button></span>') + '</div></article>';
  }
  // the connections it may use: whichever its maker has, or those ticked and no others
  function agUses(a, d) {
    const list = d.connections || [], only = !!a.uses, on = new Set(a.uses || []);
    return !list.length && !only ? '' : '<div class="agr agu"><span class="agl">' + Hx('SayConnectionsItMayUse', "{Connections} it may use") + '</span><details data-aguses="' + esc(a.handle) + '"' + (ag.open === a.handle ? ' open' : '') + '><summary>' + (!only ? Hx('SayAnyOfYours', "Any of yours") : on.size ? esc(list.filter(c => on.has(c.handle)).map(c => c.name).join(', ')) : Hx('SayNone', "None")) + '</summary>'
      + '<label class="agt"><input type="checkbox" data-agonly' + (only ? ' checked' : '') + '> ' + Hx('SayOnlyThoseTickedHere', "Only those ticked here") + '</label>'
      + '<div class="agcs"' + (only ? '' : ' hidden') + '>' + list.map(c => '<label class="agt"><input type="checkbox" data-aguse="' + esc(c.handle) + '"' + (on.has(c.handle) ? ' checked' : '') + '> ' + esc(c.name) + (c.service && c.service !== c.name ? ' <small class="dim">' + esc(c.service) + '</small>' : '') + '</label>').join('') + '</div>'
      + '<button type="button" class="btn small" data-agusesave>' + Hx('SaySave', "Save") + '</button></details></div>';
  }
  // what the answers written as it may cost in any 30 days, whoever asks
  const agSpend = a => '<form class="agr" data-aglimit="' + esc(a.handle) + '" novalidate><label class="agl" for="aglim-' + esc(a.handle) + '">' + Hx('SayMaySpendIn30Days1kjb', "May spend in 30 days") + '</label><span class="agspend"><input class="field agsum" id="aglim-' + esc(a.handle) + '" name="value" inputmode="decimal" autocomplete="off" placeholder="' + Hx('SayNoLimit', "No limit") + '" value="' + esc(a.limit.cap || '') + '"> <span class="dim">' + Hx('SayUSSoFar4lod', "US$, {} so far", cxCost(a.limit.spent)) + '</span></span><button class="btn small line">' + Hx('SaySave', "Save") + '</button></form>';
  // the spaces that may ask it
  function agSpaces(a, d) {
    const more = (d.opens || []).filter(t => !a.spaces.some(x => x.handle === t.handle)); if (!more.length && !a.spaces.length) return '';
    return '<div class="agr"><span class="agl">' + Hx('SaySpacesThatMayAskIt', "{Spaces} that may ask it") + '</span><span class="cvspaces">' + a.spaces.map(t => '<span class="ctxu">' + coverIcon(t.cover, 'users') + '<span>' + esc(t.name) + '</span><button type="button" class="cvx" data-agspaceoff="' + esc(t.handle) + '" data-agof="' + esc(a.handle) + '" aria-label="' + Hx('SayShareItNoMoreWith1qoi', "Share it no more with {}", esc(t.name)) + '">' + icon('times') + '</button></span>').join('')
      + (more.length ? '<select class="field agspace" data-agspace="' + esc(a.handle) + '" aria-label="' + Hx('SayShareItWithASpace', "Share it with {a space}") + '"><option value="">' + (a.spaces.length ? Hx('SayAddASpace', "Add {a space}") : Hx('SayOnlyYou', "Only you")) + '</option>' + more.map(t => '<option value="' + esc(t.handle) + '">' + esc(t.name) + '</option>').join('') + '</select>' : '') + '</span></div>';
  }
  function agHtml(d) {
    return appHead('CustomAgents') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + (d.agents.length ? d.agents.map(a => agCard(a, d)).join('') : empty(Tx('SayYouHaveMadeNoAgentYet', "You have made no {agent} yet"), Tx('SayMakeOneBelowANameWhatItIsForAndWhoAnswersAsI5upj', "Make one below: a name, what it is for, and who answers as it.")))
      + '<form class="agnew" data-agnew novalidate><h2 class="sec"><span>' + Hx('SayANewAgent', "A new {agent}") + '</span></h2>'
      + fl('agname', Tx('SayName', "Name"), '<input class="field" id="agname" name="name" maxlength="' + d.most.name + '" autocomplete="off" placeholder="' + Hx('SaySuchAsContractReviewer9ppt', "Such as Contract Reviewer") + '">')
      + fl('agabout', Tx('SayWhatItIsFor', "What it is for"), '<textarea class="field" id="agabout" name="about" rows="4" maxlength="' + d.most.about + '" placeholder="' + Hx('SayWhoItIsWhatItDoesHowItAnswers000s', "Who it is, what it does, how it answers") + '"></textarea>', Hx('SayToldToTheModelAsItsRoleEachTimeItAnswersAsTh2vd6', "Told to the {model} as its role, each time it answers as this {agent}."))
      + (d.connected ? fl('agto', Tx('SayAnswersWith', "Answers with"), agModel('', d.choices, 'id="agto" name="to"')) : '<p class="hint">' + Hx('SayItAnswersOnceYouHaveConnectedAnAIModelWithYo77a8', "It answers once you have connected {an AI model} with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button class="btn">' + Hx('SayMakeTheAgent', "Make the {agent}") + '</button></div></form>'
      + '</div>';
  }
  views.customagents = async () => {
    if (!ME) return signInFirst();
    document.title = W('CustomAgents') + ' | ' + SITE.name;
    const r = await get('/api/customagents').catch(e => ({ ok: false, error: e.message }));
    if (!r || !r.ok) return appHead('CustomAgents') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), (r && r.error) || '');
    ag.data = r;
    return agHtml(r);
  };
  const agSend = async body => { const r = await post('/api/customagents', body).catch(() => null); if (!r || (!r.ok && !r.ask)) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return null; } return r; };
  const agAgain = async () => { const y = window.scrollY; await render(); window.scrollTo(0, y); };
  // a notebook, in a window: what it holds, theirs to rewrite. Their words stand until the next answer rewrites it. `book`: { name, text, about, form (what its form
  // says of whose it is) }: an agent's, or what an AI app wrote down on the last run of a loop (apps/3904406.page.js)
  const agNotes = a => agBook({ name: a.name, text: a.notebook.text, form: 'data-agnsave="' + esc(a.handle) + '"', hint: Hx('SayWhatItDidWhatItLearnedWhatIsPendingYourWords2qku', "What it did, what it learned, what is pending. Your words stand until its next answer, which starts from them and hands the notebook back. Emptied, it starts again from nothing.") });
  function agBook(a) {
    let d = $('agndlg'); if (!d) { d = document.createElement('dialog'); d.id = 'agndlg'; d.className = 'dlg wr cxtdlg'; document.body.appendChild(d); d.addEventListener('close', () => { d.innerHTML = ''; });
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); }); }
    const name = Tx('SayNotebookOf9fu7', "Notebook of {}", a.name); d.setAttribute('aria-label', name);
    d.innerHTML = '<form class="sortform" ' + a.form + ' novalidate><div class="dhead"><b>' + esc(name) + '</b><button type="button" class="tdots" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + fl('agntext', Tx('SayWhatItKeepsBetweenItsAnswers', "What it keeps between its answers"), '<textarea class="field" id="agntext" name="text" rows="11" maxlength="1800">' + esc(a.text || '') + '</textarea>', a.hint)
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SaySave', "Save") + '</button></div></form>';
    if (!d.open) d.showModal();
  }
  document.addEventListener('click', async e => {
    { const ed = e.target.closest('[data-agedit]'); if (ed) { e.preventDefault(); return act('editUser', { k: 'user', user: ed.dataset.agedit }); } }      // its name, its picture and what it is for: the user editor, as for any user
    const save = e.target.closest('[data-agusesave]'), off = e.target.closest('[data-agspaceoff]');
    if (ag.data && save) { const box = save.closest('[data-aguses]'); save.disabled = true;
      const r = await agSend({ do: 'uses', agent: box.dataset.aguses, only: box.querySelector('[data-agonly]').checked, connections: [...box.querySelectorAll('[data-aguse]:checked')].map(x => x.dataset.aguse) }); if (r) { ag.open = ''; toast(r.chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed")); } return agAgain(); }
    if (ag.data && off) { if (!(await sure(Tx('SayShareItNoMoreWithThatSpaceItsMembersCanThenN9x6j', "Share it no more with that {space}? Its {members} can then no longer ask it."), Tx('SayRemove', "Remove")))) return;
      off.disabled = true; await agSend({ do: 'space', agent: off.dataset.agof, space: off.dataset.agspaceoff, on: false }); return agAgain(); }
    const nb = e.target.closest('[data-agnb]'), notes = e.target.closest('[data-agnotes]'), rm = e.target.closest('[data-agremove]'), add = e.target.closest('[data-agadd]');
    if (!ag.data || !(nb || notes || rm || add)) return;
    e.preventDefault();
    const a = ag.data.agents.find(x => x.handle === (nb || notes || rm || add).dataset[nb ? 'agnb' : notes ? 'agnotes' : rm ? 'agremove' : 'agadd']); if (!a) return;
    if (notes) return agNotes(a);
    // a post of context for this agent: the composer opens with the two lines that make it one, for its writer to put words above them
    if (add) return composer({ text: '\n@' + ((word('AIInstructions') || {}).handle || 'AIInstructions') + '\n@' + a.handle, atStart: true });
    if (nb) { if (nb.disabled) return; nb.disabled = true; const r = await agSend({ do: 'notebook', agent: a.handle, on: !a.notebook.on }); if (r) toast(a.notebook.on ? Tx('SayItKeepsNoNotebookNow', "It keeps no notebook now") : Tx('SayItKeepsANotebookFromItsNextAnswer', "It keeps a notebook from its next answer")); return agAgain(); }
    if (rm) { const first = await agSend({ do: 'remove', agent: a.handle }); if (!first) return;
      if (first.ask && !(await sure(first.ask, Tx('SayRemove', "Remove")))) return;
      const r = first.ask ? await agSend({ do: 'remove', agent: a.handle, confirmed: true }) : first; if (r && r.ok) { toast(Tx('SayIsRemoved588l', "{} is removed", a.name)); return agAgain(); } }
  });
  document.addEventListener('change', async e => {
    const only = e.target.closest && e.target.closest('[data-agonly]'), space = e.target.closest && e.target.closest('[data-agspace]');
    if (only) { const box = only.closest('[data-aguses]'); ag.open = box.dataset.aguses; box.querySelector('.agcs').hidden = !only.checked; return; }
    if (space && space.value) { const t = ag.data && ag.data.opens.find(x => x.handle === space.value);
      if (!t || !(await sure(Tx('SayLetTheMembersOfAskThisAgent44sd', "Let the {members} of {} ask this {agent}?", t.name), Tx('SayShareIt', "Share it"), Tx('SayEachOfThemIsAnsweredWithAnAIModelOfTheirOwnO52tq', "Each of them is answered with {an AI model} of their own, or with one shared with the {space}. Of its {context} they are told only what the readers of the answer may read.")))) { space.value = ''; return; }
      space.disabled = true; await agSend({ do: 'space', agent: space.dataset.agspace, space: t.handle, on: true }); return agAgain(); }
    const sel = e.target.closest && e.target.closest('[data-agmodel]'); if (!sel) return;
    sel.disabled = true; const r = await agSend({ do: 'model', agent: sel.dataset.agmodel, to: sel.value });
    if (r) toast(W('Updated')); else sel.value = sel.dataset.was;
    return agAgain();
  });
  document.addEventListener('submit', async e => {
    const lim = e.target.matches && e.target.matches('form[data-aglimit]') ? e.target : null;
    if (lim) { e.preventDefault(); const r = await agSend({ do: 'limit', agent: lim.dataset.aglimit, value: lim.elements.value.value }); if (r) toast(r.chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed")); return agAgain(); }
    const make = e.target.matches && e.target.matches('form[data-agnew]') ? e.target : null, save = e.target.matches && e.target.matches('form[data-agnsave]') ? e.target : null;
    if (!make && !save) return;
    e.preventDefault();
    const f = make || save, msg = f.querySelector('[data-msg]'), btn = f.querySelector('button.btn:not(.line)'); if (btn.disabled) return;
    btn.disabled = true; msg.textContent = '';
    const r = await post('/api/customagents', make ? { do: 'new', name: f.elements.name.value, about: f.elements.about.value, to: f.elements.to ? f.elements.to.value : '' } : { do: 'notes', agent: f.dataset.agnsave, text: f.elements.text.value }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    if (save) { const d = $('agndlg'); if (d && d.open) d.close(); }
    toast(make ? Tx('SayIsMadeReferenceItInANoteAndItAnswers7xsq', "@{} is made: reference it in {a note} and it answers", r.agent) : r.chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed"));
    return agAgain();
  });
