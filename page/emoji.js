  /* ---------- emoji: every one of them, by group or by a word ---------- */
  // The ones a member used last are kept on the ledger (keeps.js), a few seconds after the last pick, so that a row of them is written once
  const EMO = { data: null, recent: [], read: false, save: 0 };
  const emoKeep = () => { clearTimeout(EMO.save); if (ME) EMO.save = setTimeout(() => { ME.kept = { ...(ME.kept || {}), emoji: EMO.recent }; post('/api/keep', { what: 'emoji', value: EMO.recent }).catch(() => {}); }, 4000); };
  function emoRead() {
    if (EMO.read || !ME) return; EMO.read = true;
    EMO.recent = (ME.kept && ME.kept.emoji) || [];
    try { const was = JSON.parse(localStorage.getItem('mench.emoji') || 'null'); localStorage.removeItem('mench.emoji'); if (was && !EMO.recent.length) { EMO.recent = was.filter(x => typeof x === 'string').slice(0, 24); emoKeep(); } } catch (e) { /* a browser that keeps nothing */ }      // what this browser alone still keeps: carried over once
  }
  // Every emoji is an entity on the ledger, under its group (emoji.js). One of an edition newer than this device has no picture here, only an empty
  // box, or the parts it is made of side by side: it is left out until the device is brought up to date
  const emoDrawn = () => {
    const c = Object.assign(document.createElement('canvas'), { width: 24, height: 24 }).getContext('2d', { willReadFrequently: true }); c.font = '18px sans-serif'; c.textBaseline = 'top'; c.fillStyle = '#f0f';
    const wide = c.measureText('\u{1F600}').width * 1.5;
    return e => { if (!(Number(e[3]) >= 15)) return true; if (c.measureText(e[0]).width > wide) return false;
      c.clearRect(0, 0, 24, 24); c.fillText(e[0], 0, 2); const px = c.getImageData(0, 0, 24, 24).data;
      for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 100 && px[i + 1] > 40) return true;      // a picture has colors of its own, where a box is written in the color asked for, which has no green in it
      return false; };
  };
  async function emoLoad() {
    if (!EMO.data) { const all = await (await fetch('/emoji.json')).json(), drawn = emoDrawn(); if (all.length) EMO.data = all.map(g => ({ g: g.g, e: g.e.filter(drawn) })); }
    if (!EMO.data) throw new Error('no emoji yet');
  }
  async function emojiOpen(btn) {
    const box = $('emo'); if (!box) return;
    if (!box.hidden) { box.hidden = true; return; }
    if ($('gif')) $('gif').hidden = true;                    // one menu at a time
    box.hidden = false; emoRead();
    if (!EMO.data) { box.innerHTML = '<p class="dim">' + Hx('SayLoading7x3t', "Loading…") + '</p>'; try { await emoLoad(); } catch (e) { box.innerHTML = '<p class="warn">' + Hx('SayTheEmojisDidNotLoadTryAgain8908', "The emojis did not load. Try again") + '</p>'; return; } }
    // (it is opened from the plus menu of the writing window, which closes as it does: so it carries its own way to close)
    box.innerHTML = '<div class="emohead"><input class="field" id="emoq" type="search" placeholder="' + Hx('SaySearchEmojis', "Search emojis") + '" aria-label="' + Hx('SaySearchEmojis', "Search emojis") + '" autocomplete="off">'
      + '<button type="button" class="ins" data-emojix aria-label="' + Hx('SayClose', "Close") + '" title="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>'
      + '<div class="emotabs" id="emotabs" role="tablist" aria-label="' + Hx('SayGroups', "Groups") + '"></div>'
      + '<div class="emolist" id="emolist" tabindex="-1"></div>';
    emojiList(''); emoTabs(EMO.recent.length ? 'r' : '0'); $('emoq').focus(); box.scrollIntoView({ block: 'nearest' });
    $('emolist').addEventListener('scroll', emoFollow, { passive: true });
  }
  // The groups are named by icons, not by an emoji, so a group is never taken for an emoji to insert: the one in view is
  // drawn solid and dark, the others thin and grey.
  const emoGroup = g => menuEntry('EmojiGroups', g) || { name: g, cover: '' };      // their names and their icons are the ledger's (@EmojiGroups, menus.js)
  function emoTabs(on) {
    const bar = $('emotabs'); if (!bar || !EMO.data) return;
    const tabs = [...(EMO.recent.length ? [['r', Tx('SayRecentlyUsed', "Recently used"), 'clock']] : []), ...EMO.data.map((g, i) => [String(i), emoGroup(g.g).name, ((/\bfa-(?!sharp\b)([a-z0-9-]+)/.exec(emoGroup(g.g).cover) || [])[1]) || 'face-smile'])];
    bar.dataset.on = on;
    bar.innerHTML = tabs.map(([k, name, ic]) => '<button type="button" role="tab" data-emog="' + k + '" aria-selected="' + (k === on) + '" title="' + esc(name) + '" aria-label="' + esc(name) + '">' + icon(ic + (k === on ? '-on' : '')) + '</button>').join('');
  }
  function emoFollow() {
    const list = $('emolist'), bar = $('emotabs'); if (!list || !bar || ($('emoq') && $('emoq').value)) return;
    let on = EMO.recent.length ? 'r' : '0';
    for (const h of list.querySelectorAll('h4[id^="emog"]')) if (h.offsetTop - list.offsetTop <= list.scrollTop + 8) on = h.id.slice(4); else break;
    if (bar.dataset.on !== on) emoTabs(on);
  }
  const emoSays = (e, words) => { const hay = (e[1] + ' ' + e[2]).toLowerCase(); return words.every(w => hay.includes(w)); };
  const emoBtn = e => '<button type="button" data-e="' + esc(e[0]) + '" title="' + esc(e[1]) + '" aria-label="' + esc(e[1]) + '">' + esc(e[0]) + '</button>';
  function emojiList(query) {
    const list = $('emolist'); if (!list || !EMO.data) return;
    const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (words.length) {
      const hits = []; for (const g of EMO.data) for (const e of g.e) { if (emoSays(e, words)) hits.push(e); }
      list.innerHTML = hits.length ? '<div class="emogrid">' + hits.slice(0, 400).map(emoBtn).join('') + '</div>' : '<p class="dim">' + Hx('SayNoEmojiIsCalledThat066a', "No emoji is called that.") + '</p>';
      return;
    }
    const byChar = new Map(); for (const g of EMO.data) for (const e of g.e) byChar.set(e[0], e);
    const recent = EMO.recent.map(c => byChar.get(c)).filter(Boolean);
    list.innerHTML = (recent.length ? '<h4 id="emogr">' + Hx('SayRecentlyUsed', "Recently used") + '</h4><div class="emogrid">' + recent.map(emoBtn).join('') + '</div>' : '')
      + EMO.data.map((g, i) => '<h4 id="emog' + i + '">' + esc(emoGroup(g.g).name) + '</h4><div class="emogrid">' + g.e.map(emoBtn).join('') + '</div>').join('');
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
    emoKeep();
  });
  document.addEventListener('input', e => { if (e.target.id === 'emoq') emojiList(e.target.value); });
  document.addEventListener('keydown', e => { const box = $('emo'); if (e.key === 'Escape' && box && !box.hidden && e.target.closest && e.target.closest('#emo')) { e.preventDefault(); e.stopPropagation(); box.hidden = true; const b = document.querySelector('[data-wdrop="add"]'); if (b) b.focus(); } }, true);

