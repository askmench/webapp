  /* ---------- name search ---------- */
  const markIn = (text, part) => { const i = text.toLowerCase().indexOf(part.toLowerCase()); return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + part.length)) + '</mark>' + esc(text.slice(i + part.length)); };
  function namesHtml(r) {
    const side = (key, sign, word, s) => {
      const headline = '<h2>' + pic(key, key === 'users' ? 'at' : 'hashtag') + '<span>' + esc(W(key)) + '</span>' + (s ? '<b>' + n(s.count) + '</b>' : r.totals ? '<b>' + n(r.totals[key]) + '</b>' : '') + '</h2>';
      if (!r.name) return headline + '<p class="nsnote">' + (r.totals ? n(r.totals[key]) + ' ' + Hx('SayAreTakenTypeANameToSeeWhetherYoursIs5wqi', "{} are taken. Type a name to see whether yours is.", word) : '') + '</p>';
      if (!s) return headline + '<p class="nsnote">' + Hx('SayNotLookedUpTheSearchIsSetToOnly9g0a', "Not looked up: the search is set to {} only.", (esc(W(key === 'users' ? 'posts' : 'users')))) + '</p>';
      const name = sign + r.name, there = s.taken;
      const verdict = !r.valid ? '<div class="nsv no">' + icon('times') + '<span>' + Hx('SayCannotBeA4lqj', "{} cannot be a", '<b>' + (esc(sign + r.q)) + '</b>') + ' ' + (key === 'users' ? Hx('SayHandle72zy', "handle") : Hx('SayHashtag97gj', "hashtag")) + '<small>' + esc(r.why) + '</small></span></div>'
        : there ? '<div class="nsv taken">' + icon('lock') + '<span>' + Hx('SayIsTaken2cfl', "{} is taken", '<b>' + (esc(sign + (there.handle || there.hashtag))) + '</b>') + '<small>' + (key === 'users' ? (there.app ? Hx('SayAnAppItsPageIs3pto', "An app: its page is /{}", (esc(there.handle.toLowerCase()))) : esc(there.name)) : there.limited && !there.title ? Hx('SayAPostOpenToSomeMembersOnly', "A post open to some members only") : esc(there.title || '') + ' · @' + esc(there.by)) + '</small></span></div>'
        : '<div class="nsv free">' + icon('check') + '<span>' + Hx('SayIsAvailable48fk', "{} is available", '<b>' + esc(name) + '</b>') + '<small>' + Hx('SayNo2ct3', "No {}.", (key === 'users' ? Hx('SayUserHoldsThisHandle2ac2', "user holds this handle") : Hx('SayPostHoldsThisHashtag3m5g', "post holds this hashtag"))) + '</small></span></div>';
      const rows = s.rows.map(x => key === 'users'
        ? '<a class="nsr" href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' + avatar({ cover: x.cover, name: x.name, handle: x.handle }) + '<span><b>@' + markIn(x.handle, r.name) + '</b><small>' + esc(x.name) + (x.app ? ' ' + Hx('SayApp3mab', "· app") : '') + '</small></span></a>'
        : '<a class="nsr" href="/' + esc(x.hashtag) + '"' + (x.limited && !x.title ? '' : ' data-glance="#' + esc(x.hashtag) + '"') + '><span class="av sq">' + (x.limited ? icon('lock') : '#') + '</span><span><b>#' + markIn(x.hashtag, r.name) + '</b><small>' + esc(x.title || (x.limited ? Tx('SayOpenToSomeMembersOnly', "Open to some members only") : '')) + '</small></span></a>').join('');
      return headline + verdict + (s.rows.length ? '<p class="nsnote">' + Hx('SayTaken97zk', "{} taken {} “{}”", (s.count > s.rows.length ? Hx('SayTheNearestOf32lt', "The nearest {} of {}", s.rows.length, n(s.count)) : n(s.count)), (s.count === 1 ? Hx('SayNameContains9sfr', "name contains") : Hx('SayNamesContain3jtc', "names contain")), esc(r.name)) + '</p><div class="nsl">' + rows + '</div>' : '');
    };
    return '<section class="nsside" aria-label="' + esc(W('users')) + '">' + side('users', '@', 'handles', r.users) + '</section><section class="nsside" aria-label="' + esc(W('posts')) + '">' + side('posts', '#', 'hashtags', r.posts) + '</section>';
  }
  let nsTurn = 0, nsWait = 0, nsKept = { key: null, r: null };      // nsKept: the last answer drawn, by the name and kind asked, so Name Search opens with it at once
  function namesAsk() {
    const box = $('nsq'), res = $('nsres'); if (!box || !res) return;
    const kind = (document.querySelector('[data-nsk][aria-pressed=true]') || { dataset: { nsk: 'all' } }).dataset.nsk, text = box.value.trim(), mine = ++nsTurn;
    history.replaceState(history.state, '', urlOf('names') + (text || kind !== 'all' ? '?' + new URLSearchParams({ ...(text ? { q: text } : {}), ...(kind !== 'all' ? { kind } : {}) }) : ''));
    get('/api/names?q=' + encodeURIComponent(text) + '&kind=' + kind).then(r => { if (!r) return; nsKept = { key: text + '|' + kind, r }; if (mine === nsTurn && $('nsres') === res) { const html = namesHtml(r); if (res.innerHTML !== html) res.innerHTML = html; } }).catch(() => {});
  }
  document.addEventListener('input', e => { if (e.target.id === 'nsq') { clearTimeout(nsWait); nsWait = setTimeout(namesAsk, 90); } });
  document.addEventListener('click', e => { const b = e.target.closest('[data-nsk]'); if (!b) return; document.querySelectorAll('[data-nsk]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); namesAsk(); const box = $('nsq'); if (box) box.focus(); });

