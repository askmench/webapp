  /* Your Stay (apps/7966811.js): the page of one guest, opened by a link that is theirs alone (/yourstay#<stay>.<word>), with no account and no menu around it (body.bare, page/shell.js). What stands after # is handed
     to the server with each question, and to nobody else. The page is read again by itself only while an answer is still to come: what somebody is typing is never taken from under them. */
  const ys = { r: null, text: '', busy: false, timer: 0 }, ysAt = () => (/^#(S[0-9a-f]{14})\.([A-Za-z0-9_-]{43})$/.exec(location.hash) || []).slice(1);
  const ysPost = more => post('/api/yourstay', { stay: ysAt()[0], word: ysAt()[1], ...more }).catch(() => null);
  const ysDay = d => { const [y, m, dd] = String(d).split('-').map(Number); return new Date(y, m - 1, dd).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }); };
  const ysText = v => esc(v).replace(/(^|\s)(https?:\/\/[^\s<]+)/g, (all, lead, url) => lead + '<a href="' + url + '" rel="noopener noreferrer nofollow" target="_blank">' + url.replace(/^https?:\/\//, '') + '</a>');      // (an address in it can be pressed)
  const ysValue = v => (/^\d{4}-\d\d-\d\d$/.test(v) ? esc(ysDay(v)) : ysText(v));
  // what is known, a line for each thing; one with much to say opens when it is pressed
  const ysFacts = list => list.map(([name, value]) => (value.length > 220 || value.split('\n').length > 4 ? '<details><summary>' + esc(name) + '</summary><p>' + ysText(value) + '</p></details>' : '<div class="ysfact"><b>' + esc(name) + '</b><p>' + ysValue(value) + '</p></div>')).join('');
  const ysPart = (title, inside) => inside ? '<section><h2>' + title + '</h2>' + inside + '</section>' : '';
  const ysTalk = r => r.talk.map(t => '<div class="ysmsg"><p class="ysq">' + ysText(t.asked) + '</p>' + (t.answer ? '<p class="ysa">' + ysText(t.answer) + '</p>' : '<p class="yswait">' + (t.waits ? Hx('SayAnswersHereYouCanCloseThisPageAndComeBack2r3x', "{} answers here. You can close this page and come back.", esc(r.space.name)) : Hx('SayWritesToYouWhereYouBooked97rq', "{} writes to you where you booked.", esc(r.space.name))) + '</p>') + '</div>').join('');
  views.yourstay = async () => {
    const r = ysAt().length ? await ysPost() : null, alone = inside => '<div class="ys"><div class="ysover">' + inside + '</div></div>'; ys.r = r && r.ok && !r.loading ? r : null; document.title = W('YourStay') + ' | ' + SITE.name;
    if (r && r.ok && r.loading) { setTimeout(() => { if (route()[0] === 'yourstay') render(); }, 2500); return alone('<p>' + Hx('SayYourStayIsBeingOpened5tmw', "Your stay is being opened…") + '</p>'); }
    if (!ys.r) return alone('<h1>' + esc(W('YourStay')) + '</h1><p>' + esc((r && r.error) || (ysAt().length ? Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again") : Tx('SayThisPageOpensByTheLinkWhoeverYouBookedWithSe14mg', "This page opens by the link whoever you booked with sent you."))) + '</p>');
    document.title = r.home + ' | ' + r.space.name; ysSoon();
    const way = r.near.length ? '<div class="ysin">' + ysFacts(r.near) + '</div>' : r.opens ? '<p>' + Hx('SayHowToGetInStandsHereFrom2rcy', "How to get in stands here from {}.", '<b>' + esc(ysDay(r.opens)) + '</b>') + '</p>' : '';
    return '<div class="ys"><header>' + avatar({ cover: r.space.cover, name: r.space.name }, 's') + '<span>' + esc(r.space.name) + '</span></header>'
      + '<h1>' + esc(r.home) + '</h1><p class="yswhen"><b>' + esc(ysDay(r.in)) + '</b> → <b>' + esc(ysDay(r.out)) + '</b><small>' + (r.nights === 1 ? Hx('Say1Night2e98', "1 night") : Hx('SayNights2p49', "{} nights", n(r.nights))) + '</small></p>'
      + '<p class="yshi">' + (r.guest ? Hx('SayWelcome3dni', "Welcome, {}.", esc(r.guest)) : Hx('SayWelcome1c13', "Welcome.")) + ' ' + Hx('SayWhoeverHasTheAddressOfThisPageSeesWhatYouSee4yri', "Whoever has the address of this page sees what you see, so keep it to yourself.") + '</p>'
      + ysPart(Hx('SayGettingIn', "Getting in"), way)
      + (r.asks || r.talk.length ? '<section><h2>' + Hx('SayAskAboutYourStay', "Ask about your stay") + '</h2><div id="ystalk">' + ysTalk(r) + '</div>' + (r.asks ? '<form id="ysform" novalidate><textarea class="field" id="ystext" rows="2" maxlength="4000" aria-label="' + Hx('SayYourQuestion', "Your question") + '" placeholder="' + Hx('SayWhereCanIParkWhatTimeIsCheckOut17w8', "Where can I park? What time is check-out?") + '">' + esc(ys.text) + '</textarea><button class="btn" id="ysgo">' + Hx('SayAsk', "Ask") + '</button><p class="ysnote" id="ysnote" role="status">' + Hx('SayGenieAnAIAssistantReadsItFirst23xf', "{Genie}, an AI assistant, reads it first.") + '</p></form>' : '') + '</section>' : '')
      + ysPart(Hx('SayYourReservation', "Your {reservation}"), ysFacts(r.stay)) + ysPart(Hx('SayTheHome', "The home"), ysFacts(r.house)) + '</div>';
  };
  // while an answer is still to come, the page looks for it now and then, as long as it is the one in front
  function ysSoon() {
    clearTimeout(ys.timer); if (!ys.r || !ys.r.talk.some(t => t.waits)) return;
    ys.timer = setTimeout(async () => { if (route()[0] !== 'yourstay') return; const r = document.hidden || ys.busy ? null : await ysPost(); if (r && r.ok && r.talk) ysDraw(r.talk); ysSoon(); }, 20000);
  }
  const ysDraw = talk => { if (JSON.stringify(talk) === JSON.stringify(ys.r.talk)) return; ys.r.talk = talk; const at = $('ystalk'); if (at) at.innerHTML = ysTalk(ys.r); };
  async function ysAsk() {
    const t = $('ystext'), note = $('ysnote'), go = $('ysgo'); if (!t || ys.busy) return; ys.text = t.value; if (ys.text.trim().length < 2) return t.focus();
    ys.busy = true; go.disabled = true; note.className = 'ysnote'; note.textContent = Tx('SayReadingYourQuestion8nbh', "Reading your question…");
    const r = await ysPost({ text: ys.text }); ys.busy = false; go.disabled = false; if (!$('ysnote')) return;
    if (!r || !r.ok) { note.className = 'ysnote bad'; note.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    ys.text = t.value = ''; note.textContent = ''; ysDraw(r.talk); ysSoon(); const last = $('ystalk').lastElementChild; if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  document.addEventListener('submit', e => { if (e.target.id === 'ysform') { e.preventDefault(); ysAsk(); } });
  document.addEventListener('keydown', e => { if (e.target.id === 'ystext' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ysAsk(); } });
  addEventListener('hashchange', () => { if (route()[0] === 'yourstay') render(); });      // another link pasted while the page was open: a browser loads nothing for it

  // ---- in the window of a reservation, for whoever looks after it ----
  async function ysBox(stay) {
    const r = await ask('/api/yourstay?stay=' + encodeURIComponent(stay)).catch(() => null), box = $('ysbox'); if (!box || box.dataset.ysbox !== stay || !r || !r.ok || r.none || r.loading) return;
    const to = r.link ? location.origin + urlOf('yourstay') + r.link : '';
    box.innerHTML = !r.on ? (r.runs ? '<h3>' + pic('YourStay') + ' ' + Hx('SayAPageForThisGuest', "A page for this {guest}") + '</h3><p class="hint">' + Hx('SayTheGuestsOfCanEachHaveAPageOfTheirOwnStayOpe8d56', "The {guests} of {} can each have a page of their own stay, opened by a private link. Turn that on in {Genie AI}, under How it works.", esc(r.space)) + ' <a href="' + esc(urlOf('genieai')) + '">' + Hx('SayOpenIt', "Open it") + '</a></p>' : '')
      : '<h3>' + pic('YourStay') + ' ' + Hx('SayThePageOfThisGuest', "The page of this {guest}") + '</h3><p class="hint">' + Hx('SayTheirStayHowToGetInShortlyBeforeItAndGenieAI0ksf', "Their stay, how to get in shortly before it, and {Genie AI} to ask. Whoever has the link sees it, until {}: send it to nobody but them.", esc(pfDay(r.until, true))) + '</p>'
        + '<p class="pfbtns"><button type="button" class="btn small" data-yscopy="' + esc(to) + '">' + icon('copy') + '<span>' + Hx('SayCopyTheLink', "Copy the link") + '</span></button><a class="btn small line" href="' + esc(to) + '" target="_blank" rel="noopener">' + icon('arrow-up-right-from-square') + '<span>' + Hx('SaySeeItAsTheyDo', "See it as they do") + '</span></a>' + (r.runs ? '<button type="button" class="btn small line" data-ysnew="' + esc(stay) + '">' + icon('rotate') + '<span>' + Hx('SayNewLink', "New link") + '</span></button>' : '') + '</p>';
    box.hidden = !box.innerHTML;
  }
  document.addEventListener('click', async e => {
    const copy = e.target.closest('[data-yscopy]'), anew = e.target.closest('[data-ysnew]'); if (copy) return copyText(copy.dataset.yscopy); if (!anew) return;
    if (!(await sure(Tx('SayMakeANewLink7wr6', "Make a new link?"), Tx('SayNewLink', "New link"), Tx('SayTheLinkThatWasGivenOutStopsWorkingAtOnceSend7mpu', "The link that was given out stops working at once. Send the {guest} the new one.")))) return;
    const r = await post('/api/yourstay/set', { do: 'link', stay: anew.dataset.ysnew, confirmed: true }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    toast(Tx('SayTheOneBeforeOpensNothingAnyMore', "The one before opens nothing any more")); ysBox(anew.dataset.ysnew);
  });
  // ---- under How it works of Genie AI (apps/7704294.page.js): whether the guests of a space have pages ----
  async function ysTurn(box) {
    const on = box.checked; if (!on && !(await sure(Tx('SayCloseThePageOfEveryGuest4yf4', "Close the page of every {guest}?"), Tx('SayClose', "Close"), Tx('SayEveryLinkThatWasGivenOutStopsWorkingTurnThis1s9l', "Every link that was given out stops working. Turn this on again, and they work again.")))) { box.checked = true; return; }
    box.disabled = true; const r = await post('/api/yourstay/set', { do: 'pages', space: box.dataset.yson, on, confirmed: !on }).catch(() => null); box.disabled = false;
    if (!r || !r.ok) { box.checked = !on; return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); } toast(on ? Tx('SayEachGuestHasAPageNowItsLinkStandsInTheWindow40x1', "Each {guest} has a page now. Its link stands in the window of their {reservation}") : Tx('SayThePagesAreClosed', "The pages are closed"));
  }
  document.addEventListener('change', e => { const box = e.target.closest && e.target.closest('[data-yson]'); if (box) ysTurn(box); });
