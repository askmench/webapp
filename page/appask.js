  /* ---------- an app that works on a post or a user asks for it first ----------
     The ledger says what each app takes (@AppInputs): a user, a post, both, or either. Opening such an app from the shelf
     opens this window: one search box for each thing it takes, and the app opens once each has been chosen. */
  let appShelf = new Map(), ain = { turn: 0, got: {} };
  function appEnter(x) {
    const p = ain.got.post ? ain.got.post.hashtag : '', u = ain.got.user ? ain.got.user.handle : '';
    const to = String(x.open).replace('{post}', encodeURIComponent(p)).replace('{user}', encodeURIComponent(u)).replace(/\{(Followers|Followings)\}/, (m, k) => encodeURIComponent(H(k)));
    const d = $('dlg'); if (d && d.open) d.close();
    if (to.startsWith('map:')) return treeMap({ name: x.name, cover: x.cover }, p);
    if (to.startsWith('ask:')) return composer({ reply: p, text: '@' + x.handle + ' ' });
    // the windows that write a post or a user are apps (Shervin, 12 December): each opens as its window, over the page
    if (to === 'new:post') return composer();
    if (to === 'new:user') return newUser(null);
    if (to.startsWith('edit:@')) return act('editUser', { k: 'user', user: u, own: !!ME && ME.handle.toLowerCase() === u.toLowerCase() });
    if (to.startsWith('edit:')) return composer({ edit: p });
    go(to);
  }
  function appAsk(x) {
    ain = { turn: 0, got: {} };
    const either = x.inputs === 'post|user', kinds = either ? ['any'] : [...new Set(x.inputs.split(' '))];
    const label = k => k === 'any' ? Tx('SayANoteOrASource', "A note or a source") : k === 'post' ? Tx('SayANote', "A note") : Tx('SayASource', "A source"), hint = k => k === 'any' ? Tx('SayTypeATitleAHashtagANameOrAnHandle87j5', "Type a title, a #hashtag, a name or an @handle") : k === 'post' ? Tx('SayTypeItsTitleOrItsHashtag7pxs', "Type its title or its #hashtag") : Tx('SayTypeANameOrAnHandle5p3b', "Type a name or an @handle");
    const d = dialog(x.name, coverIcon(x.cover, 'cube'), '<p class="say">' + esc(x.about || '') + '</p>'
      + kinds.map(k => '<div class="ainf" data-aink="' + k + '">' + fl('ain_' + k, label(k), '<input class="field" id="ain_' + k + '" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(hint(k)) + '" data-ainq="' + k + '">')
        + '<div class="ainres" role="listbox" aria-label="' + esc(label(k)) + '"></div></div>').join('')
      + (x.ai ? '<p class="hint">' + Hx('SayYourQuestionOpensAsAReplyToThatNoteWithRefer9r9f', "Your question opens as a reply to that note, with @{} referenced.", esc(x.handle)) + ' <a class="u" href="/@' + esc(x.handle) + '" data-ainprofile>' + Hx('SayConnectOrManage17gi', "Connect or manage @{}", esc(x.handle)) + '</a></p>' : '')
      + dlgEnd(Tx('SayOpen3uj6', "Open {}", x.name)), { appin: x.handle });
    d.querySelector('button[type=submit]').disabled = true;
  }
  const ainRow = (kind, x) => kind === 'user' ? '<button type="button" role="option" data-ainpick="user" data-v="' + esc(x.handle) + '" data-n="' + esc(x.name || x.handle) + '">' + avatar(x) + '<span><b>' + esc(x.name || x.handle) + '</b><small>@' + esc(x.handle) + '</small></span></button>'
    : '<button type="button" role="option" data-ainpick="post" data-v="' + esc(x.hashtag) + '" data-n="' + esc(x.title || '#' + x.hashtag) + '"><span class="av sq">#</span><span><b>' + esc(x.title || '#' + x.hashtag) + '</b><small>#' + esc(x.hashtag) + '</small></span></button>';
  document.addEventListener('input', async e => {
    const box = e.target.closest('[data-ainq]'); if (!box) return;
    const wrap = box.closest('.ainf'), res = wrap.querySelector('.ainres'), k = box.dataset.ainq, text = box.value.trim(), mine = ++ain.turn;
    delete ain.got[k === 'any' ? (ain.got.post ? 'post' : 'user') : k]; wrap.classList.remove('has'); ainReady();
    if (text.replace(/^[@#]/, '').length < 2) { res.innerHTML = ''; return; }
    let r = null; try { r = await get('/api/search?q=' + encodeURIComponent(text)); } catch (err) { /* nothing found */ }
    if (mine !== ain.turn || !res.isConnected) return;
    const users = k === 'post' ? [] : ((r && r.users) || []).slice(0, 5), posts = k === 'user' ? [] : ((r && r.posts) || []).slice(0, 5);
    res.innerHTML = users.map(u => ainRow('user', u)).join('') + posts.map(p => ainRow('post', p)).join('') || '<p class="dim">' + Hx('SayNothingByThatName5h6z', "Nothing by that name.") + '</p>';
  });
  function ainReady() {
    const f = document.querySelector('#dlg form[data-appin]'); if (!f) return;
    const x = appShelf.get(f.dataset.appin.toLowerCase()), need = x.inputs === 'post|user' ? [] : [...new Set(x.inputs.split(' '))];
    f.querySelector('button[type=submit]').disabled = x.inputs === 'post|user' ? !(ain.got.post || ain.got.user) : !need.every(k => ain.got[k]);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-appin]'), pick = e.target.closest('[data-ainpick]');
    if (t && t.matches('.app')) { const x = appShelf.get(t.dataset.appin.toLowerCase()); if (x) { e.preventDefault(); e.stopPropagation(); if (x.inputs) appAsk(x); else if (!ME) go(loginFor()); else appEnter(x); } return; }      // (an app that asks for nothing opens at once: a window that writes)
    if (e.target.closest('[data-ainprofile]')) { const d = $('dlg'); if (d) d.close(); return; }
    if (!pick) return;
    e.preventDefault();
    const wrap = pick.closest('.ainf'), box = wrap.querySelector('[data-ainq]'), kind = pick.dataset.ainpick;
    if (wrap.dataset.aink === 'any') { delete ain.got.post; delete ain.got.user; }
    ain.got[kind] = kind === 'post' ? { hashtag: pick.dataset.v } : { handle: pick.dataset.v };
    box.value = (kind === 'post' ? '#' : '@') + pick.dataset.v; wrap.classList.add('has');
    wrap.querySelector('.ainres').innerHTML = '<p class="ainok">' + icon('check') + ' ' + esc(pick.dataset.n) + '</p>';
    ainReady();
    const next = [...document.querySelectorAll('#dlg .ainf:not(.has) [data-ainq]')][0]; (next || document.querySelector('#dlg button[type=submit]')).focus();
  }, true);
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('#dlg form[data-appin]')) return;
    e.preventDefault();
    const x = appShelf.get(f.dataset.appin.toLowerCase()); if (x && !f.querySelector('button[type=submit]').disabled) appEnter(x);
  });

