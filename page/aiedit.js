  /* AI Edit (aiedit.js; Shervin, 18 December 2026, 3:26 am): "On a given post, as a user who has at least one AI connected, I
     should be able to see an AI editing tool where I get a range of options, like 'Summarize this post' or 'Expand upon
     this post,' or others. I can type and tell the AI in a model box ... Then the AI would go and generate an updated
     version, where I get to review and decide that that becomes a reply to that ... It keeps that intact."
     From a post's dropdown, for a member who connected an AI app. The window asks what to do: one of the ledger's
     options (the users under @AIEdit), words of the member's own, or both, and which of their models writes. Nothing is
     asked of a model until they press. What came back is theirs to read and to change; Publish writes it as their reply
     to the post, through the same door every post is published through. The post itself is never changed. */
  const ae = { tag: '', entry: null, data: null, opt: 0, say: '', to: '', busy: '', said: '', made: null };
  const aeTitle = () => (ae.entry && ae.entry.name) || W('AIEdit') || Tx('SayAIEdit3b5z', "AI Edit");
  const aeCover = () => coverIcon(ae.entry && ae.entry.cover, 'feather');
  function aeDraw() {
    const d0 = ae.data, m = ae.made, tagLink = '<a class="u" href="/' + esc(ae.tag) + '" target="_blank" rel="noopener">#' + esc(ae.tag) + '</a>';
    const foot = (go, label) => '<p class="err" data-msg role="alert">' + esc(ae.said) + '</p>' + (ae.busy ? '<p class="ksbusy" role="status">' + icon('spinner') + ' ' + esc(ae.busy) + '</p>' : '')
      + '<div class="dlgbtns"><button type="button" class="btn line" ' + (m ? 'data-aeback' : 'data-close') + (ae.busy ? ' disabled' : '') + '>' + (m ? Hx('SayBack', "Back") : Hx('SayClose', "Close")) + '</button>'
      + '<button type="button" class="btn" ' + go + (ae.busy || (!m && !d0.connected) ? ' disabled' : '') + '>' + label + '</button></div>';
    const body = m
      ? '<p class="say dim">' + Hx('SayWroteThisFromReadItAndChangeWhatYouWantItIsP4ikz', "{} wrote this from {}. Read it and change what you want. It is published as your reply, and the note stays as it is.", '<b>' + esc((m.by && m.by.name) || '') + '</b>', tagLink) + '</p>'
        + '<label class="vh" for="aetext">' + Hx('SayTheNewVersion', "The new version") + '</label><textarea class="field aetext" id="aetext" rows="10" maxlength="18000">' + esc(m.text) + '</textarea>'
        + '<p class="dim small">' + Hx('SayItsDraftIsKeptForYouAloneWithWhatItTook7iwl', "Its draft, {}, is kept for you alone, with what it took.", '<a class="u" href="/' + esc(m.draft) + '" target="_blank" rel="noopener">#' + esc(m.draft) + '</a>') + '</p>'
        + foot('data-aepub', icon('reply') + ' ' + Hx('SayPublishAsAReply', "Publish as a reply"))
      : '<p class="say dim">' + tagLink + ' ' + esc(d0.post.title) + (d0.post.cut ? ' <span class="err">' + Hx('SayItIsLongItsFirstCharactersAreRead0m30', "It is long: its first {} characters are read.", n(d0.post.chars)) + '</span>' : '') + '</p>'
        + '<div class="aeopts" role="group" aria-label="' + Hx('SayWhatToDoWithThisNote', "What to do with this note") + '">' + d0.options.map(o => '<button type="button" class="aeopt' + (ae.opt === o.id ? ' on' : '') + '" data-aeopt="' + o.id + '" aria-pressed="' + (ae.opt === o.id) + '" title="' + esc(o.about) + '">' + coverIcon(o.cover, '') + '<span>' + esc(o.name) + '</span></button>').join('') + '</div>'
        + '<label class="vh" for="aesay">' + Hx('SayWhatToDoInYourOwnWords296v', "What to do, in your own words") + '</label><textarea class="field" id="aesay" rows="3" maxlength="' + d0.most.say + '" placeholder="' + (d0.options.length ? Hx('SayOrSayWhatToDoWithThisNoteInYourOwnWords6rcm', "Or say what to do with this note, in your own words") : Hx('SaySayWhatToDoWithThisNoteInYourOwnWords97tl', "Say what to do with this note, in your own words")) + '">' + esc(ae.say) + '</textarea>'
        + (d0.connected ? fl('aeto', Tx('SayWrittenBy', "Written by"), agModel(ae.to, d0.choices, 'id="aeto" aria-label="' + Hx('SayTheModelThatWrites', "The model that writes") + '"'), Hx('SayOneQuestionToItPaidWithYourOwnKeyWhatItTakes8p67', "One question to it, paid with your own key. What it takes is written on the draft it makes."))
          : '<p class="hint">' + Hx('SayItWritesOnceYouHaveConnectedAnAIModelWithYou0wn9', "It writes once you have connected an AI model with your own key in {}.", '<a href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</p>')
        + foot('data-aego', Hx('SayWriteANewVersion', "Write a new version"));
    const d = dialog(aeTitle(), aeCover(), body, {});
    d.classList.add('wide', 'aedlg');
    return d;
  }
  async function aiEditOpen(tag, entry) {
    Object.assign(ae, { tag, entry, data: null, opt: 0, say: '', to: '', busy: '', said: '', made: null });
    const d = dialog(aeTitle(), aeCover(), '<p class="say dim">' + Hx('SayReading8m1r', "Reading #{}…", esc(tag)) + '</p>' + dlgEnd(''), {});
    d.addEventListener('close', () => { d.classList.remove('wide', 'aedlg'); ae.data = null; ae.made = null; }, { once: true });      // the next window opens at its own width
    const r = await post('/api/aiedit', { do: 'open', post: tag }).catch(e => ({ ok: false, error: e.message }));
    if (!d.open || ae.tag !== tag) return;
    if (!r || !r.ok) { const say = d.querySelector('.say'); if (say) say.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    ae.data = r; aeDraw();
    const first = d.querySelector('.aeopt, #aesay'); if (first) first.focus();
  }
  const aeKeep = () => { const s = $('aesay'), t = $('aeto'), v = $('aetext'); if (s) ae.say = s.value; if (t) ae.to = t.value; if (v && ae.made) ae.made.text = v.value; };
  document.addEventListener('click', async e => {
    const d = e.target.closest('#dlg.aedlg'); if (!d || !ae.data || ae.busy) return;
    const opt = e.target.closest('[data-aeopt]');
    if (opt) { aeKeep(); const id = Number(opt.dataset.aeopt); ae.opt = ae.opt === id ? 0 : id; ae.said = ''; aeDraw(); const b = d.querySelector('[data-aeopt="' + id + '"]'); if (b) b.focus(); return; }
    if (e.target.closest('[data-aeback]')) { aeKeep(); ae.made = null; ae.said = ''; aeDraw(); return; }      // (its draft stays, as what was asked and what it took)
    if (e.target.closest('[data-aego]')) {
      aeKeep(); const o = ae.data.options.find(x => x.id === ae.opt), tag = ae.tag;
      if (!o && ae.say.trim().length < 3) { ae.said = Tx('SayChooseWhatToDoWithTheNoteOrSayItInYourOwnWor110n', "Choose what to do with the note, or say it in your own words"); aeDraw(); return; }
      ae.said = ''; ae.busy = Tx('SayWritingANewVersionOf01s5', "Writing a new version of #{}…", tag); aeDraw();
      const r = await post('/api/aiedit', { do: 'make', post: tag, option: ae.opt || undefined, say: ae.say, to: ae.to }).catch(() => null);
      if (!d.open || ae.tag !== tag) return;
      ae.busy = '';
      if (!r || !r.ok) { ae.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); aeDraw(); return; }
      ae.made = { text: r.text, draft: r.draft, by: r.by, reply: r.reply, line: r.line }; aeDraw();
      const v = $('aetext'); if (v) { v.focus(); v.setSelectionRange(0, 0); v.scrollTop = 0; }
      return;
    }
    if (e.target.closest('[data-aepub]')) {
      aeKeep(); const m = ae.made, words = String(m.text || '').replace(/\s+$/, ''), tag = ae.tag;
      if (words.trim().length < 2) { ae.said = Tx('SayThereIsNothingToPublishYet', "There is nothing to publish yet"); aeDraw(); return; }
      ae.said = ''; ae.busy = Tx('SayPublishingYourReply1n4i', "Publishing your reply…"); aeDraw();
      // the reply as any reply is written: its words, the line that says what it is, and the post it answers
      const r = await post('/api/posts', { text: words + '\n' + m.line + '\n' + replyMark() + m.reply }).catch(() => null);
      if (!d.open || ae.tag !== tag) return;
      ae.busy = '';
      if (!r || !r.ok) { ae.said = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); aeDraw(); return; }
      d.dataset.dirty = ''; d.close();
      toast(Tx('SayPublishedAsYourReplyTo2k92', "Published as your reply to #{}", tag), '/' + r.hashtag, '#' + r.hashtag);
      render();
    }
  });
