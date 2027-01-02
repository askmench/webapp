  // https://mench.com/@3541686 Messages
  /* ---------- the answer that is there already (apps/3467924.before.js) ----------
     A question to an AI model is looked for among all that was asked before, as it is sent. Where the same was asked and answered, it comes back into the box, and over the box stands that answer with its day. Take it, and the conversation opens on it with
     nothing sent; ask anew, and the question goes as it is. It is asked behind the press: the message stands in the conversation at once, and waits for it no longer than a moment, or until the page is left. */
  const askedAt = { key: '', text: '', r: null, sure: '' };      // the conversation, the words, and what was answered to them; sure: words that are to go whatever was answered before
  const askedBox = () => { setTimeout(askedDraw); return '<div class="ask chatasked" id="chatasked" data-own hidden></div>'; };
  const askedWords = s => String(s || '').replace(/\s+/g, ' ').trim();
  /** What a question waits for before it goes: a promise of '' where nothing is there, or of why it does not go. Nothing, where nobody but people read it, or where it is to go whatever was answered before */
  const askedFirst = (key, text, words) => { const sure = askedAt.sure === askedWords(text); askedAt.sure = ''; return sure || !$('chatgoes') ? undefined : askedLook(key, text, words); };
  async function askedLook(key, text, words) {
    const r = await Promise.race([post('/api/ai/before', { text: words }).catch(() => null), new Promise(go => { setTimeout(go, 1500); addEventListener('pagehide', go, { once: true }); })]); if (!r || !r.before) return '';
    Object.assign(askedAt, { key, text, r: r.before }); return Tx('SayThatWasAnsweredBefore', "That was answered before");
  }
  function askedDraw() {
    const at = $('chatasked'), b = askedAt.r, box = $('chatbox'); if (!at) return; at.hidden = !b || low(askedAt.key) !== low(chatState.key) || !box || askedWords(box.value) !== askedWords(askedAt.text); if (at.hidden) { at.innerHTML = ''; return; }
    const other = askedWords(b.asked.text).toLowerCase() !== askedWords(standsFor(askedAt.text)).toLowerCase(), said = b.text.split('\n'), title = said.shift();
    at.innerHTML = '<div class="aq">' + avatar(b.by, 's') + '<p>' + answeredSays(b) + '</p></div>' + (other ? '<p class="am">“' + esc(b.asked.text) + '”</p>' : '') + '<div class="askedtext"><b>' + esc(title) + '</b>' + (said.length ? '<p>' + esc(said.join('\n')) + '</p>' : '') + '</div>'
      + '<div class="abtn"><button type="button" class="btn small" data-askedtake>' + Hx('SayTakeThisAnswer40se', "Take This Answer") + '</button><button type="button" class="btn small line" data-askedanew>' + Hx('SayAskAnew98z0', "Ask Anew") + '</button></div>';
    if (chatState.bottom) chatToEnd();
  }
  const askedGone = () => { Object.assign(askedAt, { key: '', text: '', r: null }); askedDraw(); };
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('#chatasked [data-askedtake], #chatasked [data-askedanew]'), b = askedAt.r, box = $('chatbox'); if (!t || !b || !box) return; const key = chatState.key;
    if (t.dataset.askedanew !== undefined) { askedAt.sure = askedWords(box.value); askedGone(); return box.form.requestSubmit(); }
    box.value = ''; begunSent(key); askedGone(); chatGrow(box); if (!b.talk) return go('/' + b.tag);
    chatState.found = b.tag; if (!foundShow()) go(chatHref(b.talk.join('+')) + '?before=' + (b.id + 1));      // (further up than what is shown of it, or said to another: that talk, as it was up to there)
  });
  document.addEventListener('input', e => { if (e.target.id === 'chatbox' && askedAt.r) askedDraw(); });      // (other words are another question)
