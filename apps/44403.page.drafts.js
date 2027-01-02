  /* ---------- what was begun is kept on Mench ----------
     What stands in the window an intent is written in waits on Mench until it is published, for its writer alone and on every device of theirs (apps/44403.drafts.js on the server): a new intent, a reply, and what
     was changed of one there is. It is kept a few seconds after the last word, as the page is left, and as the window is closed, so neither a page that loads anew nor a battery that runs out takes it. The window lists
     what is not finished of its kind under the words: a press goes on with it, and its X puts it away. A whole tree that was begun (apps/44335.drafts.js) stands there too, and opens in its builder. */
  const kp = { timer: 0, id: '', text: '', first: '', going: null, list: [], trees: [] }, KEPT_AFTER = 5000;      // id: the draft this window writes; text: what was kept last; first: what the window was opened with; going: what is on its way
  const kpFor = () => draft.edit ? { for: 'edit', of: draft.tag } : draft.reply ? { for: draft.as ? 'right' : 'reply', of: draft.reply } : { for: 'new', of: '' };
  const kpNow = () => { const ta = $('ta'); return ta ? { text: ta.value.replace(/\s+$/, ''), options: !draft.edit && draft.poll ? draft.poll.options.map(o => o.trim()).filter(Boolean) : [] } : null; }, kpSays = x => x.text + '\n\u0000' + x.options.join('\n');
  // Kept, where it says something else than was kept last. leaving: the page goes, so nobody waits for the answer. Gives whether it stands on Mench as it stands here
  async function kpKeep(leaving) {
    clearTimeout(kp.timer); const x = kpNow(), d = $('wr'); if (!ME || !x || !d || !d.open) return false; const says = kpSays(x), none = says === kp.first || (!x.text && !x.options.length); if (says === kp.text || (none && !kp.id)) return !!kp.id;
    const body = none ? { id: kp.id, remove: true } : { ...kpFor(), ...x, id: kp.id }, was = kp.text; kp.text = says;
    if (leaving) { fetch('/api/drafts', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', 'x-mench': '1' }, body: JSON.stringify(body) }).catch(() => {}); return true; }
    const before = kp.going, turn = kp.going = (async () => { if (before) await before; if (kp.id) body.id = kp.id; const r = await post('/api/drafts', body).catch(() => null); if (r && r.ok) kp.id = none ? '' : r.id || kp.id; else kp.text = was; return !!(r && r.ok); })();
    const ok = await turn; if (kp.going === turn) kp.going = null; const at = $('wkeptsay'); if (at) at.textContent = !ok ? Tx('SayNotKeptYet', "Not kept yet") : none ? '' : Tx('SayKeptForYouAlone', "Kept for you alone"); return ok && !none;
  }
  const kpSoon = () => { clearTimeout(kp.timer); kp.timer = setTimeout(kpKeep, KEPT_AFTER); };
  /* The window is open (writeOpen): what is not finished of this kind is listed, once Mench has said what there is */
  function kpOpen() {
    clearTimeout(kp.timer); Object.assign(kp, { id: '', list: [], trees: [] }); kp.first = kp.text = kpSays(kpNow() || { text: '', options: [] }); if (!ME) return; const { for: kind, of } = kpFor(), d = $('wr');
    get('/api/drafts').then(r => { if (!$('wkept') || !d.open || kpFor().for !== kind || kpFor().of !== of) return; kp.list = ((r && r.drafts) || []).filter(x => x.for === kind && x.of.toLowerCase() === String(of).toLowerCase() && x.id !== kp.id); kp.trees = kind === 'new' ? (r && r.trees) || [] : []; kpDraw(); }, () => {});
  }
  // what a form under the words put there itself, while nobody wrote a word yet, is nothing to keep (the times of a new loop, apps/6287.page.adds.js)
  function kpFirst() { const x = kpNow(); if (x && !kp.id && kp.text === kp.first) kp.first = kp.text = kpSays(x); }
  const kpLine = x => { const lines = (x.text || x.options.join(', ')).split('\n').map(l => l.trim()).filter(Boolean), had = draft.edit ? String(draft.was || '').split('\n').map(l => l.trim()) : []; return lines.find(l => !had.includes(l)) || lines[0] || ''; };      // (of a change, the first line that is new)
  function kpDraw() {
    const box = $('wkept'); if (!box) return; box.hidden = !kp.list.length && !kp.trees.length;
    box.innerHTML = box.hidden ? '' : '<p>' + (draft.edit ? Hx('SayWhatYouChangedAndHaveNotSaved', "What you changed and have not saved") : Hx('SayNotPublishedYet', "Not published yet")) + '</p><ul>' + kp.list.map(x => '<li><button type="button" data-kpgo="' + x.id + '"><b>' + esc(kpLine(x)) + '</b><small>' + ago(x.saved) + '</small></button><button type="button" class="ins" data-kpno="' + x.id + '" aria-label="' + Hx('SayPutThisAway', "Put this away") + '">' + icon('times') + '</button></li>').join('')
      + kp.trees.map(x => '<li><button type="button" data-kptree="' + x.id + '"><span class="wkicon">' + pic('TreeMap', 'sitemap') + '</span><b>' + esc(x.title) + '</b><small>' + ago(x.saved) + '</small></button></li>').join('') + '</ul>';
  }
  // A tree opens in its builder once this window is closed, and the words that stand in it are kept first
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-kptree]'), x = b && kp.trees.find(t => String(t.id) === b.dataset.kptree), now = x && kpNow(); if (!x) return; e.preventDefault(); if (now && kpSays(now) !== kp.first && !(await kpLeave())) return;
    draft = BLANK(); $('wr').close(); late('treeBuild', x.of, null, x.of ? 0 : x.id);
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-kpgo], [data-kpno]'); if (!b) return; e.preventDefault(); const id = b.dataset.kpgo || b.dataset.kpno, x = kp.list.find(y => y.id === id), ta = $('ta'); if (!x || !ta) return;
    if (b.dataset.kpno) { if (!(await sure(Tx('SayPutThisAway3v33', "Put this away?"), Tx('SayPutItAway', "Put it away"), Tx('SayWhatYouWroteOfItIsNotOfferedToYouAgain1d7j', "What you wrote of it is not offered to you again.")))) return; const r = await post('/api/drafts', { id, remove: true }).catch(() => null); if (!r || !r.ok) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); kp.list = kp.list.filter(y => y !== x); return kpDraw(); }
    await kpKeep(); const here = kp.id && kpNow(); kp.list = kp.list.filter(y => y !== x); if (here && here.text) kp.list.unshift({ ...here, id: kp.id, saved: new Date().toISOString() });      // (what stands in the window by then is kept beside it)
    draft.text = ta.value = x.text; if (!draft.edit) { draft.poll = x.options.length ? { options: [...x.options, ''], multi: !!(draft.poll && draft.poll.multi) } : null; redrawIns(); }
    if (draft.edit) { const then = await get('/api/source/' + encodeURIComponent(draft.tag) + '?at=' + encodeURIComponent(x.saved)).catch(() => null); if (then && ta.isConnected) Object.assign(draft, { was: then.text, from: then.v }); }      // (what somebody else changed since they wrote this is not written over: page/newer.js)
    kp.id = x.id; kp.text = kpSays(kpNow()); kpDraw(); grow(ta); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); plan(); lockSync(ta.value); pickSync(aiRefs(ta.value)); hearsSync(aiRefs(ta.value));
  });
  // The window is closed with words in it: they are kept, and that is said. Gives whether they are, so that whoever closes it is asked first where they are not
  async function kpLeave() { const ok = await kpKeep(); if (ok) toast(Tx('SayKeptForYouAloneItIsHereWhenYouOpenThisWindow9jum', "Kept for you alone. It is here when you open this window again, on any device")); return ok; }
  // Published, or saved: nothing of it waits any more
  async function kpDone() { clearTimeout(kp.timer); if (kp.going) await kp.going; const id = kp.id; Object.assign(kp, { id: '', text: '', first: '' }); if (id) post('/api/drafts', { id, remove: true }).catch(() => {}); }
  document.addEventListener('input', e => { if (e.target.id === 'ta' || (e.target.dataset && e.target.dataset.popt !== undefined)) kpSoon(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') kpKeep(true); }); addEventListener('pagehide', () => { kpKeep(true); });
