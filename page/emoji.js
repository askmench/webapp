  /* ---------- emoji: every one of them, by group or by a word ---------- */
  const EMO = { data: null, recent: [] };
  try { EMO.recent = JSON.parse(localStorage.getItem('mench.emoji') || '[]').filter(x => typeof x === 'string').slice(0, 24); } catch (e) { /* no storage here: recents last for this visit */ }
  async function emojiOpen(btn) {
    const box = $('emo'); if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    box.hidden = false;
    if (!EMO.data) { box.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>'; try { EMO.data = await (await fetch('/emoji.json')).json(); } catch (e) { box.innerHTML = '<p class="warn">' + Hx('SayTheEmojisDidNotLoadTryAgain8908', "The emojis did not load. Try again") + '</p>'; return; } }
    // (it is opened from the plus menu of the writing window since 17 December 2026, which closes as it does: so it carries its own way to close)
    box.innerHTML = '<div class="emohead"><input class="field" id="emoq" type="search" placeholder="' + Hx('SaySearchEmojis', "Search emojis") + '" aria-label="' + Hx('SaySearchEmojis', "Search emojis") + '" autocomplete="off">'
      + '<button type="button" class="ins" data-emojix aria-label="' + Hx('SayClose', "Close") + '" title="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="emotabs" id="emotabs" role="tablist" aria-label="' + Hx('SayGroups', "Groups") + '"></div>'
      + '<div class="emolist" id="emolist" tabindex="-1"></div>';
    emojiList(''); emoTabs(EMO.recent.length ? 'r' : '0'); $('emoq').focus(); box.scrollIntoView({ block: 'nearest' });
    $('emolist').addEventListener('scroll', emoFollow, { passive: true });
  }
  // The groups are named by icons, not by an emoji, so a group is never taken for an emoji to insert (Shervin, 8 December):
  // the one in view is drawn solid and dark, the others thin and grey.
  const EMO_ICON = { 'Smileys & Emotion': 'face-smile', 'People & Body': 'hand', 'Animals & Nature': 'paw', 'Food & Drink': 'burger', 'Travel & Places': 'plane', 'Activities': 'futbol', 'Objects': 'lightbulb', 'Symbols': 'heart', 'Flags': 'flag' };
  function emoTabs(on) {
    const bar = $('emotabs'); if (!bar || !EMO.data) return;
    const tabs = [...(EMO.recent.length ? [['r', Tx('SayRecentlyUsed', "Recently used"), 'clock']] : []), ...EMO.data.map((g, i) => [String(i), g.g, EMO_ICON[g.g] || 'face-smile'])];
    bar.dataset.on = on;
    bar.innerHTML = tabs.map(([k, name, ic]) => '<button type="button" role="tab" data-emog="' + k + '" aria-selected="' + (k === on) + '" title="' + esc(name) + '" aria-label="' + esc(name) + '">' + icon(ic + (k === on ? '-on' : '')) + '</button>').join('');
  }
  function emoFollow() {
    const list = $('emolist'), bar = $('emotabs'); if (!list || !bar || ($('emoq') && $('emoq').value)) return;
    let on = EMO.recent.length ? 'r' : '0';
    for (const h of list.querySelectorAll('h4[id^="emog"]')) if (h.offsetTop - list.offsetTop <= list.scrollTop + 8) on = h.id.slice(4); else break;
    if (bar.dataset.on !== on) emoTabs(on);
  }
  const emoBtn = e => '<button type="button" data-e="' + esc(e[0]) + '" title="' + esc(e[1]) + '" aria-label="' + esc(e[1]) + '">' + e[0] + '</button>';
  function emojiList(query) {
    const list = $('emolist'); if (!list || !EMO.data) return;
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (words.length) {
      const hits = []; for (const g of EMO.data) for (const e of g.e) { const hay = e[1] + ' ' + e[2]; if (words.every(w => hay.includes(w))) hits.push(e); }
      list.innerHTML = hits.length ? '<div class="emogrid">' + hits.slice(0, 400).map(emoBtn).join('') + '</div>' : '<p class="dim">' + Hx('SayNoEmojiIsCalledThat066a', "No emoji is called that.") + '</p>';
      return;
    }
    const byChar = new Map(); for (const g of EMO.data) for (const e of g.e) byChar.set(e[0], e);
    const recent = EMO.recent.map(c => byChar.get(c)).filter(Boolean);
    list.innerHTML = (recent.length ? '<h4 id="emogr">' + Hx('SayRecentlyUsed', "Recently used") + '</h4><div class="emogrid">' + recent.map(emoBtn).join('') + '</div>' : '')
      + EMO.data.map((g, i) => '<h4 id="emog' + i + '">' + esc(g.g) + '</h4><div class="emogrid">' + g.e.map(emoBtn).join('') + '</div>').join('');
  }
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-emoji]'), pick = e.target.closest('#emo [data-e]'), tab = e.target.closest('[data-emog]');
    if (open) { e.preventDefault(); refShut(); return emojiOpen(open); }      // one menu at a time
    if (e.target.closest('[data-emojix]')) { e.preventDefault(); const box = $('emo'); if (box) box.hidden = true; const b = document.querySelector('[data-wdrop="add"]'); if (b) b.focus(); return; }
    if (tab) { e.preventDefault(); if ($('emoq').value) { $('emoq').value = ''; emojiList(''); } const k = tab.dataset.emog, h = $('emog' + k); if (h) $('emolist').scrollTop = h.offsetTop - $('emolist').offsetTop; emoTabs(k); return; }
    if (!pick) return;
    e.preventDefault();
    const ta = $('ta'), c = pick.dataset.e; if (!ta) return;
    ta.setRangeText(c, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input', { bubbles: true }));      // where the cursor is; the list stays open for the next one
    EMO.recent = [c, ...EMO.recent.filter(x => x !== c)].slice(0, 24);
    try { localStorage.setItem('mench.emoji', JSON.stringify(EMO.recent)); } catch (err) { /* kept for this visit only */ }
  });
  document.addEventListener('input', e => { if (e.target.id === 'emoq') emojiList(e.target.value); });
  document.addEventListener('keydown', e => { const box = $('emo'); if (e.key === 'Escape' && box && !box.hidden && e.target.closest && e.target.closest('#emo')) { e.preventDefault(); e.stopPropagation(); box.hidden = true; const b = document.querySelector('[data-wdrop="add"]'); if (b) b.focus(); } }, true);

