  // https://mench.com/@7723776 Context
  /* Ask this page: any entity, and any intent with what it leads to, answers from the intents that stand on it. What is asked is an intent of its reader, kept to them: their question, the AI command @AskAPage, whose skill on Mench tells the
     model to go by what stands there and to name each intent it goes by, and the page it is asked of. Their Default AI answers, as it answers any intent of theirs. */
  const apAt = { about: '', on: '' };
  function askPageOpen(about, entry, c) {
    const intent = !!(c && c.intent), name = (c && c.name) || (intent ? '#' : '@') + about; Object.assign(apAt, { about, on: (intent ? '+#' : '@') + about }); if (!ME) return go(loginFor());
    const d = dialog(Tx('SayAsk4m3t', "Ask {}", name), icon('comment'), '<p class="hint">' + (ME.aiApps ? Hx('SayItIsAnsweredFromTheIntentsOnThisPageAndEachO2aqi', "It is answered from the {intents} on this page, and each one it goes by is named. Only you read the answer.") : Hx('SayAnAIModelOfYoursAnswersFromTheIntentsOnThisP4le0', "{An AI model} of yours answers, from the {intents} on this page. Connect one first, in {}.", '<a class="u" href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>')) + '</p>'
      + (ME.aiApps ? '<textarea class="field" id="apsay" name="say" rows="4" maxlength="' + longest('CharactersInAMessage') + '" aria-label="' + Hx('SayYourQuestion', "Your question") + '" placeholder="' + Hx('SayWhatWouldYouLikeToKnow7rmj', "What would you like to know?") + '"></textarea>' + dlgEnd(Tx('SayAsk', "Ask")) : dlgEnd('')), { askpage: '1' }); if (d) d.classList.remove('wide');
  }
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-askpage]') ? e.target : null; if (!f) return; e.preventDefault(); const say = f.elements.say.value.trim(), btn = f.querySelector('button[type=submit]'); if (!say || btn.disabled) return; btn.disabled = true;
    const r = await post('/api/intents', { text: say + '\n\n@' + H('AskAPage') + '\n' + apAt.on + '\n;@' + ME.handle }).catch(() => null); if (!r || !r.ok) { btn.disabled = false; return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    const d = $('dlg'); d.dataset.dirty = ''; d.close(); go('/' + r.hashtag);
  });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-askpage]'); if (b && b.tagName !== 'FORM') { e.preventDefault(); askPageOpen(b.dataset.askpage, null, { entity: b.dataset.askpage, name: b.dataset.name }); } });
