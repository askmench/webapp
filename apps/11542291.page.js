  /* QR Codes (apps/11542291.js). Opened by the code on the wall of a home (/homecodes#<home>.<word>) it is the page of that home, with no account and no menu around it (body.bare, page/shell.js), and looks as the page of a stay does (7966811.page.js). What
     stands after # is handed to the server with each question, and to nobody else. What was asked on the page is added there, by its number and a word of its own, so that the answer is there when it is opened again.
     As a tab of Listings it has the code of every home the reader looks after: a press prints one, or all that are shown */
  const hc = { q: '', data: null, r: null, text: '', busy: false, timer: 0 }, hcAt = () => { const m = /^#(\d{1,15})\.([A-Za-z0-9_-]{16})((?:,\d{1,15}\.[A-Za-z0-9_-]{16})*)$/.exec(location.hash); return m && { home: m[1], word: m[2], asked: m[3].split(',').filter(Boolean) }; };
  const hcPost = more => post('/api/homecodes', { ...hcAt(), ...more }).catch(() => null), hcNo = r => (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");

  /* ---------- the page of a home ---------- */
  const hcWhen = t => [t.due && pfDay(t.due.slice(0, 10)), t.due && t.due.slice(11, 16), t.people.join(', ')].filter(Boolean).join(' · ');
  // for whoever looks after the home: what is to be done there by today, and what can be reported of it
  const hcWork = r => !r.work ? '' : '<section class="hcwork"><h2>' + esc(r.work.t) + '</h2>' + (r.work.tasks.length ? '<ul>' + r.work.tasks.map(t => '<li><a href="' + esc(appOn('tasks', t.h)) + '" data-hctask="' + esc(t.h) + '"><b>' + esc(t.t || '#' + t.h) + '</b><small>' + esc(menuSay('TaskStatus', t.state)) + ' · ' + esc(hcWhen(t)) + '</small></a></li>').join('') + '</ul>' : '<p>' + Hx('SayNothingIsToBeDoneHereToday53uv', "Nothing is to be done here today.") + '</p>') + '<div id="hcreports"></div></section>';
  const hcTalk = r => r.talk.map(t => '<div class="ysmsg"><p class="ysq">' + gyText(t.asked) + '</p>' + (t.answer ? '<p class="ysa">' + gyText(t.answer) + '</p>' : '<p class="yswait">' + Hx('SayAnswersHereKeepThisPageOpenOrComeBackToIt8hez', "{} answers here. Keep this page open, or come back to it.", esc(r.space.name)) + '</p>') + '</div>').join('');
  const hcFirst = () => Tx('SayGenieAnAIAssistantReadsItFirst23xf', "{Genie}, an AI assistant, reads it first.");
  // the forms that need no account: the first is a guest's, the others are for whoever works there. Whoever is signed in and looks after the home is offered theirs, and everybody else finds them beside the way to sign in
  const hcForm = (r, f, is) => '<a class="' + is + '" href="' + esc(appOn('slide', [f.tag, '@' + r.h])) + '">' + icon('camera') + '<span>' + esc(f.title) + '</span></a>';
  const hcForms = r => (r.work && r.forms.length > 1 ? [r.forms.slice(1), []] : [r.forms.slice(0, 1), r.forms.slice(1)]);
  const hcPage = r => '<div class="ys hchome"><header>' + avatar({ cover: r.space.cover, name: r.space.name }, 's') + '<span>' + esc(r.space.name) + '</span></header>' + (r.photo ? '<img class="ysphoto" src="' + esc(r.photo) + '" alt="" referrerpolicy="no-referrer">' : '') + '<h1>' + esc(r.home) + '</h1>'
    + hcWork(r) + (r.forms.length ? '<p class="hcdo">' + hcForms(r)[0].map(f => hcForm(r, f, 'btn big')).join('') + '</p>' : '')
    + (r.asks || r.talk.length ? '<section><h2>' + Hx('SayAskAboutThisHome', "Ask about this home") + '</h2><div id="hctalk">' + hcTalk(r) + '</div>' + (r.asks ? '<form id="hcform" novalidate><textarea class="field" id="hctext" rows="2" maxlength="' + longest('CharactersOfAGuestQuestion') + '" aria-label="' + Hx('SayYourQuestion', "Your question") + '" placeholder="' + Hx('SayHowDoesTheHeatingWorkWhatTimeIsCheckOut299x', "How does the heating work? What time is check-out?") + '">' + esc(hc.text) + '</textarea><button class="btn" id="hcgo">' + Hx('SayAsk', "Ask") + '</button><p class="ysnote" id="hcnote" role="status">' + esc(hcFirst()) + '</p></form>' : '') + '</section>' : '')
    + gyPart(Hx('SayTheHome', "The home"), gyFacts(r.says)) + (r.signed ? '' : '<section class="hcstaff"><h2>' + Hx('SayDoYouLookAfterThisHome8ro2', "Do you look after this home?") + '</h2><p><a class="btn line small" href="' + esc(urlOf('login') + '?next=' + encodeURIComponent(appPath('homecodes') + '?home=' + r.h)) + '">' + Hx('SaySignIn', "Sign in") + '</a>' + hcForms(r)[1].map(f => hcForm(r, f, 'btn line small')).join('') + '</p></section>') + (r.policy ? '<p class="yshi"><a href="/' + esc(r.policy) + '" target="_blank" rel="noopener">' + Hx('SayWhatIsKeptOfWhatYouDoOnThisPage', "What is kept of what you do on this page") + '</a></p>' : '') + '</div>';
  async function hcHome() {
    const r = await hcPost({}), alone = inside => '<div class="ys"><div class="ysover">' + inside + '</div></div>'; hc.r = r && r.ok && !r.loading ? r : null; document.title = W('HomeCodes') + ' | ' + SITE.name;
    if (r && r.ok && r.loading) { setTimeout(() => { if (route()[0] === 'homecodes') render(); }, 2500); return alone('<p>' + Hx('SayThisHomeIsBeingOpened2tfh', "This home is being opened…") + '</p>'); } if (!hc.r) return alone('<h1>' + esc(W('HomeCodes')) + '</h1><p>' + esc(hcNo(r)) + '</p>');
    document.title = r.home + ' | ' + r.space.name; hcSoon(); ready = () => { const at = $('hcreports'); if (at && r.work && r.work.reports) late('reportsIn', { reports: r.work.reports }).then(html => { if (at === $('hcreports')) at.innerHTML = html; }).catch(() => {}); }; return hcPage(r);
  }
  // what was asked stands in the address of the page, and its answer on it: looked for now and then while it is still to come
  function hcTold(r) { hc.r = { ...hc.r, talk: r.talk, asked: r.asked }; const at = hcAt(), to = at && '#' + [at.home + '.' + at.word, ...r.asked].join(','); if (to && to !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + to); const box = $('hctalk'); if (box) box.innerHTML = hcTalk(hc.r); }
  function hcSoon() { clearTimeout(hc.timer); if (!hc.r || !hc.r.talk.some(t => t.waits)) return; const page = hc.r, hash = location.hash; hc.timer = setTimeout(async () => { if (route()[0] !== 'homecodes' || !hcAt() || hc.r !== page || location.hash !== hash) return; const r = document.hidden || hc.busy ? null : await hcPost({}); if (route()[0] !== 'homecodes' || hc.r !== page || location.hash !== hash) return; if (!hc.busy && r && r.ok && r.talk) hcTold(r); hcSoon(); }, 20000); }
  const hcNote = (says, bad) => { const at = $('hcnote'); if (at) { at.className = 'ysnote' + (bad ? ' bad' : ''); at.textContent = says; } };
  async function hcAsk() {
    const t = $('hctext'), go$ = $('hcgo'); if (!t || hc.busy) return; hc.text = t.value; if (hc.text.trim().length < 2) return t.focus(); hc.busy = true; go$.disabled = true; hcNote(Tx('SayReadingYourQuestion8nbh', "Reading your question…"));
    const hash = location.hash, r = await hcPost({ text: hc.text }); hc.busy = false; go$.disabled = false; if (location.hash !== hash || $('hctext') !== t || !$('hcnote')) return; if (!r || !r.ok || r.loading) return hcNote(hcNo(r), true);
    hc.text = t.value = ''; hcNote(hcFirst()); hcTold(r); hcSoon(); const last = $('hctalk').lastElementChild; if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  document.addEventListener('submit', e => { if (e.target.id === 'hcform') { e.preventDefault(); hcAsk(); } });
  document.addEventListener('keydown', e => { if (e.target.id === 'hctext' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); hcAsk(); } });
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-hctask]'); if (!t || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); e.stopPropagation(); late('taskOpen', t.dataset.hctask); }, true);

  /* ---------- the codes of all the homes, to be printed ---------- */
  // a code as its rows were sent, each a number of base 36: black on white whatever the page is drawn in, with the border of four squares a camera needs
  function hcCode(x, says) {
    const rows = x.code.split(' '), w = rows.length + 8; let d = ''; rows.forEach((v, y) => { for (const run of parseInt(v, 36).toString(2).padStart(rows.length, '0').matchAll(/1+/g)) d += ['M', run.index + 4, ' ', y + 4, 'h', run[0].length, 'v1h-', run[0].length, 'z'].join(''); });
    return '<svg class="hccode" viewBox="0 0 ' + w + ' ' + w + '" shape-rendering="crispEdges" role="img" aria-label="' + esc(says) + '"><path class="hcback" d="M0 0h' + w + 'v' + w + 'h-' + w + 'z"/><path d="' + d + '"/></svg>';
  }
  const hcFits = () => {
    const words = low(hc.q).split(/\s+/).filter(Boolean);
    return hc.data.rows.filter(x => {
      if (!words.length) return true;
      const name = low([x.t, x.city, x.parent].filter(Boolean).join(' '));
      return words.every(w => name.includes(w));
    });
  };
  const hcRow = x => '<li data-hc="' + esc(x.h) + '">' + hcCode(x, Tx('SayTheCodeOf02p1', "The code of {}", x.t)) + '<div><b>' + esc(x.t) + '</b>' + (x.city ? '<small>' + esc(x.city) + '</small>' : '') + '<p><button type="button" class="btn small line" data-hcprint>' + Hx('SayPrint', "Print") + '</button><a class="btn small line" href="' + esc(x.link) + '" target="_blank" rel="noopener">' + Hx('SayOpen', "Open") + '</a>' + (x.runs ? '<button type="button" class="btn small line" data-hcanew>' + Hx('SayNewCode', "New code") + '</button>' : '') + '</p></div></li>';
  const hcRows = list => list.length ? '<ul class="hclist">' + list.map(hcRow).join('') + '</ul>' : nothingFits() || empty(Tx('SayNothingHere', "Nothing here"), '');
  // whether Genie is asked by the codes of a space: for whoever runs it
  const hcAsks = r => !r.can || !r.spaces.length ? '' : '<div class="hcasks">' + r.spaces.map(p => '<label><input type="checkbox" data-hcasks="' + esc(p.handle) + '"' + (p.asks ? ' checked' : '') + '><span><b>' + Hx('SayLetGuestsOfAskGenieByTheseCodes17k3', "Let {guests} of {} ask {Genie} by these codes", esc(p.name)) + '</b><small>' + (p.reads ? Hx('SayItAnswersFromWhatEachHomeSaysOfItselfWhatItI28uf', "It answers from what each home says of itself. What it is not sure of waits for you in {Genie AI}.") : Hx('SayFirstLetGenieReadWhatGuestsWriteInAISettings6imi', "First let {Genie} read what {guests} write, in {AI Settings}. Until then nobody can ask by a code.")) + '</small></span></label>').join('') + '</div>';
  async function hcAll() {
    if (!ME) return signInFirst(); document.title = W('HomeCodes') + ' | ' + SITE.name; const at = new URLSearchParams(location.search).get('home');
    if (at) { const one = await get('/api/homecodes?home=' + encodeURIComponent(at)); if (one && one.ok && one.at) { location.replace(appPath('homecodes') + one.at); return ''; } }      // (somebody who signed in on the page of a home goes back to it)
    const r = await get('/api/homecodes'); if (r && r.loading) return pfLoading('HomeCodes', 'homecodes', r); if (!r || !r.ok) return appHead('HomeCodes') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || '')); if (!r.rows.length) return pfNone('HomeCodes');
    hc.data = r; ready = hcDraw; return appHead('HomeCodes') + '<div class="pf hcs"><p class="hcsays">' + Hx('SayHangACodeOnTheWallOfEachHomeWhoeverWorksTher9qu9', "Hang a code on the wall of each home. Whoever works there scans it to see what is to be done and to say what is broken. {A guest} scans it to say what is not right, and to read about the home.") + '</p>' + hcAsks(r)
      + '<div class="pfrow"><div class="tfind pffind">' + icon('search') + '<input class="field" id="hcq" type="search" value="' + esc(hc.q) + '" placeholder="' + esc(Tx('SayListingOrCity', "{Listing} or city")) + '" aria-label="' + esc(Tx('SaySearchTheCodes', "Search the codes")) + '"></div><button type="button" class="btn" data-hcprintall></button></div><div id="hcout"></div></div>';
  }
  function hcDraw() { const at = $('hcout'), all = document.querySelector('[data-hcprintall]'), list = hc.data ? hcFits() : [], n = list.length; if (at && hc.data) at.innerHTML = hcRows(list); if (all) { all.innerHTML = icon('print') + ' ' + (n === 1 ? Hx('SayPrint', "Print") : Hx('SayPrintAll5ma2', "Print all {}", n)); all.disabled = !n; } }
  narrows('homecodes', { in: hc, redraw: hcDraw, keys: { q: {} } });
  views.homecodes = async () => (hcAt() ? hcHome() : hcAll());
  /* Printed are the cards alone (11542291.css): a code, what it is for in the words of a guest, and who looks after the home. What the home is called by whoever works there stands outside the line a card is cut along */
  function hcPrint(list) {
    let at = $('hcsheet'); if (!at) { at = document.createElement('div'); at.id = 'hcsheet'; document.body.appendChild(at); }
    at.innerHTML = list.map(x => '<section><div><h2>' + Hx('SayAQuestionSomethingNotRight91at', "A question? Something not right?") + '</h2>' + hcCode(x, '') + '<p>' + Hx('SayPointTheCameraOfYourPhoneAtThisCode1qsd', "Point the camera of your phone at this code.") + '</p><small>' + esc(x.by || '') + '</small></div><em>' + esc(x.t) + '</em></section>').join(''); document.body.classList.add('hcprint'); setTimeout(() => window.print(), 60);
  }
  leaving.push(() => { document.body.classList.remove('hcprint'); });
  document.addEventListener('input', e => { if (e.target.id === 'hcq') { hc.q = e.target.value.trim(); hcDraw(); } });
  document.addEventListener('change', async e => { const k = (e.target.dataset || {}).hcasks; if (!k) return; const on = e.target.checked, r = await post('/api/homecodes/set', { do: 'asks', space: k, on }).catch(() => null); if (!r || !r.ok) { e.target.checked = !on; return toast(hcNo(r)); } const p = hc.data.spaces.find(x => x.handle === k); if (p) p.asks = on; toast(W('Updated')); });
  document.addEventListener('click', async e => {
    const on = s => e.target.closest && e.target.closest(s); if (on('[data-hcprintall]')) return hcPrint(hcFits()); const li = on('[data-hc]'), x = li && hc.data && hc.data.rows.find(r => r.h === li.dataset.hc); if (!x) return; if (on('[data-hcprint]')) return hcPrint([x]); if (!on('[data-hcanew]')) return;
    if (!(await sure(Tx('SayANewCodeFor13ay', "A new code for {}?", x.t), Tx('SayMakeANewCode', "Make a new code"), Tx('SayTheOneThatHangsThereOpensNothingFromThenOnPr804d', "The one that hangs there opens nothing from then on. Print the new one and hang it in its place.")))) return; const r = await post('/api/homecodes/set', { do: 'anew', home: x.h, confirmed: true }).catch(() => null); if (!r || !r.ok) return toast(hcNo(r)); Object.assign(x, r.row); hcDraw(); toast(Tx('SayTheNewCodeIsReadyToPrint', "The new code is ready to print"));
  });
