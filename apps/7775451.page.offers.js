  // https://mench.com/@7775451 Versions
  /* What somebody proposes, for an intent they may not change or for an agent they do not make (apps/7775451.offers.js). Two windows write one: of an intent, with its words in it to be changed (an entry of its dropdown), and of an agent, with one
     thing more that is to guide it. Each says why in a line. What a proposal says of itself, with the presses of whoever may say yes or no, is drawn the same wherever it stands (proposalOf, page/alike.js): on its card, in At Work and on the page of
     the agent. */
  const prAt = { tag: '', agent: '' };
  const prWhy = most => fl('prwhy', Tx('SayWhy', "Why"), '<input class="field" id="prwhy" name="why" maxlength="' + most + '" autocomplete="off" placeholder="' + Hx('SayInALineForWhoeverDecides7ec9', "In a line, for whoever decides") + '">');
  const prLost = () => Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
  const prForm = (d, head, text, most) => { const box = d.querySelector('[data-prbox]'); if (box) box.outerHTML = '<form class="sortform" data-prform novalidate>' + head + fl('prtext', Tx('SayHowItShouldRead', "How it should read"), '<textarea class="field" id="prtext" name="text" rows="12">' + esc(text) + '</textarea>') + prWhy(most)
    + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SayProposeIt', "Propose it") + '</button></div></form>'; };
  let proposeOpen = async (tag, entry) => {
    Object.assign(prAt, { tag, agent: '' }); const d = dialog((entry && entry.name) || doName('propose'), coverIcon(entry && entry.cover, 'feather'), '<div data-prbox><p class="say dim">' + Hx('SayReading8m1r', "Reading #{}…", esc(tag)) + '</p>' + dlgEnd('') + '</div>', {}); d.classList.add('wide'); d.addEventListener('close', () => d.classList.remove('wide'), { once: true });
    const r = await get('/api/offers?intent=' + plainly(tag)).catch(() => null); if (!d.open || prAt.tag !== tag) return; if (!r || !r.ok) { const say = d.querySelector('.say'); if (say) say.textContent = (r && r.error) || prLost(); return; }
    prForm(d, '<p class="hint">' + Hx('SayChangeTheWordsOfAsYouWouldHaveThemWhoeverMay1asq', "Change the words of {} as you would have them. Whoever may change it says yes or no, and every version stays.", '<b>' + esc(r.title) + '</b>') + '</p>', r.words, r.most.why);
  };
  proposeOpen = windowOnce(proposeOpen);
  // one thing more for an agent: a rule, a skill or a goal
  function proposeFor(agent, name) {
    Object.assign(prAt, { tag: '', agent }); const d = dialog(Tx('SayProposeSomethingFor82a9', "Propose something for {}", name), icon('feather'), '<div data-prbox></div>', {}), kinds = menuChoices('WhatGuidesAI').filter(e => e.key !== 'loop'); d.classList.add('wide'); d.addEventListener('close', () => d.classList.remove('wide'), { once: true });
    prForm(d, '<p class="hint">' + Hx('SayItHoldsForYouFromNowOnOnceWhoeverMakesSaysYe9nbx', "It holds for you from now on. Once whoever makes {} says yes, it holds for everybody.", '<b>' + esc(name) + '</b>') + '</p>' + fl('prkind', Tx('SayWhatItIs', "What it is"), '<select class="field" id="prkind" name="kind">' + kinds.map(e => '<option value="' + esc(e.key) + '">' + esc(e.name) + '</option>').join('') + '</select>'), '', longest('CharactersInWhyAChangeIsProposed'));
  }
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-prform]') ? e.target : null; if (!f) return; e.preventDefault(); const msg = f.querySelector('[data-msg]'), btn = f.querySelector('button.btn:not(.line)'), kind = f.elements.kind; if (btn.disabled) return; btn.disabled = true; msg.textContent = '';
    const r = await post('/api/offers', { do: 'propose', ...(prAt.agent ? { agent: prAt.agent, kind: kind && kind.value } : { intent: prAt.tag }), text: f.elements.text.value, why: f.elements.why.value }).catch(() => null); if (!r || !r.ok) { btn.disabled = false; msg.textContent = (r && r.error) || prLost(); return; }
    const d = $('dlg'); d.dataset.dirty = ''; d.close(); toast(Tx('SayProposedYouAreToldWhatComesOfIt0x7y', "Proposed. You are told what comes of it"), '/' + r.proposal, '#' + r.proposal); render();
  });
  // the yes or the no, to the version that was read
  document.addEventListener('click', async e => {
    const add = e.target.closest('[data-prfor]'), b = e.target.closest('[data-pryes], [data-prno]'); if (add) { e.preventDefault(); return proposeFor(add.dataset.prfor, add.dataset.name); } if (!b || b.disabled) return; e.preventDefault(); e.stopPropagation(); const yes = b.dataset.pryes !== undefined, tag = yes ? b.dataset.pryes : b.dataset.prno;
    if (yes && !(await sure(Tx('SayTake8hfn', "Take “{}”?", b.dataset.name), Tx('SayYes', "Yes"), b.dataset.in ? Tx('SayItStandsInFromThenOnInYourNameAndSaysWhoProp7nb7', "It stands in {} from then on, in your name, and says who proposed it.", b.dataset.in) : b.dataset.of ? Tx('SayItGuidesForEverybodyFromThenOnInYourNameAndS8dnf', "It guides {} for everybody from then on, in your name, and says who proposed it.", b.dataset.of) : Tx('SayEverybodyReadsTheNewWordsAtTheSameAddressInY1og3', "Everybody reads the new words at the same address, in your name, and it says who proposed them. What it says now stays in {Versions}."), true))) return;
    b.disabled = true; const r = await post('/api/offers', { do: 'decide', proposal: tag, version: b.dataset.version, yes }).catch(() => null); if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || prLost()); }
    toast(yes ? Tx('SayTaken', "Taken") : Tx('SayNotTakenWhoeverProposedItIsTold1u65', "Not taken. Whoever proposed it is told"), r.into ? '/' + r.into : undefined, r.into ? '#' + r.into : undefined); const y = window.scrollY; await render(); window.scrollTo(0, y);
  }, true);
