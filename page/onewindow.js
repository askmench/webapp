  // https://mench.com/@3898679 Interface
  /* One window at a time, asked for once: "when I click on it, sometimes it doesn't open. It takes a few seconds, and
     then I click multiple times, and it opens multiple times ... there should be checks and controls for every modal to
     be requested once. As soon as it's requested, the modal should open instantly and show a loading bar ... it's only
     one modal at a time."

     Every window over the page is a <dialog> shown with showModal(), so the rule is kept in that one place and in one
     function beside it:

       windowOnce(open)   wraps a function that reads from the server before it shows its window. The press that asks
                          for it shows the loading window at once, which also keeps the page behind it from being pressed
                          again; a second request while one is on its way is dropped. The loading window goes the moment
                          the real one is shown, or when there turns out to be nothing to show. Asked for from inside a
                          window, that window shows the same bar along its top edge.
       showModal()        of a window: any other window still open is closed first, unless the new one was asked for from
                          inside it (a step of that window, such as a confirmation, which stays above it until answered).
                          The same window asked for twice is shown once.

     A small sheet (a yes or no, a choice between two) and the photo viewer are not windows in this sense: they sit above
     the window they were asked from. A window that reads before it opens is given to windowOnce where it is declared. */
  const oneWin = { busy: false, turn: 0, touch: null, touchAt: 0, shown: new WeakMap(), show: HTMLDialogElement.prototype.showModal };
  const isWin = d => d.id !== 'winwait' && !d.classList.contains('sheet') && !d.classList.contains('zoom');
  const winsOpen = () => [...document.querySelectorAll('dialog[open]')].filter(isWin);
  // what the member last touched, and when: a window touched since it opened is the one a new window was asked from
  for (const kind of ['pointerdown', 'keydown', 'input', 'change', 'submit']) document.addEventListener(kind, e => { if (e.isTrusted) { oneWin.touch = e.target instanceof Element ? e.target.closest('dialog') : null; oneWin.touchAt = performance.now(); } }, true);      // the window it was in, noted now: what was pressed may be drawn again before the next window comes
  function winWait() {
    let d = $('winwait');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'winwait'; d.className = 'winwait'; d.setAttribute('aria-busy', 'true'); document.body.appendChild(d);
      d.addEventListener('cancel', () => { oneWin.busy = false; });      // Escape gives the page back; what was asked for still opens when it comes
    }
    const says = Tx('SayLoading7x3t', "Loading…");
    d.setAttribute('aria-label', says); d.innerHTML = '<div class="winbar" role="progressbar" aria-label="' + esc(says) + '"><i></i></div><p>' + esc(says) + '</p>';
    if (!d.open) oneWin.show.call(d);
    return d;
  }
  const winWaitEnd = () => { const d = $('winwait'); if (d && d.open) d.close(); for (const b of document.querySelectorAll('.winbar.over')) b.remove(); };
  function winBusy(d) { const b = document.createElement('div'); b.className = 'winbar over'; b.setAttribute('role', 'progressbar'); b.setAttribute('aria-label', Tx('SayLoading7x3t', "Loading…")); b.innerHTML = '<i></i>'; d.prepend(b); }
  async function opening(open) {
    if (oneWin.busy) return undefined;                        // already asked for, and on its way
    const turn = ++oneWin.turn; oneWin.busy = true;
    const over = winsOpen().pop(); if (over) winBusy(over); else winWait();
    try { return await open(); } finally { if (oneWin.turn === turn) { oneWin.busy = false; winWaitEnd(); } }
  }
  const windowOnce = (open, when) => function (...args) { return when && !when(...args) ? open.apply(this, args) : opening(() => open.apply(this, args)); };
  HTMLDialogElement.prototype.showModal = function () {
    if (this.id === 'winwait' || this.open) return oneWin.show.call(this);
    oneWin.busy = false; winWaitEnd();                         // what was asked for has come
    if (isWin(this)) {
      const same = a => a.className === this.className && (a.getAttribute('aria-label') || '') === (this.getAttribute('aria-label') || '') && a.id === this.id;
      for (const a of winsOpen()) {
        if (a === this) continue;
        if (oneWin.touch && (a === oneWin.touch || a.contains(oneWin.touch)) && oneWin.touchAt >= (oneWin.shown.get(a) || 0)) continue;      // asked for from inside it: a step of that window
        if (same(a)) { this.remove(); return undefined; }      // the same window, asked for twice: shown once
        a.close();
      }
    }
    oneWin.shown.set(this, performance.now());
    return oneWin.show.call(this);
  };
