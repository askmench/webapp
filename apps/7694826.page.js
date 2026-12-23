  /* Custom Agents, with Agent Notebooks (apps/7694826.js; Shervin chose both on 15 December 2026 and greenlit them on 16 December):
     the agents a member made. Each is a user: its name, what it is for, and the model that answers as it. Referenced in a
     post, its model answers as the agent, told what it is for, the posts of context that name it, and its notebook. The
     page makes one, changes who answers as it, turns its notebook on or off and opens it to rewrite, and removes it (asked
     once more). Its name and what it is for are changed in the user editor, as any user's are. The names of the app and of
     the notebooks are the ledger's. */
  const ag = { data: null };
  const agModel = (to, choices, label) => '<select class="field aifby agm" ' + label + '><option value=""' + (to ? '' : ' selected') + '>' + esc(W('DefaultAI') === 'DefaultAI' ? Tx('SayYourDefaultAI1mxx', "Your default AI") : W('DefaultAI')) + '</option>'
    + choices.map(c => '<optgroup label="' + esc(c.app.name) + '"><option value="' + esc(c.app.handle) + '"' + (String(to).toLowerCase() === c.app.handle.toLowerCase() ? ' selected' : '') + '>' + Hx('SayWhicheverModelItAnswersWith3zvd', "{}, whichever model it answers with", esc(c.app.name)) + '</option>'
      + c.versions.map(v => '<option value="' + esc(v.handle) + '"' + (String(to).toLowerCase() === String(v.handle).toLowerCase() ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</optgroup>').join('') + '</select>';
  function agCard(a, d) {
    const nb = a.notebook, notes = d.notebooks ? d.notebooks.name : W('AgentNotebooks');
    return '<article class="agc" data-agent="' + esc(a.handle) + '"><div class="agh"><span class="agi">' + coverIcon(a.cover, 'user-gear') + '</span><div class="agn"><a class="u" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '"><b>' + esc(a.name) + '</b></a> <code class="dim">@' + esc(a.handle) + '</code>'
      + (a.about ? '<p class="dim">' + esc(a.about.split('\n')[0].slice(0, 240)) + '</p>' : '<p class="dim">' + Hx('SayItSaysNothingYetOfWhatItIsForAddThatWithEdit2wzk', "It says nothing yet of what it is for. Add that with Edit.") + '</p>') + '</div></div>'
      + '<div class="agr"><span class="agl">' + Hx('SayAnswersWith', "Answers with") + '</span>' + (d.connected ? agModel(a.model ? a.model.to : '', d.choices, 'data-agmodel="' + esc(a.handle) + '" data-was="' + esc(a.model ? a.model.to : '') + '" aria-label="' + Hx('SayTheModelThatAnswersAs5xjc', "The model that answers as {}", esc(a.name)) + '"') + (a.model && !a.model.to ? '<small class="dim">' + Hx('SayNow7hiz', "now {}", esc(a.model.name)) + '</small>' : '')
        : '<span class="dim">' + Hx('SayNobodyYetConnectAnAIModelWithYourOwnKeyIn9o5f', "Nobody yet: connect an AI model with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</span>') + '</div>'
      + '<div class="agr"><span class="agl">' + Hx('SayItsContext', "Its context") + '</span><span>' + (a.posts ? Hx('SayNotesOfYoursNameIt1x9g', "{} notes of yours name it", n(a.posts)) : Hx('SayNoNoteNamesItYet', "No note names it yet")) + ' <a class="u" href="' + urlOf('contexthub') + '">' + esc(W('ContextHub')) + '</a></span>'
        + '<button type="button" class="btn small line" data-agadd="' + esc(a.handle) + '">' + icon('plus') + ' ' + Hx('SayAddAnInstruction', "Add an instruction") + '</button></div>'
      + '<div class="agr"><span class="agl" data-glance="@' + esc(d.notebooks ? d.notebooks.handle : 'AgentNotebooks') + '">' + esc(notes) + '</span>'
        + '<button type="button" class="lmesw" role="switch" aria-checked="' + !!nb.on + '" data-agnb="' + esc(a.handle) + '" aria-label="' + Hx('SayKeepsANotebook9tw6', "{} keeps a notebook", esc(a.name)) + '"><i></i></button>'
        + '<span class="dim">' + (!nb.on ? Hx('SayOffOnEachAnswerItWritesIsToldItsNotebookAndH89b2', "Off. On, each answer it writes is told its notebook and hands it back: a little more to read and to write, paid with your key.") : nb.chars ? Hx('SayCharacters19qt', "{} characters{}", n(nb.chars), nb.mine ? Hx('SayInYourWords28gt', ", in your words") : '') : Hx('SayOnAndEmptyUntilItsNextAnswer5au9', "On, and empty until its next answer")) + '</span>'
        + (nb.on ? '<button type="button" class="btn small line" data-agnotes="' + esc(a.handle) + '">' + icon('book') + ' ' + Hx('SayOpen', "Open") + '</button>' : '') + '</div>'
      + '<div class="agr aga"><span class="dim">' + Hx('SayReferenceInANoteAndItAnswers1w9f', "Reference {} in a note, and it answers.", '<b>@' + esc(a.handle) + '</b>') + '</span><span><button type="button" class="btn small line" data-agedit="' + esc(a.handle) + '">' + icon('pen') + ' ' + Hx('SayEdit', "Edit") + '</button> <button type="button" class="btn small line" data-agremove="' + esc(a.handle) + '">' + icon('times') + ' ' + Hx('SayRemove', "Remove") + '</button></span></div></article>';
  }
  function agHtml(d) {
    return appHead('CustomAgents') + '<div class="ags">' + (d.app.about ? '<p class="note dim">' + esc(d.app.about) + '</p>' : '')
      + (d.agents.length ? d.agents.map(a => agCard(a, d)).join('') : empty(Tx('SayYouHaveMadeNoAgentYet', "You have made no agent yet"), Tx('SayMakeOneBelowANameWhatItIsForAndWhoAnswersAsI5upj', "Make one below: a name, what it is for, and who answers as it.")))
      + '<form class="agnew" data-agnew novalidate><h2 class="sec"><span>' + Hx('SayANewAgent', "A new agent") + '</span></h2>'
      + fl('agname', Tx('SayName', "Name"), '<input class="field" id="agname" name="name" maxlength="' + d.most.name + '" autocomplete="off" placeholder="' + Hx('SaySuchAsContractReviewer9ppt', "Such as Contract Reviewer") + '">')
      + fl('agabout', Tx('SayWhatItIsFor', "What it is for"), '<textarea class="field" id="agabout" name="about" rows="4" maxlength="' + d.most.about + '" placeholder="' + Hx('SayWhoItIsWhatItDoesHowItAnswers000s', "Who it is, what it does, how it answers") + '"></textarea>', Hx('SayToldToTheModelAsItsRoleEachTimeItAnswersAsTh2vd6', "Told to the model as its role, each time it answers as this agent."))
      + (d.connected ? fl('agto', Tx('SayAnswersWith', "Answers with"), agModel('', d.choices, 'id="agto" name="to"')) : '<p class="hint">' + Hx('SayItAnswersOnceYouHaveConnectedAnAIModelWithYo77a8', "It answers once you have connected an AI model with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button class="btn">' + Hx('SayMakeTheAgent', "Make the agent") + '</button></div></form>'
      + '<p class="hint">' + Hx('SayNotBuiltYetTheConnectionsAnAgentMayUseALimit6ukk', "Not built yet: the connections an agent may use, a limit of its own, and sharing one with a team.") + '</p></div>';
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
  // an agent's notebook, in a window: what it holds, theirs to rewrite. Their words stand until the agent's next answer rewrites it
  function agNotes(a) {
    let d = $('agndlg'); if (!d) { d = document.createElement('dialog'); d.id = 'agndlg'; d.className = 'dlg wr cxtdlg'; document.body.appendChild(d); d.addEventListener('close', () => { d.innerHTML = ''; });
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); }); }
    const name = ag.data && ag.data.notebooks ? ag.data.notebooks.name : W('AgentNotebooks');
    d.setAttribute('aria-label', name + ': ' + a.name);
    d.innerHTML = '<form class="sortform" data-agnsave="' + esc(a.handle) + '" novalidate><div class="dhead"><b>' + esc(name) + ': ' + esc(a.name) + '</b><button type="button" class="tdots" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + fl('agntext', Tx('SayWhatItKeepsBetweenItsAnswers', "What it keeps between its answers"), '<textarea class="field" id="agntext" name="text" rows="11" maxlength="1800">' + esc(a.notebook.text || '') + '</textarea>',
        Hx('SayWhatItDidWhatItLearnedWhatIsPendingYourWords2qku', "What it did, what it learned, what is pending. Your words stand until its next answer, which starts from them and hands the notebook back. Emptied, it starts again from nothing."))
      + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SaySave', "Save") + '</button></div></form>';
    if (!d.open) d.showModal();
  }
  document.addEventListener('click', async e => {
    { const ed = e.target.closest('[data-agedit]'); if (ed) { e.preventDefault(); return act('editUser', { k: 'user', user: ed.dataset.agedit }); } }      // its name, its picture and what it is for: the user editor, as for any user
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
    const sel = e.target.closest && e.target.closest('[data-agmodel]'); if (!sel) return;
    sel.disabled = true; const r = await agSend({ do: 'model', agent: sel.dataset.agmodel, to: sel.value });
    if (r) toast(W('Updated')); else sel.value = sel.dataset.was;
    return agAgain();
  });
  document.addEventListener('submit', async e => {
    const make = e.target.matches && e.target.matches('form[data-agnew]') ? e.target : null, save = e.target.matches && e.target.matches('form[data-agnsave]') ? e.target : null;
    if (!make && !save) return;
    e.preventDefault();
    const f = make || save, msg = f.querySelector('[data-msg]'), btn = f.querySelector('button.btn:not(.line)'); if (btn.disabled) return;
    btn.disabled = true; msg.textContent = '';
    const r = await post('/api/customagents', make ? { do: 'new', name: f.elements.name.value, about: f.elements.about.value, to: f.elements.to ? f.elements.to.value : '' } : { do: 'notes', agent: f.dataset.agnsave, text: f.elements.text.value }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; msg.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    if (save) { const d = $('agndlg'); if (d && d.open) d.close(); }
    toast(make ? Tx('SayIsMadeReferenceItInANoteAndItAnswers7xsq', "@{} is made: reference it in a note and it answers", r.agent) : r.chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed"));
    return agAgain();
  });
