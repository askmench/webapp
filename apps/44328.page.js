  /* ---------- focus: walking a tree with nothing else on the screen ----------
     Start on a post that leads somewhere opens this. The whole tree is read once, with its pictures, so every step after
     that is already here: one post fills the screen, a swipe up (or ↓, or the button) goes on, a swipe down goes back.
     A post that asks something is answered where it stands. The way through follows the answers: a choice leads to what
     was picked, and what the other posts lead to waits its turn, in the author's order. A member's steps and answers are
     written to the ledger as they go (see apps/44328.js); at the end the reader is back on the page they started from.
     It is a way of reading, not a page: it has no address of its own. */
  const fx = { box: null, data: null, path: [], ans: {}, sent: {}, saving: Promise.resolve(), failed: '', moving: false, done: false, wheelAt: 0, y0: null, bill: null };
  const fxCur = () => fx.path[fx.path.length - 1];
  const fxPost = tag => fx.data.posts[tag];
  const fxAns = tag => fx.ans[tag] || (fx.ans[tag] = { picks: [], value: '', vals: {}, file: '', drawn: '', mode: 'type', agree: false });
  const fxChoice = p => !!p.options && p.options.length > 0;
  const fxTyped = p => ['text', 'number', 'date', 'url'].includes(p.input);
  /* A post of several forms (Shervin, 13 December 2026, 1:28 pm): "the same post can be a starting post ... but it could also
     collect text, and it could collect a URL. If all of those options are selected, the user would only complete that form
     when they submit all those answers together." Such a post says every form it asks in `inputs`; each is answered on
     the one slide and they go to the ledger in one step, kept together in the value of that step (answers.js). */
  const FX_WRITTEN = ['text', 'date', 'number', 'url'];
  const fxKinds = p => p.inputs && p.inputs.length ? p.inputs : p.input ? [p.input] : [];
  const fxMulti = p => fxKinds(p).length > 1;
  const fxPickKind = p => p.pick || (p.input === 'single' || p.input === 'multi' ? p.input : '');
  const fxSigned = a => !!a.value.trim() && a.agree && (a.mode !== 'draw' || !!a.drawn);
  // each thing a post of several forms asks, with whether it has been given
  const fxParts = p => { const a = fxAns(p.hashtag); return fxKinds(p).filter(k => !(k === 'single' || k === 'multi') || fxChoice(p)).map(k => ({ kind: k,
    given: k === 'single' || k === 'multi' ? a.picks.length > 0 : k === 'file' ? !!a.file : k === 'sign' ? fxSigned(a) : !!String(a.vals[k] || '').trim() })); };
  const fxAnswered = p => { const a = fxAns(p.hashtag); if (fxMulti(p)) return fxParts(p).every(x => x.given);
    return fxChoice(p) ? a.picks.length > 0 : p.input === 'file' ? !!a.file : p.input === 'sign' ? fxSigned(a) : fxTyped(p) ? !!a.value.trim() : true; };
  // what a step sends to the ledger: the picks, the words, the file, or the signature (the full name, the drawing where there is one, the terms agreed to)
  const fxBody = tag => { const p = fxPost(tag), a = fxAns(tag), kinds = fxKinds(p), sign = kinds.includes('sign');
    if (fxMulti(p)) { const values = {}; for (const k of kinds) if (FX_WRITTEN.includes(k)) values[k] = String(a.vals[k] || '');
      return { root: fx.data.root, post: tag, picks: fxChoice(p) ? a.picks : undefined, values, value: sign ? a.value : undefined, file: kinds.includes('file') ? a.file : undefined, drawn: sign ? (a.mode === 'draw' ? a.drawn : '') : undefined, agree: sign ? !!a.agree : undefined }; }
    return { root: fx.data.root, post: tag, picks: fxChoice(p) ? a.picks : undefined, value: fxTyped(p) || sign ? a.value : undefined, file: p.input === 'file' ? a.file : undefined, drawn: sign ? (a.mode === 'draw' ? a.drawn : '') : undefined, agree: sign ? !!a.agree : undefined }; };
  // why the reader cannot go on from here, or '' when they can
  function fxHeld(p) {
    if (p.pay) return Tx('SayThisStepTakesAPaymentAndPaymentsAreNotConnec8k98', "This step takes a payment, and payments are not connected yet.");
    if (fxAnswered(p)) return '';
    if (fxMulti(p)) {                                         // several things asked: all of them, or (where the step may be passed) none
      const parts = fxParts(p), any = parts.some(x => x.given), must = p.required || parts.some(x => x.kind === 'single' || x.kind === 'sign');
      if (!any && !must) return '';
      if (!fx.data.signed && parts.some(x => x.kind !== 'single' && x.kind !== 'multi')) return Tx('SaySignInToAnswerThisStep', "Sign in to answer this step");
      const names = { single: Tx('SayAChoice9jyv', "a choice"), multi: Tx('SayAChoice9jyv', "a choice"), file: Tx('SayAPhotoOrAVideo5d0s', "a photo or a video"), sign: Tx('SayYourSignature40c8', "your signature"), text: Tx('SayYourAnswerInWords8kad', "your answer in words"), date: Tx('SayADate8qf0', "a date"), number: Tx('SayANumber5ci0', "a number"), url: Tx('SayAWebAddress6v3w', "a web address") };
      return Tx('SayThisStepAsksForAllOfItsAnswersTogetherStillM5wgp', "This step asks for all of its answers together. Still missing: {}", parts.filter(x => !x.given).map(x => names[x.kind]).join(', '));
    }
    if (p.input === 'single') return Tx('SayPickOneToGoOn', "Pick one to go on");
    if (p.input === 'sign') { const a = fxAns(p.hashtag); return !fx.data.signed ? Tx('SaySignInToSignThis', "Sign in to sign this") : !a.value.trim() ? Tx('SayWriteYourFullNameToSign', "Write your full name to sign") : a.mode === 'draw' && !a.drawn ? Tx('SayDrawYourSignatureInTheBoxOrWriteItInstead43jr', "Draw your signature in the box, or write it instead") : Tx('SayAgreeToTheTermsOfSigningToSign', "Agree to the terms of signing to sign"); }
    if (!p.required) return '';
    return !fx.data.signed && !fxChoice(p) ? Tx('SaySignInToAnswerThisStep', "Sign in to answer this step") : p.input === 'multi' ? Tx('SayPickAtLeastOneToGoOn', "Pick at least one to go on") : p.input === 'file' ? Tx('SayThisStepAsksForAPhotoOrAVideo', "This step asks for a photo or a video") : Tx('SayThisStepAsksForAnAnswer', "This step asks for an answer");
  }
  // where the way leads from a step: what was picked (or everything it leads to), then what was waiting, each post once
  function fxAfter(c) {
    const p = fxPost(c.tag), seen = new Set(fx.path.map(x => x.tag)), kids = fxChoice(p) ? p.next.filter(t => fxAns(c.tag).picks.includes(t)) : p.next;
    const line = [...kids, ...c.pending].filter((t, i, all) => fxPost(t) && !seen.has(t) && all.indexOf(t) === i);
    return line.length ? { tag: line[0], pending: line.slice(1) } : null;
  }
  // An answer that was picked and has nothing more to it (no text, no file, no question, nothing it leads to) was read in
  // full when it was picked: landing on it would be the same thing twice, so the walk passes through it without stopping.
  const fxEcho = tag => { const p = fxPost(tag); return !!p && !p.text.trim() && !(p.files || []).length && !p.input && !p.pay && !p.next.length && fx.path.some(x => fxChoice(fxPost(x.tag)) && fxAns(x.tag).picks.includes(tag)); };
  /* A signature (Shervin, 12 December 2026, 4:13 pm): a post that references @AgreementSign asks whoever walks through it to
     sign. The full name is written and shown as a signature, or the signature is drawn by hand in the box; either way the
     terms of signing are agreed to first. What is kept is the name and, for a drawn one, the strokes of the pen on a sheet
     of 600 by 200 (apps/7660434.js): no picture is made of it. */
  const SIG = { w: 600, h: 200, most: 4400, strokes: [], pen: null };
  const SIG_OK = /^(?:M\d{1,3} \d{1,3}(?:L\d{1,3} \d{1,3})*){1,200}$/;
  const sigParse = v => { const t = String(v || ''), at = t.indexOf('\n'), rest = at < 0 ? '' : t.slice(at + 1).trim(); return { name: (at < 0 ? t : t.slice(0, at)).trim(), drawn: SIG_OK.test(rest) ? rest : '' }; };
  const sigStrokes = path => (String(path || '').match(/M[^M]+/g) || []).map(st => (st.match(/\d{1,3} \d{1,3}/g) || []).map(x => x.split(' ').map(Number)));
  // the strokes as one line of pen moves, thinned until it fits what the ledger keeps
  const sigPath = strokes => { for (let gap = 2; gap < 40; gap += 2) {
    const out = strokes.slice(0, 200).map(st => { const keep = []; for (const pt of st) { const l = keep[keep.length - 1]; if (!l || Math.hypot(pt[0] - l[0], pt[1] - l[1]) >= gap || pt === st[st.length - 1]) keep.push(pt); } return keep.map((pt, i) => (i ? 'L' : 'M') + pt[0] + ' ' + pt[1]).join(''); }).join('');
    if (out.length <= SIG.most) return out; } return ''; };
  const sigPoints = path => (String(path || '').match(/\d{1,3} \d{1,3}/g) || []).length;
  // a signature as it is shown: the drawing, or the name in a hand
  const sigShow = (name, drawn, cls) => drawn && SIG_OK.test(drawn)
    ? '<svg class="agrsig drawn ' + (cls || '') + '" viewBox="0 0 ' + SIG.w + ' ' + SIG.h + '" role="img" aria-label="' + Hx('SayTheDrawnSignatureOf13a2', "The drawn signature of {}", esc(name)) + '"><path d="' + esc(drawn) + '" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<span class="agrsig hand ' + (cls || '') + '">' + esc(name) + '</span>';
  const sigPaint = () => { const c = fx.box && fx.box.querySelector('.fxslide:not(.out) #fxsigc'); if (!c) return; const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height); g.lineWidth = 3.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = getComputedStyle(c).color || '#111';
    for (const st of SIG.strokes) { if (!st.length) continue; g.beginPath(); g.moveTo(st[0][0], st[0][1]); if (st.length === 1) g.lineTo(st[0][0] + 0.1, st[0][1]); for (const pt of st.slice(1)) g.lineTo(pt[0], pt[1]); g.stroke(); } };
  function fxSign(p, a) {
    const blank = Tx('SayYourName', "Your name"), draw = a.mode === 'draw';
    SIG.strokes = sigStrokes(a.drawn); setTimeout(sigPaint, 0);
    return '<div class="fxsign"><p class="fxhow">' + esc(W('AgreementSign')) + ' <span class="fxmust">' + esc(W('Required')) + '</span></p>'
      + '<label class="fxfield"><span class="fxhow">' + Hx('SayYourFullName', "Your full name") + '</span><input id="fxv" type="text" maxlength="120" autocomplete="name" value="' + esc(a.value) + '"></label>'
      + '<div class="fxsigmode" role="group" aria-label="' + Hx('SayHowYouSign', "How you sign") + '"><button type="button" class="btn small line" data-fx="sigtype" aria-pressed="' + !draw + '">' + icon('keyboard') + ' ' + Hx('SayWriteIt', "Write it") + '</button><button type="button" class="btn small line" data-fx="sigdraw" aria-pressed="' + draw + '">' + icon('pen') + ' ' + Hx('SayDrawIt', "Draw it") + '</button></div>'
      + '<div class="fxsigbox write" id="fxsigtb"' + (draw ? ' hidden' : '') + '><span class="agrsig hand" id="fxsigt" data-blank="' + esc(blank) + '">' + esc(a.value.trim() || blank) + '</span></div>'
      + '<div class="fxsigbox draw" id="fxsigdb"' + (draw ? '' : ' hidden') + '><canvas id="fxsigc" width="' + SIG.w + '" height="' + SIG.h + '" aria-label="' + Hx('SayDrawYourSignatureHere', "Draw your signature here") + '"></canvas><span class="fxsighint dim">' + Hx('SayDrawYourSignatureHere', "Draw your signature here") + '</span><button type="button" class="btn small line" data-fx="sigclear">' + Hx('SayClear', "Clear") + '</button></div>'
      + '<details class="fxterms"><summary>' + Hx('SayTheTermsOfSigning', "The terms of signing") + '</summary><p>' + Hx('SayBySigningYouAgreeThatTheNameYouWriteOrTheSig65z9', "By signing you agree that the name you write or the signature you draw here is your electronic signature and stands for your handwritten one; that you have read this post and agree to what it says; that you sign as yourself, with the account you are signed in to; and that your name, your signature and the time you signed are kept on the Mench ledger, where the author of this post and its administrators can read them. They, or you, can take the signature back later, which is recorded too.") + '</p></details>'
      + '<label class="fxagree"><input type="checkbox" id="fxagree"' + (a.agree ? ' checked' : '') + '><span>' + Hx('SayIHaveReadThisPostAndIAgreeToTheTermsOfSignin9o5v', "I have read this post and I agree to the terms of signing") + '</span></label></div>';
  }
  function fxSigDoes(does) {
    const c = fxCur(), a = fxAns(c.tag), s = fx.box.querySelector('.fxslide:not(.out)'); if (!s || fxPost(c.tag).input !== 'sign') return;
    if (does === 'sigclear') { SIG.strokes = []; a.drawn = ''; sigPaint(); }
    else { a.mode = does === 'sigdraw' ? 'draw' : 'type'; s.querySelector('#fxsigtb').hidden = a.mode === 'draw'; s.querySelector('#fxsigdb').hidden = a.mode !== 'draw';
      s.querySelector('[data-fx=sigtype]').setAttribute('aria-pressed', String(a.mode !== 'draw')); s.querySelector('[data-fx=sigdraw]').setAttribute('aria-pressed', String(a.mode === 'draw')); if (a.mode === 'draw') sigPaint(); }
    const h = s.querySelector('.fxsighint'); if (h) h.hidden = SIG.strokes.length > 0;
    fx.failed = ''; fxFoot();
  }
  // drawing in the box: the pen's way is kept as whole numbers on the sheet, whatever size the box is drawn at
  function sigPad(d) {
    const at = (c, e) => { const r = c.getBoundingClientRect(); return [Math.max(0, Math.min(SIG.w, Math.round((e.clientX - r.left) * SIG.w / r.width))), Math.max(0, Math.min(SIG.h, Math.round((e.clientY - r.top) * SIG.h / r.height)))]; };
    const end = e => { if (!SIG.pen) return; SIG.pen = null; const a = fxAns(fxCur().tag), path = sigPath(SIG.strokes); a.drawn = sigPoints(path) >= 8 ? path : ''; fx.failed = ''; fxFoot(); };
    d.addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('#fxsigc'); if (!c || !fx.data || (e.button && e.pointerType === 'mouse')) return;
      e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) { /* drawn all the same */ } if (SIG.strokes.length >= 200) return; SIG.pen = [at(c, e)]; SIG.strokes.push(SIG.pen); const h = d.querySelector('.fxslide:not(.out) .fxsighint'); if (h) h.hidden = true; sigPaint(); });
    d.addEventListener('pointermove', e => { if (!SIG.pen) return; const c = d.querySelector('.fxslide:not(.out) #fxsigc'); if (!c) return; const pt = at(c, e), l = SIG.pen[SIG.pen.length - 1]; if (pt[0] !== l[0] || pt[1] !== l[1]) { SIG.pen.push(pt); sigPaint(); } });
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
  }
  function fxSlide(p) {
    const body = rich(p.text, p.known, p.files, true), a = fxAns(p.hashtag), signed = fx.data.signed, must = p.required ? ' <span class="fxmust">' + esc(W('Required')) + '</span>' : '';
    const login = '<p class="fxnote">' + icon('lock') + '<span><a href="' + urlOf('login') + '">' + esc(W('login')) + '</a> ' + Hx('SayToAnswerThisStep68ko', "to answer this step.") + (p.required ? '' : ' ' + Hx('SayYouCanPassIt8zm3', "You can pass it.")) + '</span></p>';
    const several = fxMulti(p), mark = several ? '' : must, pk = fxPickKind(p);
    // each thing a post can ask, drawn the same whether it asks one of them or several
    const opts = () => '<div class="fxopts" role="group" aria-label="' + (pk === 'single' ? Hx('SayPickOne', "Pick one") : Hx('SayPickAnyThatApply', "Pick any that apply")) + '"><p class="fxhow">' + (pk === 'single' ? Hx('SayPickOne', "Pick one") : Hx('SayPickAnyThatApply', "Pick any that apply")) + mark + '</p>'
      + p.options.map((o, i) => '<button type="button" class="fxopt" data-pick="' + esc(o.hashtag) + '" aria-pressed="' + a.picks.includes(o.hashtag) + '">' + (i < 9 ? '<kbd>' + (i + 1) + '</kbd>' : '<kbd></kbd>') + '<span>' + esc(o.title) + '</span>' + icon('check') + '</button>').join('') + '</div>';
    const file = () => '<div class="fxfile"><p class="fxhow">' + esc(W('FileUpload')) + mark + '</p><button type="button" class="btn line" data-fx="file">' + icon('image') + Hx('SayChooseAPhotoOrAVideo', "Choose a photo or a video") + '</button><input type="file" id="fxup" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" hidden>'
      + '<p class="fxfiled" id="fxfiled"' + (a.file ? '' : ' hidden') + '>' + icon('check') + '<span>' + (a.file ? Hx('SaySent90d1', "Sent: @{}", esc(a.file)) : '') + '</span></p></div>';
    // (one written answer is the field #fxv; among several each is told apart by its kind)
    const typed = k => { const v = several ? String(a.vals[k] || '') : a.value, id = several ? 'data-fxk="' + k + '"' : 'id="fxv"';
      return '<label class="fxfield"><span class="fxhow">' + ({ text: Tx('SayYourAnswer', "Your answer"), number: Tx('SayANumber', "A number"), date: Tx('SayADate', "A date"), url: Tx('SayAWebAddress', "A web address") })[k] + mark + '</span>'
        + (k === 'text' ? '<textarea ' + id + ' rows="' + (several ? 3 : 4) + '" maxlength="5000">' + esc(v) + '</textarea>'
          : '<input ' + id + ' ' + (k === 'number' ? 'type="text" inputmode="decimal"' : k === 'date' ? 'type="date"' : 'type="url" placeholder="https://"') + ' value="' + esc(v) + '">') + '</label>'; };
    let ask = '';
    if (p.pay) ask = '<p class="fxnote">' + icon('lock') + '<span>' + Hx('SayThisStepTakesAPaymentAndPaymentsAreNotConnec8k98', "This step takes a payment, and payments are not connected yet.") + '</span></p>';
    else if (several) {                                       // everything it asks, in the order the post names it, answered together
      const kinds = fxKinds(p), mine = kinds.filter(k => !(k === 'single' || k === 'multi'));
      ask = '<div class="fxmany"><p class="fxhow fxall">' + Hx('SayThisStepAsksForThingsAnswerThemAllToGoOn4jja', "This step asks for {} things. Answer them all to go on.", String(kinds.filter(k => !(k === 'single' || k === 'multi') || fxChoice(p)).length)) + must + '</p>'
        + kinds.map(k => k === 'single' || k === 'multi' ? (fxChoice(p) ? opts() : '') : !signed ? '' : k === 'file' ? file() : k === 'sign' ? fxSign(p, a) : typed(k)).join('')
        + (!signed && mine.length ? login : '') + '</div>';
    }
    else if (fxChoice(p)) ask = opts();
    else if (p.input === 'file') ask = !signed ? login : file();
    else if (p.input === 'sign') ask = !signed ? login : fxSign(p, a);
    else if (fxTyped(p)) ask = !signed ? login : typed(p.input);
    // the post that starts the part of a tree an invoice is made from (Shervin, 12 December): said before anything is picked
    const bill = p.invoice ? '<p class="fxnote fxbill">' + icon('file-invoice') + '<span>' + (signed ? Hx('SayFromHereOnWhatYouChooseThatHasAPriceIsAddedU5f1p', "From here on, what you choose that has a price is added up. When you finish this part, PayPal emails you the invoice, at the address you sign in with.") : Hx('SayFromHereOnWhatYouChooseThatHasAPriceIsAddedU0b52', "From here on, what you choose that has a price is added up into a PayPal invoice. {} to get yours.", '<a href="' + urlOf('login') + '">' + esc(W('login')) + '</a>')) + '</span></p>' : '';
    const had = p.invoice && fx.had ? fx.had.find(v => v.post === p.hashtag) : null;
    const hadLine = p.invoice ? '<p class="fxkept fxbilled" data-fxhad="' + esc(p.hashtag) + '"' + (had ? '' : ' hidden') + '>' + (had ? fxHadSays(had) : '') + '</p>' : '';
    return '<div class="fxin"><h2 class="fxt">' + esc(p.title || '#' + p.hashtag) + '</h2><div class="text">' + body.html + '</div>' + mediaOf(p, body.media) + bill + hadLine + ask + '</div>';
  }
  // An invoice this member was sent on an earlier visit, as PayPal says it stands now (POST /api/invoices, asked once when the walk opens)
  const fxHadSays = v => {
    const st = String(v.status || ''), n = esc(v.number || ''), c = esc(v.currency || ''), t = esc(v.total || ''), settled = /^(PAID|MARKED_AS_PAID)$/.test(st), over = settled || st === 'CANCELLED' || /REFUND/.test(st);
    const says = settled ? Hx('SayYourInvoiceForIsPaid207h', "Your invoice {} for {} {} is paid.", n, c, t) : st === 'PARTIALLY_PAID' ? Hx('SayYourInvoiceForIsPartlyPaid260q', "Your invoice {} for {} {} is partly paid.", n, c, t)
      : st === 'CANCELLED' ? Hx('SayYourInvoiceForWasCancelled87um', "Your invoice {} for {} {} was cancelled.", n, c, t) : /REFUND/.test(st) ? Hx('SayYourInvoiceForWasRefunded23ng', "Your invoice {} for {} {} was refunded.", n, c, t)
      : Hx('SayYourInvoiceForWasSentAndIsNotPaidYet9dpz', "Your invoice {} for {} {} was sent and is not paid yet.", n, c, t);
    return says + (v.url && /^https:\/\//.test(v.url) ? ' <a class="u" href="' + esc(v.url) + '" target="_blank" rel="noopener">' + (over ? Hx('SayViewTheInvoice', "View the invoice") : Hx('SayViewAndPay', "View and pay")) + '</a>' : '');
  };
  // What the server said of an invoice after a step: sent (or already standing), held back and why, or nothing to bill.
  // Said at once, and kept for the last screen of the walk.
  const fxBillSays = v => v.sent ? Hx('SayYourInvoiceForWasEmailedToByPayPal3oni', "Your invoice {} for {} {} was emailed to {} by PayPal.", esc(v.sent.number || ''), esc(v.sent.currency), esc(v.sent.total), esc(v.to || ''))
    : v.stands ? (v.paid ? esc(v.paid) : Hx('SayYourInvoiceForStandsAsItWasSent372z', "Your invoice {} for {} {} stands as it was sent.", esc(v.stands.number || ''), esc(v.stands.currency), esc(v.stands.total)))
    : esc(v.held || v.nothing || '');
  const fxBillLink = v => { const u = (v.sent || v.stands || {}).url; return u && /^https:\/\//.test(u) ? ' <a class="u" href="' + esc(u) + '" target="_blank" rel="noopener">' + Hx('SayViewAndPay', "View and pay") + '</a>' : ''; };
  function fxBilled(v) {
    fx.bill = v;
    if (v.sent) { fx.had = null; for (const k of document.querySelectorAll('[data-fxhad]')) k.hidden = true; }      // the one read when the walk opened is not the last word any more
    const text = (v.sent ? Tx('SayYourInvoiceWasEmailedToYouByPayPal3l2t', "Your invoice was emailed to you by PayPal") : v.stands ? Tx('SayYourInvoiceStandsAsItWasSent', "Your invoice stands as it was sent") : v.held || v.nothing || '');
    if (text) toast(text);
    const k = document.getElementById('fxbill'); if (k) { k.innerHTML = fxBillSays(v) + fxBillLink(v); k.hidden = false; }
  }
  function fxFoot() {
    const box = fx.box, c = fxCur(), back = box.querySelector('[data-fx=back]'), next = box.querySelector('[data-fx=next]'), say = box.querySelector('.fxsay');
    if (fx.done) { back.hidden = true; next.disabled = false; next.textContent = Tx('SayDone', "Done"); say.textContent = fx.failed || ''; say.classList.toggle('bad', !!fx.failed); box.querySelector('.fxbar i').style.width = '100%'; box.querySelector('.fxn').textContent = ''; return; }
    const p = fxPost(c.tag), held = fxHeld(p), passing = !held && !!p.input && !fxAnswered(p);
    back.hidden = fx.path.length < 2; back.textContent = W('Back');
    next.disabled = !!held; next.textContent = p.input === 'sign' && fx.data.signed ? Tx('SaySign', "Sign") : passing ? W('Skip') : fx.path.length === 1 && !fx.data.started ? W('start') : W('NextStep');
    say.textContent = fx.failed || held; say.classList.toggle('bad', !!fx.failed);
    const to = fxAfter(c), all = fx.path.length + (to ? to.pending.length + 1 : c.pending.length);      // what is known to be left: a choice not yet made may add to it
    box.querySelector('.fxbar i').style.width = Math.round(100 * (fx.path.length - 1) / Math.max(1, all)) + '%';
    box.querySelector('.fxbar').setAttribute('aria-valuenow', String(fx.path.length));
    box.querySelector('.fxn').textContent = fx.path.length + ' / ' + Math.max(all, fx.path.length);
  }
  // put a slide on the stage; dir 1 comes up from below, -1 comes down from above, 0 is simply there
  function fxShow(html, dir) {
    const stage = fx.box.querySelector('.fxstage'), old = stage.querySelector('.fxslide:not(.out)'), el = document.createElement('article');
    el.className = 'fxslide'; el.tabIndex = -1; el.innerHTML = html;
    const calm = !dir || !old || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stage.querySelectorAll('.fxslide.out').forEach(x => x.remove());
    if (calm) { if (old) old.remove(); stage.appendChild(el); }
    else {
      fx.moving = true; el.classList.add(dir > 0 ? 'below' : 'above'); stage.appendChild(el); old.classList.add('out');
      requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove('below', 'above'); old.classList.add(dir > 0 ? 'above' : 'below'); }));
      setTimeout(() => { old.remove(); fx.moving = false; }, 300);
    }
    fxFoot();
    const typing = el.querySelector('#fxv, [data-fxk]');
    if (typing && window.matchMedia('(pointer: fine)').matches) setTimeout(() => typing.focus({ preventScroll: true }), calm ? 0 : 310); else el.focus({ preventScroll: true });
  }
  function fxSave(tag) {                                     // what the member left at a step, to the ledger, one after another and without making them wait
    if (!fx.data.signed) return;
    const body = fxBody(tag), key = JSON.stringify(body);
    if (fx.sent[tag] === key) return;
    fx.sent[tag] = key;
    fx.saving = fx.saving.then(async () => {
      let r = null; try { r = await post('/api/step', body); } catch (e) { /* said below */ }
      if (r && r.ok && r.agreement) fx.whole = true;
      if (!r || !r.ok) { delete fx.sent[tag]; fx.failed = (r && r.error) || Tx('SayAStepWasNotSavedCheckYourConnection0ozc', "A step was not saved. Check your connection"); } else { fx.failed = ''; fx.data.started = true; }
      if (r && r.ok && r.invoice) fxBilled(r.invoice);
      if (fx.box && fx.box.open) fxFoot();
    });
  }
  // what is written in each field of a step that asks several things, kept as it stands
  function fxTake() { if (!fx.box || !fx.data || fx.done) return; const a = fxAns(fxCur().tag); for (const el of fx.box.querySelectorAll('.fxslide:not(.out) [data-fxk]')) a.vals[el.dataset.fxk] = el.value; }
  function fxNext() {
    if (!fx.data) return;
    if (fx.done) return fxLeave();
    if (fx.moving) return;
    const c = fxCur(), p = fxPost(c.tag), v = fx.box.querySelector('.fxslide:not(.out) #fxv') || fx.box.querySelector('#fxv');
    if (v) fxAns(c.tag).value = v.value;
    fxTake();
    if (fxHeld(p)) return fxFoot();
    if (v && v.value.trim() && !v.checkValidity()) { fx.box.querySelector('.fxsay').textContent = p.input === 'url' ? Tx('SayThatIsNotAWebAddress', "That is not a web address") : Tx('SayThatIsNotA060n', "That is not a {}", p.input); return; }
    for (const el of fx.box.querySelectorAll('.fxslide:not(.out) [data-fxk]')) if (el.value.trim() && !el.checkValidity()) { fx.box.querySelector('.fxsay').textContent = el.dataset.fxk === 'url' ? Tx('SayThatIsNotAWebAddress', "That is not a web address") : Tx('SayThatIsNotA060n', "That is not a {}", el.dataset.fxk); el.focus(); return; }
    fxSave(c.tag);
    let to = fxAfter(c);
    while (to && fxEcho(to.tag)) { fx.path.push({ ...to, echo: true }); fxSave(to.tag); to = fxAfter(fxCur()); }
    if (!to) return fxEnd();
    fx.path.push(to); fxShow(fxSlide(fxPost(to.tag)), 1);
  }
  function fxBack() {
    if (fx.moving || !fx.data || fx.done || fx.path.length < 2) return;
    const v = fx.box.querySelector('#fxv'); if (v) fxAns(fxCur().tag).value = v.value;
    fxTake();
    fx.path.pop(); while (fx.path.length > 1 && fxCur().echo) fx.path.pop();
    fxShow(fxSlide(fxPost(fxCur().tag)), -1);
  }
  function fxEnd() {
    fx.done = true;
    const count = fx.path.filter(x => !x.echo).length, signed = fx.data.signed;
    fxShow('<div class="fxin fxdone"><span class="fxcheck">' + icon('check') + '</span><h2 class="fxt">' + esc(W('Youre100Done')) + '</h2><p class="dim">' + Hx('SayStartToEnd9o0w', "{}, start to end.", '' + count + (count === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts"))) + '</p>'
      + '<p class="fxkept fxbilled" id="fxbill"' + (fx.bill || (fx.had && fx.had.length) ? '' : ' hidden') + '>' + (fx.bill ? fxBillSays(fx.bill) + fxBillLink(fx.bill) : fx.had && fx.had.length ? fx.had.map(fxHadSays).join('<br>') : '') + '</p>'
      + '<p class="fxkept" id="fxkept">' + (signed ? Hx('SaySavingYourSteps9vuj', "Saving your steps…") : Hx('SayNothingWasKeptYouAreNotSignedInAndYourStepsA5u5m', "Nothing was kept: you are not signed in. {} and your steps and answers stay with you.", '<a href="' + urlOf('login') + '">' + (esc(W('login'))) + '</a>')) + '</p></div>', 1);
    if (signed) fx.saving.then(() => { const k = document.getElementById('fxkept'); if (k) k.textContent = fx.failed ? Tx('SayNotEverythingWasSaved35do', "Not everything was saved: {}", fx.failed) : Tx('SayYourStepsAndAnswersAreOnTheLedger26kl', "Your steps and answers are on the ledger.");
      if (k && fx.whole && !fx.failed) k.insertAdjacentHTML('beforeend', ' ' + Hx('SayYourAgreementIsCompleteItIsKeptInAndInYour2otk', "Your agreement is complete: it is kept in {} and in your {}.", '<a href="' + urlOf('agreements') + '">' + esc(W('Agreements')) + '</a>', '<a href="' + urlOf('drive') + '?tab=agreements">' + esc(W('Drive')) + '</a>')); if (fx.box && fx.box.open) fxFoot(); });
  }
  // leaving, at the end or before it: back on the page that was under it, read again so its numbers are current
  function fxLeave(href) {
    if (!fx.box || !fx.box.open) return;
    fx.box.close(); fx.box.querySelector('.fxstage').innerHTML = ''; fx.data = null;
    if (href) { if (history.state && history.state.fx) history.replaceState(null, '', href); else history.pushState(null, '', href); window.scrollTo(0, 0); return render(); }
    if (history.state && history.state.fx) history.back(); else render();
  }
  function fxBox() {
    if (fx.box) return fx.box;
    const d = document.createElement('dialog'); d.className = 'fx'; d.id = 'fx'; d.setAttribute('aria-label', 'One post at a time');
    d.innerHTML = '<header class="fxtop"><button type="button" class="fxx" data-fx="leave" aria-label="' + Hx('SayLeaveAndGoBackToThePage', "Leave and go back to the page") + '" title="' + Hx('SayLeave', "Leave") + '">' + icon('times') + '</button>'
      + '<div class="fxbar" role="progressbar" aria-label="' + Hx('SayHowFarThrough', "How far through") + '" aria-valuemin="1"><i></i></div><span class="fxn" aria-hidden="true"></span></header>'
      + '<div class="fxstage"></div>'
      + '<footer class="fxfoot"><button type="button" class="btn line" data-fx="back"></button><span class="fxsay" role="status" aria-live="polite"></span><button type="button" class="btn" data-fx="next"></button></footer>';
    document.body.appendChild(d); fx.box = d;
    d.addEventListener('cancel', e => { e.preventDefault(); fxLeave(); });           // Escape
    d.addEventListener('click', async e => {
      const a = e.target.closest('a[href]');
      if (a && !a.closest('.media')) { const href = a.getAttribute('href'); if (href.startsWith('/') && !a.target) { e.preventDefault(); fxLeave(href); } return; }
      const b = e.target.closest('[data-fx]'), pick = e.target.closest('[data-pick]');
      if (b) { const does = b.dataset.fx; if (does === 'leave') fxLeave(); else if (does === 'next') fxNext(); else if (does === 'back') fxBack(); else if (does === 'file') d.querySelector('#fxup').click(); else if (does === 'sigtype' || does === 'sigdraw' || does === 'sigclear') fxSigDoes(does); return; }
      if (pick && fx.data && !fx.done) fxPick(pick.dataset.pick);
    });
    d.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.fxk && fx.data && !fx.done) { fxAns(fxCur().tag).vals[e.target.dataset.fxk] = e.target.value; fx.failed = ''; fxFoot(); } });
    d.addEventListener('input', e => { if (e.target.id === 'fxv' && fx.data) { fxAns(fxCur().tag).value = e.target.value; fx.failed = ''; const t = d.querySelector('.fxslide:not(.out) #fxsigt'); if (t) t.textContent = e.target.value.trim() || t.dataset.blank; fxFoot(); } });
    d.addEventListener('change', e => { if (e.target.id === 'fxagree' && fx.data) { fxAns(fxCur().tag).agree = e.target.checked; fx.failed = ''; fxFoot(); } });
    sigPad(d);
    d.addEventListener('change', async e => {
      if (e.target.id !== 'fxup' || !e.target.files.length || !fx.data) return;
      const f = e.target.files[0], tag = fxCur().tag, lim = SITE.uploads, out = d.querySelector('#fxfiled'), say = t => { out.hidden = false; out.querySelector('span').textContent = t; };
      const video = /^video\//.test(f.type);
      if (!lim || !/^(image|video)\//.test(f.type)) return say(Tx('SayThatIsNotAPhotoOrAVideo', "That is not a photo or a video"));
      say('Preparing…'); const blob = video ? f : await smaller(f);
      if (blob.size > (video ? lim.video : lim.photo)) return say(Tx('SayThatFileIsTooLargeUpTo1uv5', "That file is too large: up to {}", (sizeOf(video ? lim.video : lim.photo))));
      const r = await sendFile(blob, part => say(Tx('SaySending6948', "Sending: {}%", (Math.round(part * 100)))));
      if (!r.ok) return say(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
      fxAns(tag).file = r.handle; if (fx.data && fxCur().tag === tag) { say(Tx('SaySent90d1', "Sent: @{}", r.handle)); fxFoot(); }
    });
    // a swipe: up goes on, down goes back, once the post itself has no further to scroll that way
    const edge = dir => { const s = d.querySelector('.fxslide:not(.out)'); return !s || (dir > 0 ? s.scrollTop + s.clientHeight >= s.scrollHeight - 4 : s.scrollTop <= 2); };
    d.addEventListener('touchstart', e => { fx.y0 = e.target.closest('.fxfoot, .fxtop, textarea, .fxsigbox') ? null : e.touches[0].clientY; fx.edge0 = [edge(-1), edge(1)]; }, { passive: true });
    d.addEventListener('touchend', e => {
      if (fx.y0 === null || !fx.data) return;
      const dy = fx.y0 - e.changedTouches[0].clientY; fx.y0 = null;
      if (dy > 70 && fx.edge0[1] && edge(1)) fxNext(); else if (dy < -70 && fx.edge0[0] && edge(-1)) fxBack();
    }, { passive: true });
    d.addEventListener('wheel', e => {
      if (!fx.data || Math.abs(e.deltaY) < 30 || e.target.closest('textarea, .fxsigbox')) return;
      const dir = e.deltaY > 0 ? 1 : -1, now = Date.now();
      if (!edge(dir) || now - fx.wheelAt < 700) return;
      fx.wheelAt = now; if (dir > 0) fxNext(); else fxBack();
    }, { passive: true });
    d.addEventListener('keydown', e => {
      if (!fx.data || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target, typing = /INPUT|TEXTAREA/.test(t.tagName);
      if (e.key === 'Enter' && t.tagName === 'INPUT') { e.preventDefault(); return fxNext(); }      // in a box of several lines Enter is a new line
      if (typing) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') { e.preventDefault(); fxNext(); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); fxBack(); }
      else if (/^[1-9]$/.test(e.key) && !fx.done) { const p = fxPost(fxCur().tag); if (fxChoice(p) && p.options[e.key - 1]) { e.preventDefault(); fxPick(p.options[e.key - 1].hashtag); } }
    });
    return d;
  }
  function fxPick(tag) {
    const c = fxCur(), p = fxPost(c.tag), a = fxAns(c.tag);
    if (!fxChoice(p) || !p.next.includes(tag)) return;
    a.picks = fxPickKind(p) === 'single' ? [tag] : a.picks.includes(tag) ? a.picks.filter(x => x !== tag) : [...a.picks, tag];
    fx.box.querySelectorAll('.fxslide:not(.out) [data-pick]').forEach(b => b.setAttribute('aria-pressed', String(a.picks.includes(b.dataset.pick))));
    fx.failed = ''; fxFoot();
  }
  async function focusOpen(tag, pick) {
    const d = fxBox();
    Object.assign(fx, { data: null, path: [], ans: {}, sent: {}, saving: Promise.resolve(), failed: '', moving: false, done: false, whole: false, bill: null, had: null });
    d.querySelector('.fxstage').innerHTML = '<div class="fxslide"><div class="fxin"><p class="dim" role="status">' + Hx('SayReadingTheTree0b5u', "Reading the tree…") + '</p></div></div>';
    d.querySelector('[data-fx=back]').hidden = true; const nx = d.querySelector('[data-fx=next]'); nx.disabled = true; nx.textContent = W('NextStep'); d.querySelector('.fxsay').textContent = ''; d.querySelector('.fxn').textContent = ''; d.querySelector('.fxbar i').style.width = '0';
    if (!d.open) { d.showModal(); history.pushState({ fx: 1 }, '', location.href); }
    let data = null; try { data = await get('/api/discover/' + encodeURIComponent(tag)); } catch (e) { /* said below */ }
    if (!d.open) return;
    if (!data) { d.querySelector('.fxstage').innerHTML = '<div class="fxslide"><div class="fxin"><p role="alert">' + Hx('SayThatTreeDidNotLoadLeaveAndTryAgain5gzi', "That tree did not load. Leave and try again.") + '</p></div></div>'; return; }
    // one post that leads nowhere and asks nothing is not a tree: there is nothing to walk and nothing to be done with
    if (Object.keys(data.posts).length < 2 && !(data.posts[data.root] || {}).input) { fxLeave(); return; }
    fx.data = data;
    // a member who was sent an invoice here before sees how it stands now: PayPal is asked again, so one paid there says so
    if (data.signed && data.started && Object.values(data.posts).some(p => p.invoice)) post('/api/invoices', { root: data.root }).then(r => {
      if (fx.data !== data || fx.bill) return;
      fx.had = (r && r.invoices) || [];
      for (const v of fx.had) for (const k of document.querySelectorAll('[data-fxhad]')) if (k.dataset.fxhad === v.post) { k.innerHTML = fxHadSays(v); k.hidden = false; }
      const end = document.getElementById('fxbill'); if (end && fx.had.length) { end.innerHTML = fx.had.map(fxHadSays).join('<br>'); end.hidden = false; }
    }).catch(() => {});
    for (const [t, was] of Object.entries(data.done || {})) { fx.ans[t] = { picks: (was.picks || []).filter(x => data.posts[x]), value: was.value || '', vals: {}, file: was.file || '', drawn: '', mode: 'type', agree: false };
      const pt = data.posts[t] || {}, kinds = fxKinds(pt), signs = kinds.includes('sign');
      if (kinds.length > 1) {                               // several things were asked: each written part back in its field, the signature apart
        const parts = was.values || null, written = kinds.filter(k => FX_WRITTEN.includes(k));
        for (const k of written) fx.ans[t].vals[k] = parts ? String(parts[k] || '') : !signs && written.length === 1 ? was.value || '' : '';
        fx.ans[t].value = '';
        if (signs) { const s = sigParse(parts ? parts.sign : was.value); Object.assign(fx.ans[t], { value: s.name, drawn: s.drawn, mode: s.drawn ? 'draw' : 'type', agree: !!s.name }); }
      }
      else if (pt.input === 'sign') { const s = sigParse(was.value); Object.assign(fx.ans[t], { value: s.name, drawn: s.drawn, mode: s.drawn ? 'draw' : 'type', agree: !!s.name }); } }      // signed before: the name, the drawing, and the terms agreed to then
    if (pick && data.posts[data.root].next.includes(pick) && fxChoice(data.posts[data.root])) { const a = fxAns(data.root); a.picks = fxPickKind(data.posts[data.root]) === 'single' ? [pick] : [...new Set([...a.picks, pick])]; }
    // every picture of every post, asked for now, so no step waits for one
    Object.values(data.posts).flatMap(p => p.files || []).filter(f => f.kind !== 'video').slice(0, 200).forEach(f => { const im = new Image(); im.decoding = 'async'; im.src = f.url; });
    // a member who walked part of it before picks up at the first post they have not been through
    fx.path = [{ tag: data.root, pending: [] }];
    if (data.started && !pick) {
      for (let i = 0; i < 2000; i++) { const c = fxCur(), p = fxPost(c.tag); if ((!data.done[c.tag] && !c.echo) || fxHeld(p)) break; const to = fxAfter(c); if (!to) { fx.path = [{ tag: data.root, pending: [] }]; break; } fx.path.push(fxEcho(to.tag) ? { ...to, echo: true } : to); }
      while (fx.path.length > 1 && fxCur().echo) fx.path.pop();
      for (const x of fx.path.slice(0, -1)) fx.sent[x.tag] = JSON.stringify(fxBody(x.tag));
    }
    fxShow(fxSlide(fxPost(fxCur().tag)), 0);
    if (fx.path.length > 1) d.querySelector('.fxsay').textContent = Tx('SayPickingUpWhereYouLeftOff', "Picking up where you left off");
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-seq]'); if (b && !busy()) { e.preventDefault(); e.stopPropagation(); treeMap({ name: W('TreeMap'), cover: '' }, b.dataset.seq); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest('[data-focus]'); if (b && !busy()) { e.preventDefault(); e.stopPropagation(); focusOpen(b.dataset.focus, b.dataset.pickFirst || ''); } }, true);

