  /* ---------- GIFs: GIPHY's library, in the New Note window ---------- */
  // GIPHY's search is asked by this browser itself, with the key of the connection the site uses, as GIPHY has it (apps/6293.js). What
  // is picked becomes a line of the note with its address, shown as any photo's address on a line is. Its results stand in its own order,
  // and nothing of them is kept: a search is asked again each time. A new key takes 100 requests an hour for the whole site, so
  // a search waits until its words stand still, and more of it is read only once the reader has scrolled to its end.
  const GIF = { key: '', rating: '', q: null, at: 0, more: false, busy: false, turn: 0, t: 0 };
  const GIF_EACH = 24, gifSay = text => { const list = $('giflist'); if (list) list.innerHTML = '<p class="dim">' + text + '</p>'; };
  async function gifOpen() {
    const box = $('gif'), emo = $('emo'); if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    if (emo) emo.hidden = true;                              // one menu at a time
    box.hidden = false; box.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>';
    if (!GIF.key) { const r = await get('/api/gifs').catch(() => null); if (!r || !r.ok) { box.innerHTML = '<p class="warn">' + esc((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")) + '</p>'; return; } GIF.key = r.key; GIF.rating = r.rating; }
    if (box.hidden) return;
    box.innerHTML = '<div class="emohead"><input class="field" id="gifq" type="search" maxlength="50" placeholder="' + Hx('SaySearchGIPHY2lj8', "Search {GIPHY}") + '" aria-label="' + Hx('SaySearchGIPHY2lj8', "Search {GIPHY}") + '" autocomplete="off">'
      + '<button type="button" class="ins" data-gifx aria-label="' + Hx('SayClose', "Close") + '" title="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div><div class="giflist" id="giflist" tabindex="-1"></div><p class="gifby">' + Hx('SayPoweredByGIPHY1wxd', "Powered By {GIPHY}") + '</p>';
    $('giflist').addEventListener('scroll', e => { const l = e.target; if (GIF.more && !GIF.busy && l.scrollTop + l.clientHeight > l.scrollHeight - 60) gifRead(); }, { passive: true });
    $('gifq').focus(); box.scrollIntoView({ block: 'nearest' }); gifFind('');
  }
  function gifFind(q) { GIF.q = q; GIF.at = 0; GIF.more = false; GIF.turn++; gifSay(Hx('SayLoading7x3t', "Loading…")); return gifRead(); }
  // The next of what is looked for, asked of GIPHY by this browser: what is popular now where nothing is typed
  async function gifRead() {
    const turn = GIF.turn, first = !GIF.at; GIF.busy = true;
    let r = null; try { r = await fetch('https://api.giphy.com/v1/gifs/' + (GIF.q ? 'search' : 'trending') + '?' + new URLSearchParams({ api_key: GIF.key, ...(GIF.q ? { q: GIF.q, lang: (navigator.language || 'en').slice(0, 2) } : {}), limit: GIF_EACH, offset: GIF.at, rating: GIF.rating }), { credentials: 'omit' }); } catch (e) { r = null; }
    const got = r && r.ok ? await r.json().catch(() => null) : null, list = $('giflist'); if (turn !== GIF.turn || !list) return;      // asked for something else meanwhile, or closed
    GIF.busy = false;
    if (!got) { GIF.more = false; if (first) gifSay(r && r.status === 429 ? Hx('SayGIPHYHasBeenAskedTooOftenInThisHourTryAgainA5pkx', "{GIPHY} has been asked too often in this hour. Try again a little later") : r && (r.status === 401 || r.status === 403) ? Hx('SayGIPHYDidNotTakeThisSitesKey50t2', "{GIPHY} did not take this {site}'s key") : Hx('SayGIPHYDidNotAnswerTryAgain5jic', "{GIPHY} did not answer. Try again")); return; }
    const all = (got.data || []).map(g => { const i = g.images || {}, small = i.fixed_width || i.fixed_height || {}, whole = [i.downsized_medium, i.downsized, i.original].find(x => x && x.url) || {}; return { small, whole: whole.url || '', says: String(g.alt_text || g.title || '') }; }).filter(g => /^https:\/\//.test(g.small.url || '') && MEDIA.test(g.whole));
    GIF.at += (got.data || []).length; GIF.more = (got.data || []).length === GIF_EACH && GIF.at < 480;
    const html = all.map(g => '<button type="button" data-gif="' + esc(g.whole) + '" title="' + esc(g.says) + '" aria-label="' + esc(g.says || Tx('SayGIF3adf', "GIF")) + '"><img src="' + esc(g.small.url) + '" alt="" width="' + (Number(g.small.width) || 200) + '" height="' + (Number(g.small.height) || 150) + '" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></button>').join('');
    if (first) { list.innerHTML = html ? '<div class="gifgrid">' + html + '</div>' : '<p class="dim">' + Hx('SayGIPHYFoundNone2jz5', "{GIPHY} found none.") + '</p>'; list.scrollTop = 0; } else list.querySelector('.gifgrid').insertAdjacentHTML('beforeend', html);
  }
  const gifShut = () => { const box = $('gif'); if (box) box.hidden = true; GIF.turn++; const b = document.querySelector('[data-wdrop="add"]'); if (b) b.focus(); };
  document.addEventListener('click', e => {
    if (!e.target.closest) return; const open = e.target.closest('[data-gifs]'), pick = e.target.closest('#gif [data-gif]');
    if (open) { e.preventDefault(); refShut(); return gifOpen(); }
    if (e.target.closest('[data-gifx]')) { e.preventDefault(); return gifShut(); }
    if (pick) { e.preventDefault(); insLine(pick.dataset.gif); const box = $('gif'); if (box) box.hidden = true; GIF.turn++; }
  });
  document.addEventListener('input', e => { if (e.target.id === 'gifq') { clearTimeout(GIF.t); const q = e.target.value.trim(); GIF.t = setTimeout(() => { if ($('gifq') && q !== GIF.q) gifFind(q); }, 700); } });
  document.addEventListener('keydown', e => { const box = $('gif'); if (!box || box.hidden || !e.target.closest || !e.target.closest('#gif')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); gifShut(); } else if (e.key === 'Enter' && e.target.id === 'gifq') { e.preventDefault(); clearTimeout(GIF.t); if (e.target.value.trim() !== GIF.q) gifFind(e.target.value.trim()); } }, true);
