  // What each limiting mark asks of a reader, in words, for the reference it stands before. A post's author always reads it.
  function limitSay(mark, ref) {
    const you = !!ME && ref.toLowerCase() === '@' + ME.handle.toLowerCase(), who = you ? 'you (' + ref + ')' : ref;
    const say = { ';@': Tx('SayLockedToOnlyAndAnyonePlacedUnderCanReadThisP1fhc', "Locked to {}: only {}, and anyone placed under {}, can read this post, with its author.", who, (you ? 'you' : ref), (you ? 'you' : ref)),
      ':@': Tx('SayLockedOnlyPeoplePlacedUnderEveryUserThisPost948q', "Locked: only people placed under every user this post names with :@, {} among them, can read it, with its author.", ref),
      ',@': Tx('SayLockedAgainstNobodyPlacedUnderCanReadThisPos4cg1', "Locked against {}: nobody placed under {} can read this post.", who, ref),
      '.@': Tx('SayLockedNobodyPlacedUnderAllTheUsersThisPostNa81d3', "Locked: nobody placed under all the users this post names with .@, {} among them, can read it.", ref),
      ';#': Tx('SayLockedToReadersOfOnlyPeopleWhoHaveViewedOrAn0fwv', "Locked to readers of {}: only people who have viewed {}, or another post named with ;#, can read this post, with its author.", ref, ref),
      ':#': Tx('SayLockedOnlyPeopleWhoHaveViewedEveryPostNamedW2htf', "Locked: only people who have viewed every post named with :#, {} among them, can read this post, with its author.", ref),
      ',#': Tx('SayLockedAgainstReadersOfNobodyWhoHasViewedCanR6in3', "Locked against readers of {}: nobody who has viewed {} can read this post.", ref, ref),
      '.#': Tx('SayLockedNobodyWhoHasViewedAllThePostsNamedWith1639', "Locked: nobody who has viewed all the posts named with .#, {} among them, can read this post.", ref) };
    return say[mark] || '';
  }
  // A lock beside a restriction: hovering says what it asks, and a press (on a phone) shows it in a bubble beside it
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rlock]'), old = document.querySelector('.rlockbub');
    if (old && (!b || old.dataset.for === b.dataset.rlock)) { old.remove(); if (b) { e.preventDefault(); e.stopPropagation(); } return; }
    if (old) old.remove();
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const bub = document.createElement('div'); bub.className = 'rlockbub'; bub.setAttribute('role', 'status'); bub.dataset.for = b.dataset.rlock; bub.textContent = b.dataset.rlock;
    document.body.appendChild(bub);
    const r = b.getBoundingClientRect(), w = bub.offsetWidth;
    bub.style.left = Math.max(8, Math.min(r.left - 12, innerWidth - w - 8)) + 'px'; bub.style.top = (r.bottom + 6) + 'px';
  }, true);
  window.addEventListener('scroll', () => { const o = document.querySelector('.rlockbub'); if (o) o.remove(); }, { passive: true });
  // Every reference to a user or a post, in a line already escaped, drawn as a link in the colour of references: in a
  // post's words and in its title alike (Shervin, 12 December: "all user and post references within the post are
  // highlighted in blue"). `real`: the references the ledger resolved; without it every name is drawn.
  const REF_AT = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)([@#])([A-Za-z0-9][A-Za-z0-9._]{0,80})/g;
  // at: the post these words are of. A plain reference to an app that opens on a post leads to that app with this post in
  // it (Shervin, 14 December: "that reference in the preview should transform to a link to that app (where this post is
  // loaded) ... it's kind of like a shortcut"): where each app opens with a post is the ledger's (appsOnPost in server.js).
  // A pointer resting on it still shows the app's user.
  const appOnPost = (name, at) => { const to = at && (LEDGER.appsOnPost || {})[String(name).toLowerCase()]; return to ? to.replace('{post}', encodeURIComponent(at)) : ''; };
  const refsIn = (escaped, real, at) => escaped.replace(REF_AT, (all, lead, prefix, sign, typed) => {
    const name = typed.replace(/[._]+$/, ''), tail = typed.slice(name.length);     // a full stop after a name belongs to the sentence
    if (real && !real.has(sign + name) && !real.has((sign + name).toLowerCase())) return all;
    const why = limitSay(prefix + sign, sign + name);       // a reference that limits who reads the post: a lock beside it says how (Shervin, 8 December)
    const app = sign === '@' && !prefix ? appOnPost(name, at) : '';
    if (app) return lead + '<a class="at ref appref" href="' + esc(app) + '" data-glance="@' + name + '">' + sign + name + '</a>' + tail;
    return lead + '<a class="' + (sign === '#' ? 'tag' : 'at') + ' ref" href="/' + (sign === '@' ? '@' : '') + name + '">' + prefix + sign + name + '</a>'
      + (why ? '<button type="button" class="rlock" data-rlock="' + esc(why) + '" aria-label="' + esc(why) + '" title="' + esc(why) + '">' + icon('lock') + '</button>' : '') + tail;
  });
  // A post's title as it is shown: its references drawn as they are in its words
  const titleOf = p => { const t = p.title || '#' + p.hashtag; return p.title ? refsIn(esc(t), p.known ? new Set([...p.known, ...p.known.map(k => k.toLowerCase())]) : null) : esc(t); };
  // Where a long post is cut for its preview (Shervin, 12 December): never inside a reference to a user or a post, nor
  // inside an address. The cut moves to just before the reference, or just after it when before would leave too little,
  // and then back to the end of a line or a word where one is near. { text, cut }: the words shown and whether any were left out.
  function shortOf(text, most) {
    const t = String(text || '');
    if (t.length <= most) return { text: t, cut: false };
    let at = most;
    const spans = [];
    for (const m of t.matchAll(/(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9][A-Za-z0-9._]{0,80})/g)) spans.push([m.index + m[1].length, m.index + m[0].length]);
    for (const m of t.matchAll(/https?:\/\/\S+/g)) spans.push([m.index, m.index + m[0].length]);
    for (const [from, to] of spans) if (at > from && at < to) { at = from >= most * 0.6 ? from : to; break; }
    if (at >= t.length) return { text: t, cut: false };
    const line = t.lastIndexOf('\n', at), space = Math.max(t.lastIndexOf(' ', at), t.lastIndexOf('\t', at));
    if (line > at * 0.75) at = line; else if (space > at * 0.85) at = space;      // end on a line or a word, where one is near
    for (const [from, to] of spans) if (at > from && at < to) at = from;          // (never back inside one)
    return { text: t.slice(0, at).trimEnd() + '…', cut: true };
  }
  // A long post's preview opens where it stands: Show more puts the whole of it in place of the preview, without going into the post
  const longPosts = new Map();
  const moreBtn = (key, keep) => '<button type="button" class="linkish pmore" data-pmore="' + esc(key) + '"' + (keep ? ' data-keep="1"' : '') + '>' + Hx('SayShowMore', "Show more") + '</button>';
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pmore]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const p = longPosts.get(b.dataset.pmore), box = b.closest('.text'); if (!p || !box) return;
    if (p.embedsCut && p.hashtag) {                         // a list sent only some of the posts it leads on to: the rest are read from its page first
      if (b.disabled) return; b.disabled = true;
      return ask('/api/post/' + encodeURIComponent(p.hashtag) + '?inside=1').then(r => {
        if (r && Array.isArray(r.embeds)) p.embeds = r.embeds;
        p.embedsCut = false; b.disabled = false; if (b.isConnected) b.click(); });
    }
    const body = rich(p.text, p.known, p.files, undefined, b.dataset.keep ? undefined : dropOf(p), embedsOf(p, EMB_CARD), p.hashtag), rest = box.parentNode.querySelector(':scope > .pmedia');
    b.remove(); box.querySelector('.pbody').innerHTML = body.html;
    if (rest) rest.innerHTML = mediaOf(p, body.media);
    const leads = box.parentNode.querySelector(':scope > .leads');      // what it leads on to, by title: the ones now shown inside it go
    if (leads) { for (const a of leads.querySelectorAll('a.tag')) if (body.embedded.has(a.getAttribute('href').slice(1).toLowerCase())) a.closest('li').remove(); if (!leads.children.length) leads.remove(); }
  }, true);
  // The posts a post leads on to, shown inside it (Shervin, 14 December 2026: "In a post, if there are immediate hashtag
  // references, their content should be visible with an indentation, and the user should be able to toggle each hashtag
  // reference's content open and closed. By default, it's open"). The server sends them with the post (embedsOf in
  // server.js): each one stands under the line that references it, indented, the line itself at the top with a toggle on
  // its left, then the post's title, then the rest of its words, its photos and its videos. One level: what a post shown
  // inside another leads on to stays a link. Every post view has them: the post's page, the conversation above it, its
  // replies, feeds, profiles, saved posts, search. A site's home page, Focus and chats read posts their own way.
  const EMB_CARD = 280, EMB_PAGE = 1500;                    // how much of a post shown inside another is shown before Show more: in a list, and on the post's own page
  const embedsOf = (p, most) => p && p.embeds && p.embeds.length ? { map: new Map(p.embeds.map(e => [String(e.hashtag).toLowerCase(), { ...e, inside: true }])), at: String(p.hashtag || '').toLowerCase(), by: p.author ? p.author.id : 0, most } : null;
  const embShut = new Set();                                // the ones the reader closed, so the page keeps them closed when it is drawn again
  const embSay = (shut, tag) => shut ? Tx('SayShowWhatSays7n09', "Show what #{} says", tag) : Tx('SayHideWhatSays0agc', "Hide what #{} says", tag);
  // the posts a line references that are shown inside: each once in a post, where it is first referenced, and only a plain #
  // (no mark): the reference that leads on to it
  const embedsIn = (line, real, E, shown) => { const out = [];
    for (const m of line.matchAll(/(^|[\s(\[{"'])#([A-Za-z0-9][A-Za-z0-9._]{0,80})/g)) {
      const name = m[2].replace(/[._]+$/, ''), k = name.toLowerCase(), e = E.map.get(k);
      if (!e || shown.has(k) || (real && !real.has('#' + name) && !real.has('#' + k))) continue;
      shown.add(k); out.push(e);
    }
    return out; };
  function embedBlock(e, line, E) {                          // line: the line that references it, drawn, when it is that reference alone (and what it says of it)
    const key = E.at + '>' + String(e.hashtag).toLowerCase(), shut = embShut.has(key), other = e.author && E.by && e.author.id !== E.by;
    const top = line || '<a class="tag ref" href="/' + esc(e.hashtag) + '">#' + esc(e.hashtag) + '</a>';
    const inner = e.closed ? '<p class="dim">' + icon('lock') + ' ' + Hx('SayIsOpenToSomeMembersOnly8bor', "#{} is open to some members only.", esc(e.hashtag)) + '</p>'
      : (() => { const b = cardBody(e, E.most, true); return '<div class="text"><p class="t">' + titleOf(e) + '</p>' + b.html + '</div>' + b.media; })();
    return '<div class="emb' + (shut ? ' shut' : '') + '" data-go="/' + esc(e.hashtag) + '" data-emb="' + esc(key) + '">'
      + '<div class="embh"><button type="button" class="embt" data-embt="' + esc(e.hashtag) + '" aria-expanded="' + (shut ? 'false' : 'true') + '" aria-label="' + esc(embSay(shut, e.hashtag)) + '" title="' + esc(embSay(shut, e.hashtag)) + '">' + icon('chevron-down') + '</button>'
      + '<p>' + top + (other ? '<span class="embby">' + avatar(e.author, 's') + '<span>' + esc(e.author.name || e.author.handle) + '</span></span>' : '') + '</p></div>'
      + '<div class="embb">' + inner + '</div></div>';
  }
  // Expand all and Minimize all (Shervin, 14 December: "add a button at the top to expand all and minimize all, because
  // initially it's expanded all. That expand all/minimize all menu should pop up only when the user starts expanding or
  // starts minimizing the first item ... in light gray at the very top of the menu"): one light gray line above the first
  // post shown inside a post that shows two or more, hidden until its reader opens or closes one of them, and kept from
  // then on as the page is drawn again. The one that would change nothing is dimmed.
  const embTouched = new Set();                             // the posts whose reader has opened or closed one shown inside them
  const embAllSays = () => [Tx('SayExpandAll', "Expand all"), Tx('SayMinimizeAll', "Minimize all")];
  function embAllBar(E, tags) {
    const shut = [...tags].filter(t => embShut.has(E.at + '>' + t)).length, [open, close] = embAllSays();
    return '<div class="emball" data-emball="' + esc(E.at) + '"' + (embTouched.has(E.at) ? '' : ' hidden') + '>'
      + '<button type="button" data-emball-do="open"' + (shut ? '' : ' disabled') + '>' + icon('chevron-down') + '<span>' + esc(open) + '</span></button>'
      + '<button type="button" data-emball-do="shut"' + (shut < tags.size ? '' : ' disabled') + '>' + icon('chevron-up') + '<span>' + esc(close) + '</span></button></div>';
  }
  const embSet = (box, shut) => {                           // one post shown inside, opened or closed
    box.classList.toggle('shut', shut);
    const b = box.querySelector(':scope > .embh > .embt');
    if (b) { b.setAttribute('aria-expanded', shut ? 'false' : 'true'); b.setAttribute('aria-label', embSay(shut, b.dataset.embt)); b.title = embSay(shut, b.dataset.embt); }
    if (shut) embShut.add(box.dataset.emb); else embShut.delete(box.dataset.emb);
  };
  const embAllSync = (host, held) => {                      // the bar of the post these are shown inside: shown, and the one that would do nothing dimmed
    const bar = host && host.querySelector(':scope > .emball'); if (!bar) return;
    embTouched.add(bar.dataset.emball);
    if (bar.hidden) {                                       // appearing, it does not move what was just pressed from under the pointer
      const was = held ? held.getBoundingClientRect().top : 0;
      bar.hidden = false;
      if (held) { const moved = held.getBoundingClientRect().top - was; if (moved) window.scrollBy(0, moved); }
    }
    const all = host.querySelectorAll(':scope > .emb'), shut = host.querySelectorAll(':scope > .emb.shut').length;
    bar.querySelector('[data-emball-do=open]').disabled = !shut;
    bar.querySelector('[data-emball-do=shut]').disabled = shut >= all.length;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-embt]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();                // a press on the toggle is not a press on the post around it
    const box = b.closest('.emb'); if (!box) return;
    embSet(box, !box.classList.contains('shut'));
    embAllSync(box.parentNode, b);
  }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-emball-do]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();                // nor is a press on Expand all or Minimize all
    const bar = b.closest('.emball'), host = bar && bar.parentNode; if (!host) return;
    for (const box of host.querySelectorAll(':scope > .emb')) embSet(box, b.dataset.emballDo === 'shut');
    embAllSync(host);
    const other = bar.querySelector('button:not([disabled])'); if (other && document.activeElement === b) other.focus();      // the button pressed is now dimmed: the other one takes the focus
  }, true);
  // a post's words as a card shows them: the whole of them, or a preview cut cleanly with Show more under it
  function cardBody(p, most, keep) {                       // keep: no line is left out to be shown otherwise (a reply above a post shows no quotes or polls)
    const short = shortOf(p.text, most), body = rich(short.text, p.known, p.files, undefined, keep ? undefined : dropOf(p), embedsOf(p, EMB_CARD), p.hashtag);
    if (!short.cut && !p.embedsCut) return { html: body.html, media: mediaOf(p, body.media), embedded: body.embedded };      // (a list that sent only some of the posts it leads on to: Show more brings the rest)
    const key = (p.inside ? 'in:' : '') + String(p.id || p.hashtag); longPosts.set(key, p);      // (a post shown inside another has a key of its own: it carries nothing inside it)
    return { html: '<div class="pbody">' + body.html + '</div>' + moreBtn(key, keep), media: '<div class="pmedia">' + mediaOf(p, body.media) + '</div>', embedded: body.embedded };
  }
  function rich(text, known, files, minimal, drop, E, at) {           // known: the references the ledger resolved; without it every name is linked. files: the post's photos and videos. E: the posts shown inside it (embedsOf)
    const real = known ? new Set(known) : null, byHandle = new Map((files || []).map(f => [String(f.handle || '').toLowerCase(), f])), placed = new Set(), out = [], embedded = new Set();
    let group = [], firstIn = -1;
    const hides = ME && Array.isArray(ME.hides) && ME.hides.length ? new Set(ME.hides) : null;
    const flush = () => { if (group.length) { out.push(mediaBlock(group)); group = []; } };
    for (const line of String(text || '').split('\n')) {
      const t = line.trim(), m = /^@([A-Za-z0-9]{1,80})(?:\s|$)/.exec(t), f = m && byHandle.get(m[1].toLowerCase());
      if (hides && m && hides.has(m[1].toLowerCase())) continue;      // what an answer took, for a member who chose not to be shown it (AI Settings, @AIShowCost): the line stays on the ledger
      if (f && f.handle && !placed.has(f.handle)) { placed.add(f.handle); group.push(minimal === 'chat' ? { ...f, handle: '' } : f); continue; }      // in a chat a photo is shown without the user that stands for it
      if (MEDIA.test(t)) { group.push({ url: t, kind: isVideo(t) ? 'video' : 'photo', handle: '', says: '' }); continue; }
      if (!t && group.length) continue;                      // a blank line between two of them keeps them together
      if (drop && drop.has(t.toLowerCase())) continue;     // shown otherwise: a quoted post beneath the words, a poll's options as the poll
      // a home page leaves out every line that is only references, with no words of its own around them (Shervin, 8 December)
      if (minimal === 'home') { if (/^(?:[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9._]+[ \t]*)+$/.test(t)) continue; if (!t && (!out.length || /^<p>\s*<\/p>$/.test(out[out.length - 1]))) continue; }
      else if (minimal === 'chat' ? /^;@[A-Za-z0-9_]+$/.test(t) : minimal && (/^([+\-!?:;.,|=_~^*][@#][A-Za-z0-9]|[@#][A-Za-z0-9._]+$)/.test(t) || (minimal === 'task' && (dueLine().test(t) || /^(?:[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9._]+[ \t]*)+$/.test(t))))) continue;      // a chat leaves out only the lines that say who it is for; a task, the lines its fields show
      flush();
      const drawn = refsIn(esc(line), real, minimal ? '' : at).replace(/(^|\s)(https?:\/\/[^\s<]+)/g, (all, lead, url) => lead + '<a href="' + url + '" rel="noopener nofollow" target="_blank">' + url.replace(/^https?:\/\//, '').slice(0, 48) + '</a>');
      const inside = E && !minimal ? embedsIn(line, real, E, embedded) : [];
      if (inside.length) {                                 // the posts it references, each under it; a line that is one of them alone is that post's top line
        const alone = inside.length === 1 && new RegExp('^#' + inside[0].hashtag + '(?![A-Za-z0-9])', 'i').test(t);
        if (!alone) out.push('<p>' + drawn + '</p>');
        if (firstIn < 0) firstIn = out.length;
        for (const e of inside) out.push(embedBlock(e, alone ? drawn : '', E));
        continue;
      }
      out.push('<p>' + drawn + '</p>');
    }
    flush();
    if (minimal === 'home') while (out.length && /^<p>\s*<\/p>$/.test(out[out.length - 1])) out.pop();      // and no empty lines left after them
    if (firstIn >= 0 && embedded.size > 1) out.splice(firstIn, 0, embAllBar(E, embedded));
    return { html: out.join(''), media: (files || []).filter(f => !placed.has(f.handle)), embedded };      // media: the photos and videos it did not place; embedded: the posts shown inside it
  }
  const via = v => v && v.name ? '<span class="via">' + (v.mark ? '<code>' + esc(v.mark) + '</code>' : '') + esc(v.name) + '</span>' : '';
  // The lines of a post shown otherwise than as text: the posts it quotes, and a poll's options and marks
  const insideOf = p => new Set((p.embeds || []).map(e => String(e.hashtag).toLowerCase()));      // the posts shown inside it: a quote among them is shown there, not beneath
  const dropOf = p => { const ins = insideOf(p), d = new Set((p.quoting || []).filter(x => !ins.has(x.hashtag.toLowerCase())).map(x => '#' + x.hashtag.toLowerCase()));
    if (p.poll) { for (const o of p.poll.options) d.add('#' + o.hashtag.toLowerCase()); for (const h of [H('Poll'), 'SingleChoice', 'MultipleChoice']) if (h) d.add('@' + h.toLowerCase()); }
    return d.size ? d : null; };
  // A quoted post, beneath the words that quote it (Shervin, 8 December)
  const quotesOf = p => (p.quoting || []).filter(x => !insideOf(p).has(x.hashtag.toLowerCase())).map(x => '<a class="qpost" href="/' + esc(x.hashtag) + '"><span class="qwho">' + avatar(x.author, 's') + '<b>' + esc(x.author.name || x.author.handle) + '</b><span>@' + esc(x.author.handle) + '</span></span><span class="qt">' + esc(x.title) + '</span></a>').join('');
  // A poll (Shervin, 8 December): its options, voted on where it is read. How many chose each is shown once the reader
  // has voted, and to its author; a vote can be changed by pressing another option.
  const pollOf = p => { const P = p.poll; if (!P) return '';
    const own = !!ME && !!p.author && ME.id === p.author.id;
    return '<div class="poll' + (own ? ' shown' : '') + '" data-poll="' + esc(p.hashtag) + '" data-pid="' + p.id + '"' + (P.multi ? ' data-multi="1"' : '') + ' data-voters="' + (P.voters || 0) + '" data-was="[]">'
      + '<p class="pq">' + pic('Poll', 'square-poll-horizontal') + '<span>' + (P.multi ? Hx('SayChooseAnyThatApply', "Choose any that apply") : Hx('SayChooseOne', "Choose one")) + '</span></p>'
      + P.options.map(o => '<button type="button" class="pch" data-pick="' + esc(o.hashtag) + '" data-votes="' + (o.votes || 0) + '" aria-pressed="false"><span class="pbar"></span><span class="pt">' + esc(o.title) + '</span><b class="pp"></b></button>').join('')
      + '<div class="pfoot"><span class="pvoters"></span>' + (P.multi ? '<button type="button" class="btn small" data-pvote hidden>' + Hx('SayVote', "Vote") + '</button>' : '') + '</div></div>'; };
  // What an AI app proposed through one of the reader's connections, on the answer that carries it (acts.js; Shervin,
  // 9 December): what would be done, the lines that would go and come, who proposed it through what, and where it stands.
  // Nothing of it has been done: the member who asked approves or declines it here, and an approved one is carried out at once.
  const askedState = s => s === 'done' ? Hx('SayCarriedOut', "Carried out") : s === 'refused' ? Hx('SayNotTaken', "Not taken") : s === 'declined' ? Hx('SayDeclined', "Declined") : Hx('SayWaitsForYou', "Waits for you");
  const askedWhat = w => w === 'new' ? Hx('SayNewFile1prq', "new file") : w === 'deleted' ? Hx('SayDeleted61l6', "deleted") : w === 'given' ? Hx('SayIsCalledWith4mrx', "is called with") : Hx('SayChanged31lo', "changed");
  const askedRow = a => '<div class="ask ' + esc(a.state) + '" data-n="' + Number(a.n) + '">'
    + '<p class="aq">' + pic('PMSActions', 'list-check') + '<b>' + esc(a.says) + '</b></p>'
    + '<p class="am">' + (a.by ? Hx('SayProposedThisThrough81ib', "{} proposed this through {}", '<a href="/@' + esc(a.by.handle) + '">@' + esc(a.by.handle) + '</a>', '<a href="/@' + esc(a.connection) + '">@' + esc(a.connection) + '</a>') : Hx('SayProposedThrough0j0t', "Proposed through {}", '<a href="/@' + esc(a.connection) + '">@' + esc(a.connection) + '</a>'))
      + ' · <span class="ast">' + askedState(a.state) + '</span></p>'
    + (a.shows && a.shows.length ? '<details class="adiff"' + (a.state === 'waiting' ? ' open' : '') + '><summary>' + (a.shows.every(f => f.what === 'given') ? Hx('SayWhatItIsGiven', "What it is given") : a.shows.length === 1 ? Hx('Say1File2zy8', "1 file") : Hx('SayFiles6jo0', "{} files", a.shows.length)) + '</summary>'
      + a.shows.map(f => '<div class="af"><p><b>' + esc(f.path) + '</b> <span class="dim">' + askedWhat(f.what) + '</span></p>' + (f.lines && f.lines.length ? '<pre>' + f.lines.map(l => '<span class="' + (l[0] === '+' ? 'add' : l[0] === '-' ? 'del' : '') + '">' + esc(l) + '</span>').join('\n') + '</pre>' : '') + '</div>').join('') + '</details>' : '')
    + '<p class="as"' + (a.said ? '' : ' hidden') + '>' + esc(a.said || '') + '</p>'
    + (a.can ? '<div class="abtn"><button type="button" class="btn small" data-askdo="1">' + icon('check') + ' ' + Hx('SayApproveAndRun', "Approve and run") + '</button><button type="button" class="btn small line" data-askdo="0">' + Hx('SayDecline', "Decline") + '</button></div>' : '')
    + '</div>';
  /* What stands at a note its writer asked an AI with (ai.js, standingAt; Shervin, 22 December 2026, 1:27 pm: "An answer cut off
     by a deploy, or a key out of credit: what do I see, and what happens next?"): the answers on their way, and the AIs that
     did not answer, each with why and a press that asks it once more. Its writer alone is shown it, on the note's own page. */
  function aisOf(p) {
    const a = p.ais; if (!a) return '';
    const RULE = { aineversend: 'AINeverSend', aibudgetanswer: 'AIBudgetAnswer', aibudgetspent: 'AIBudgetSpent', aiappbudget: 'AIAppBudget', aimodelbudget: 'AIModelBudget', aiaskedby: 'AIAskedBy', aiquiethours: 'AIQuietHours' };
    const who = x => '<b>' + esc(x.name) + '</b>', why = x => esc(RULE[x.why] ? W(RULE[x.why]) : menuSay('AIAnswerTroubles', x.why === 'againloop' ? 'again' : ['credit', 'busy', 'key', 'empty', 'batch', 'restart', 'again'].includes(x.why) ? x.why : 'error'));
    return '<div class="aist" aria-live="polite">' + a.coming.map(x => '<p class="aion"><span class="pagespin" aria-hidden="true"></span><span>' + Hx('SayIsAnswering5qcj', "{} is answering…", who(x)) + '</span></p>').join('')
      + a.lost.map(x => '<p class="ailost">' + icon('triangle-exclamation') + '<span>' + (RULE[x.why] ? Hx('SayWasNotAsked3vou', "{} was not asked: {}.", who(x), why(x)) : Hx('SayDidNotAnswer1x4t', "{} did not answer: {}.", who(x), why(x))) + '</span></p>').join('')
      + (a.lost.some(x => x.again) ? '<p><button type="button" class="btn small line" data-aiagain="' + esc(p.hashtag) + '">' + Hx('SayAskAgain', "Ask again") + '</button></p>' : '') + '</div>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aiagain]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); b.disabled = true;
    const r = await post('/api/ai/again', { post: b.dataset.aiagain }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    if (r.stopped) toast(Tx('SayNotSentToAnAIItHolds16zj', ". Not sent to an AI: it holds \u201c{}\u201d ({})", r.stopped.word, r.stopped.field).replace(/^\. /, ''));
    else if ((r.held || []).length) toast(r.held.map(h => '@' + h.handle + ': ' + h.why).join('. '));
    render();
  });
  const askedOf = p => !p.asked || !p.asked.length ? '' : '<div class="asked" data-asked="' + Number(p.id) + '">' + p.asked.map(askedRow).join('') + '</div>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('.asked [data-askdo]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const row = b.closest('.ask'), box = b.closest('.asked'), approve = b.dataset.askdo === '1';
    if (!row || !box || row.classList.contains('busy')) return;
    row.classList.add('busy');
    const r = await post('/api/pms/act', { post: Number(box.dataset.asked), n: Number(row.dataset.n), approve }).catch(() => null);
    row.classList.remove('busy');
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    row.className = 'ask ' + r.state;
    const st = row.querySelector('.ast'), said = row.querySelector('.as'), btns = row.querySelector('.abtn'), diff = row.querySelector('.adiff');
    if (st) st.innerHTML = askedState(r.state);
    if (said && r.said) { said.textContent = r.said; said.hidden = false; }
    if (btns) btns.remove();
    if (diff) diff.open = false;
  });
  function pollPaint(el) {
    const opts = [...el.querySelectorAll('[data-pick]')], voters = Number(el.dataset.voters) || 0, total = opts.reduce((a, b) => a + (Number(b.dataset.votes) || 0), 0), shown = el.classList.contains('shown');
    for (const b of opts) { const v = Number(b.dataset.votes) || 0, pct = total ? Math.round(v * 100 / total) : 0;
      b.querySelector('.pbar').style.width = shown ? pct + '%' : '0'; b.querySelector('.pp').textContent = shown ? pct + '%' : ''; b.title = shown ? v + (v === 1 ? ' ' + Tx('SayVote3vzp', "vote") : ' ' + Tx('SayVotes0qb9', "votes")) : ''; }
    el.querySelector('.pvoters').textContent = voters + (voters === 1 ? ' ' + Tx('SayPersonVoted61nl', "person voted") : ' ' + Tx('SayPeopleVoted8cpj', "people voted")) + (shown || !ME ? '' : ' ' + Tx('SayVoteToSeeTheResults5682', "· vote to see the results"));
  }
  function card(p, bare, menu) {                          // bare: without the row of counts under it, as on a home page; menu: which of the ledger's dropdowns it carries
    const body = cardBody(p, 420);
    return '<article class="post" data-go="/' + esc(p.hashtag) + '">' + '<a href="/@' + esc(p.author.handle) + '" aria-label="' + esc(p.author.name) + '">' + avatar(p.author) + '</a><div>'
      + (bare === true || p.locked ? '' : dd(typeof menu === 'string' ? menu : 'post', { post: p.hashtag, mine: !!ME && ME.id === p.author.id, ...(p.answered ? { told: 1 } : {}), ...(p.link && p.of ? { user: p.of, own: !!ME && ME.handle === p.of, link: p.link, on: true } : {}) }))
      + (p.via ? '<div class="ctx">' + via(p.via) + '</div>' : '')
      + (p.why ? '<div class="ctx why">' + pic('WhyThisPost', 'circle-question') + '<span>' + esc(p.why) + '</span>' + (p.fewer ? '<button type="button" class="linkish" data-fewer="' + esc(p.hashtag) + '">' + esc(W('ShowFewer')) + '</button>' : '') + '</div>' : '')
      + (p.hidden ? '<div class="val dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</div>' : p.said ? '<div class="val">' + esc(p.said) + '</div>' : '')      // what the link itself says: the rest of the line that references the user
      + '<div class="who"><b>' + esc(p.author.name || p.author.handle) + '</b><span>@' + esc(p.author.handle) + ' · ' + ago(p.time) + langOf(p) + (p.pinned ? ' ' + Hx('SayPinned6pov', "· Pinned") : '') + (p.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div>'
      + '<div class="text"><p class="t">' + (p.locked ? icon('lock') + ' ' : '') + titleOf(p) + '</p>' + (p.closed ? '<p class="dim">' + Hx('SayPrivateOnlyItsAuthorAndThePeopleItNamesCanRe02r7', "Private: only its author and the people it names can read it.") + '</p>' : body.html) + '</div>' + body.media + pollOf(p) + askedOf(p) + quotesOf(p)
      // what it leads on to, by title: an AI's answer shows the ideas it was divided into, each a post of its own
      + ((leads => leads.length ? '<ol class="leads">' + leads.map(x => '<li><a class="tag" href="/' + esc(x.hashtag) + '">' + esc(x.title) + '</a></li>').join('') + '</ol>' : '')((p.leads || []).filter(x => !(body.embedded || new Set()).has(String(x.hashtag).toLowerCase()))))
      + (bare === true || p.locked ? '' : actsOf(p))
      + '</div></article>';
  }
  // A post on a site's home page (Shervin, 8 December): its title and its words, whole and larger, nothing above them (no
  // author, handle, time or kind) and no row under them. The whole post is a link to it; a post that starts a walk
  // opens the walk itself, in Focus.
  function homeCard(p) {
    const body = rich(p.text, p.known, p.files, 'home'), walk = !!(p.starts && p.counts && p.counts.next), title = p.title || '#' + p.hashtag;
    return '<article class="post hpost" data-go="/' + esc(p.hashtag) + '"' + (walk ? ' data-start="' + esc(p.hashtag) + '"' : '') + ' tabindex="0" role="link" aria-label="' + esc((walk ? W('start') + ': ' : '') + title) + '">'
      + '<div class="text"><p class="t">' + (p.locked ? icon('lock') + ' ' : '') + titleOf(p) + '</p>' + (p.closed ? '<p class="dim">' + Hx('SayPrivateOnlyItsAuthorAndThePeopleItNamesCanRe02r7', "Private: only its author and the people it names can read it.") + '</p>' : body.html) + '</div>'
      + mediaOf(p, body.media) + (walk ? '<span class="hgo">' + icon('play') + '<span>' + esc(W('start')) + '</span></span>' : '') + '</article>';
  }
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('article.hpost')) { e.preventDefault(); e.target.click(); } });
  // The row under a post. Reply, like and save are the ledger's own types (Public Reply, Vote Up, Save): each button wears
  // that type's name, shows how many the post has, and is pressed by a member to add theirs or take it back.
  const pressBtn = (verb, on, ic, count, label, at) => '<button type="button" class="actb ' + verb + '" data-act="' + verb + '" ' + at + ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(ic + (on ? '-on' : '')) + (count === null ? '' : '<b>' + num(count) + '</b>') + '</button>';
  // First in the row, where a post leads somewhere: how many posts follow it, and a press opens the tree it starts.
  // A post that leads nowhere keeps the place empty, so the rest of the row lines up from post to post.
  // a post not in English says which language it is in, beside its time: the language is a user the post references
  // A post's translations, each by the AI that made it, and the way to ask for one: only for a member with an AI app of
  // their own connected, since the translation is made with their key.
  let transFor = null;
  const transBar = p => (!p.translations || !p.translations.length) && !(p.translators || []).length ? '' : '<div class="trn">' + icon('language')
    + (p.translations.length ? '<span>' + (p.translations.length === 1 ? Hx('SayTranslation', "Translation") : Hx('SayTranslations', "Translations")) + ': ' + p.translations.map(t => '<a href="/' + esc(t.hashtag) + '" lang="' + esc(t.lang.code || '') + '" title="' + Hx('SayBy2a9v', "By @{}", esc(t.by.handle)) + '">' + esc(t.lang.name) + '</a>').join(', ') + '</span>' : '')
    + ((p.translators || []).length ? '<button type="button" class="btn line small" data-translate="' + esc(p.hashtag) + '">' + Hx('SayTranslate', "Translate") + '</button>' : '') + '</div>';
  // A pack (brief.js; Shervin, 10 December): a post that mentions @AIPacks bundles the instructions, skills, memories and
  // documents it leads to. Under it: how many of each, by the names the ledger gives the kinds, and one press that
  // writes a copy of each as the reader's own. Saving the pack, with the button every post has, uses it as its maker keeps it.
  const packKinds = items => { const by = new Map(); for (const x of items) by.set(x.name, (by.get(x.name) || 0) + 1); return [...by].map(([name, c]) => n(c) + ' ' + name).join(', '); };
  const packBar = p => !p.pack || !p.pack.items.length ? '' : '<div class="trn pkb">' + pic('AIPacks', 'box-open') + '<span>' + esc(W('AIPacks')) + ': ' + esc(packKinds(p.pack.items)) + '</span>'
    + (ME && !p.pack.mine ? '<button type="button" class="btn line small" data-packcopy="' + esc(p.hashtag) + '">' + Hx('SayCopyThisPack', "Copy this pack") + '</button>' : '') + '</div>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-packcopy]'); if (!b || !ME || b.disabled) return;
    e.preventDefault();
    const p = transFor && transFor.hashtag === b.dataset.packcopy ? transFor : null; if (!p || !p.pack) return;
    const todo = p.pack.items.filter(x => !x.own && !x.copy), have = p.pack.items.length - todo.length;
    if (!(await sure(Tx('SayCopyThisPack4s3v', "Copy this pack?"), Tx('SayCopy', "Copy"), (todo.length ? Tx('SayWrittenAsYoursEachJoinedToItsOriginal6sqr', "Written as yours, each joined to its original: {}.", packKinds(todo)) : Tx('SayEveryPostInItIsYoursAlreadyOnlyThePackItself85j1', "Every post in it is yours already: only the pack itself is written.")) + (have && todo.length ? ' ' + Tx('SayYouHaveAlready03x5', "{} you have already.", n(have)) : '')))) return;
    b.disabled = true;
    const r = await post('/api/packs/copy', { post: p.hashtag }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
    go('/' + r.hashtag); toast(Tx('SayCopiedPostsWrittenAsYours5h58', "Copied: {} posts written as yours", n(r.wrote)), '/' + r.hashtag, '#' + r.hashtag);
  });
  // A workflow (ai.js; Shervin, 10 December): under its post, how many steps it has, and for its writer what its latest run came to
  const flowBar = p => !p.flow ? '' : '<div class="trn pkb">' + pic('AIWorkflow', 'diagram-next') + '<span>' + esc(W('AIWorkflow')) + ': ' + (p.flow.steps === 1 ? Hx('Say1Step0div', "1 step") : Hx('SaySteps4j5b', "{} steps", n(p.flow.steps))) + '</span>'
    + (p.flow.runs && p.flow.runs.length ? '<span class="flr">' + Hx('SayLastRun7jzt', "Last run ({}): {}", ago(p.flow.runs[0].at), esc(p.flow.runs[0].says)) + '</span>' : p.flow.mine ? '<span class="dim">' + Hx('SayReplyToItToRunItOnYourReply8i8t', "Reply to it to run it on your reply.") + '</span>' : '') + '</div>';
  // A ranking (rank.js on the server; Shervin, 11 December): the things a post asked several AI apps to rank, the place
  // each answer gave each thing, and each thing's average place, best first. Every cell is the value of a line on the
  // ledger: an answer's own "@thing 2". A reply that gives places in such lines is a column like any model's.
  const rankBar = p => { const R = p.ranking; if (!R || !R.things || !R.things.length) return '';
    const n = R.things.filter(t => t.place !== null).length || R.things.length;
    const head = c => '<th scope="col"' + (c.here ? ' class="here"' : '') + '><a href="/' + esc(c.hashtag) + '" title="' + esc(c.name) + '">' + avatar(c, 's') + '<span>' + esc(c.name) + '</span></a></th>';
    const row = t => '<tr' + (t.place === 1 ? ' class="top"' : '') + '>' + menuCells('RankingColumns', { thing: '<th scope="row"><a href="/@' + esc(t.handle) + '" data-glance="@' + esc(t.handle) + '">' + esc(t.name) + '</a>' + (t.facts ? '<small>' + esc(t.facts) + '</small>' : '') + '</th>',
      place: '<td class="rkp">' + (t.place === null ? '' : '<b>' + Number(t.place) + '</b>') + '</td>',
      mean: '<td class="rkm">' + (t.mean === null ? '' : esc(t.mean) + '<span class="rkb" aria-hidden="true"><i style="width:' + Math.max(4, Math.round((n - Number(t.mean) + 1) / n * 100)) + '%"></i></span>') + '</td>' })
      + R.columns.map((c, i) => { const v = t.ranks[i]; return '<td class="' + (v === 1 ? 'one' : '') + (c.here ? ' here' : '') + '">' + (v === null || v === undefined ? '' : Number(v)) + '</td>'; }).join('') + '</tr>';
    return '<div class="card rkc"><h2>' + pic('AIRanking', 'list') + ' ' + esc(W('AIRanking')) + '</h2>'
      + (R.of ? '<p class="dim rkn">' + Hx('SayThisPostIsPartOfTheRankingAskedFor3nn4', "This post is part of the ranking {} asked for.", '<a class="tag" href="/' + esc(R.of) + '">' + esc(R.of) + '</a>') + '</p>' : '')
      + '<div class="utw"><table class="utab rkt"><thead><tr>' + menuHeads('RankingColumns') + R.columns.map(head).join('') + '</tr></thead><tbody>' + R.things.map(row).join('') + '</tbody></table></div>'
      + '<p class="dim rkn">' + (R.columns.length ? Hx('SayEachNumberIsThePlaceOneAnswerGaveOneThingAnd0420', "Each number is the place one answer gave one thing, and the average of them sets the order.") : Hx('SayTheThingsAreListedEachOrderIsAddedAsItsAnswe3ytk', "The things are listed. Each order is added as its answer arrives."))
      + ' ' + Hx('SayListedByIn45fu', "Listed by {} in {}.", esc(R.list.name), '<a class="tag" href="/' + esc(R.list.hashtag) + '">' + esc(R.list.hashtag) + '</a>')
      + (R.sum ? ' ' + Hx('SaySummedUpIn6i4f', "Summed up in {}.", '<a class="tag" href="/' + esc(R.sum.hashtag) + '">' + esc(R.sum.hashtag) + '</a>') : '')
      + (ME ? ' ' + Hx('SayReplyWithLinesOfYourOwnAThingAndItsPlaceAndY5pti', "Reply with lines of your own, a thing and its place, and your order is added.") : '') + '</p></div>';
  };
  function translateAsk(p) {
    const d = document.createElement('dialog'); d.className = 'sheet trnd'; d.setAttribute('aria-label', 'Translate #' + p.hashtag);
    const have = new Set((p.translations || []).map(t => t.lang.handle)), own = p.lang ? p.lang.handle : 'English', nav = String(navigator.language || 'en').slice(0, 2).toLowerCase();
    const first = (p.tongues.find(x => x.code === nav && x.handle !== own) || p.tongues.find(x => x.handle === (own === 'English' ? 'French' : 'English')) || p.tongues[0]).handle;
    d.innerHTML = '<form novalidate><p class="q">' + Hx('SayTranslate647l', "Translate #{}", esc(p.hashtag)) + '</p>'
      + '<label class="trf"><span>' + Hx('SayInto', "Into") + '</span><select name="to">' + p.tongues.filter(x => x.handle !== own).map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === first ? ' selected' : '') + '>' + esc(x.name) + (have.has(x.handle) ? ' ' + Hx('SayAlreadyTranslated0xd6', "(already translated)") : '') + '</option>').join('') + '</select></label>'
      + (p.translators.length > 1 ? '<label class="trf"><span>' + Hx('SayWith', "With") + '</span><select name="app">' + p.translators.map(a => '<option value="' + esc(a.handle) + '">' + esc(a.name) + '</option>').join('') + '</select></label>' : '<input type="hidden" name="app" value="' + esc(p.translators[0].handle) + '">')
      + '<p class="dim">' + Hx('SayMadeWithYourOwnAndPublishedAsAReplyThatEvery0omm', "Made with your own {}, and published as a reply that everyone can read. A language it is already in opens that translation, at no cost.", (p.translators.length > 1 ? Hx('SayKeyForTheAppYouChoose1prw', "key for the app you choose") : Hx('SayKey68ds', "{} key", (esc(p.translators[0].name))))) + '</p>'
      + '<p class="dim" data-msg aria-live="polite"></p><div class="row"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + Hx('SayTranslate', "Translate") + '</button></div></form>';
    const end = () => { d.close(); d.remove(); };
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-no]')) end(); });
    d.addEventListener('cancel', e => { e.preventDefault(); end(); });
    d.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, btn = f.querySelector('button:not([data-no])'), msg = f.querySelector('[data-msg]');
      if (btn.disabled) return;
      btn.disabled = true; msg.textContent = Tx('SayTranslating85dr', "Translating…");
      try {
        const r = await post('/api/ai/translate', { post: p.hashtag, to: f.to.value, app: f.app.value });
        if (!r.ok) { msg.textContent = r.error || Tx('SayThatDidNotGoThrough', "That did not go through"); btn.disabled = false; return; }
        end(); go('/' + r.hashtag);
      } catch (err) { msg.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); btn.disabled = false; }
    });
    document.body.appendChild(d); d.showModal(); d.querySelector('select').focus();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-translate]'); if (b && transFor && transFor.hashtag === b.dataset.translate) translateAsk(transFor); });
  const langOf = (p, link) => !p.lang ? '' : ' · ' + (link ? '<a class="lg" href="/@' + esc(p.lang.handle) + '" data-glance="@' + esc(p.lang.handle) + '" lang="en">' + esc(p.lang.name) + '</a>' : '<span class="lg" title="' + Hx('SayWrittenIn5v44', "Written in {}", esc(p.lang.name)) + '">' + esc(p.lang.name) + '</span>');
  // the first item under a post: how many posts its tree takes to walk, the fewest to the most, which opens the tree's map
  const span = (a, b) => a === b ? num(a) : num(a) + '–' + num(b);
  const seqBtn = (tag, next, shape) => {
    if (!next) return '';
    const s = shape || { min: next + 1, max: next + 1, dmin: 0, dmax: 0 }, steps = s.min === s.max ? n(s.min) : n(s.min) + ' to ' + n(s.max), picks = s.dmax ? ', ' + (s.dmin === s.dmax ? n(s.dmin) : n(s.dmin) + ' to ' + n(s.dmax)) + (s.dmax === 1 ? ' choice' : ' choices') : '';
    return '<button type="button" class="actb seq" data-seq="' + esc(tag) + '" aria-label="' + Hx('SayToDiscoverSeeTheTree5gj3', "{} to discover{}. See the tree", '' + steps + (s.max === 1 ? ' ' + Hx('SayIdea6ole', "idea") : ' ' + Hx('SayIdeas3rh0', "ideas")), '' + picks + (s.more ? Hx('SayAndMore7uc4', ", and more") : '')) + '" title="' + Hx('SayIdeas3coe', "{}: {} ideas", (esc(W('TreeMap'))), steps) + picks + '">' + icon('play') + '<b>' + span(s.min, s.max) + (s.more ? '+' : '') + '</b></button>';
  };
  const seqOf = p => p.starts && p.counts.next ? '<span class="actg seqg">' + seqBtn(p.hashtag, p.counts.next, p.shape) + '</span>' : '<span class="actg seqg" aria-hidden="true"></span>';
  const actsOf = (p, keep) => '<div class="acts" data-pid="' + p.id + '">' + seqOf(p)
    + '<span class="actg"><button type="button" class="actb" data-reply-to="' + esc(p.hashtag) + '"' + (p.limited ? ' data-limited="1"' : '') + ' aria-label="' + esc(replyWord(p.limited)) + '" title="' + esc(replyWord(p.limited)) + '">' + icon('comment') + '</button>' + countOf(p, 'replies', p.counts.replies, W('PublicReply'), '?links=' + encodeURIComponent(H('Quoted')) + '#links') + '</span>'
    + (W('Reposted') ? '<span class="actg"><button type="button" class="actb repost" data-repost="' + esc(p.hashtag) + '" data-quotes="' + ((p.counts.quotes) || 0) + '" aria-pressed="false" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(W('Reposted') + ' / ' + W('QuotePost')) + '" title="' + esc(W('Reposted') + ' / ' + W('QuotePost')) + '">' + pic('Reposted', 'retweet') + '</button>'
      + countOf(p, 'reposts', (p.counts.reposts || 0) + (p.counts.quotes || 0), W('Reposted'), '') + '</span>' : '')
    + '<span class="actg">' + pressBtn('like', false, 'heart', null, W('VoteUp'), 'data-post="' + esc(p.hashtag) + '"') + countOf(p, 'likes', p.counts.likes, W('VoteUp'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '') + '</span>'
    + '<span class="actg"><span class="acti">' + icon('chart-bar') + '</span>' + countOf(p, 'views', p.counts.views, W('Views'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '') + '</span>'
    + '<span class="actg">' + pressBtn('save', false, 'bookmark', null, W('Save'), 'data-post="' + esc(p.hashtag) + '"') + countOf(p, 'saves', p.counts.saves, W('Save'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '') + '</span>'
    + '</div>';
  // a number under a post: a press opens the first eight of what it counts
  const countOf = (p, what, count, name, tail) => peekBtn({ post: p.hashtag, what, name, href: tail ? '/' + p.hashtag + tail : '' }, '<b data-n="' + what + '">' + num(count) + '</b>', n(count) + ' ' + name + '. See who');
  const ACT_ICON = { like: 'heart', save: 'bookmark' };
  function setPressed(btn, on, count) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    const ic = ACT_ICON[btn.dataset.act];
    if (ic) btn.innerHTML = icon(ic + (on ? '-on' : ''));
    const shown = count !== undefined && btn.parentElement ? btn.parentElement.querySelector('[data-n]') : null;      // the number beside it, which opens who they are
    if (shown) shown.textContent = num(count);
  }
  // Once a page is drawn, a signed-in member's own likes and saves are marked on it.
  async function decorate() {
    for (const el of document.querySelectorAll('#main .poll[data-pid]:not([data-painted])')) { el.setAttribute('data-painted', ''); pollPaint(el); }
    if (!ME) return;
    const rows = [...document.querySelectorAll('#main .acts[data-pid]:not([data-seen])')], polls = [...document.querySelectorAll('#main .poll[data-pid]:not([data-seen])')];
    for (const el of polls) { el.setAttribute('data-seen', ''); pollPaint(el); }
    if (!rows.length && !polls.length) return;
    for (const r of rows) r.setAttribute('data-seen', '');
    const mine = await ask('/api/mine?ids=' + [...new Set([...rows, ...polls].map(r => r.dataset.pid))].join(','));
    if (!mine) return;
    for (const r of rows) for (const [verb, list] of [['like', mine.liked], ['save', mine.saved]]) {
      const b = r.querySelector('[data-act="' + verb + '"]');
      if (b && list.includes(Number(r.dataset.pid))) setPressed(b, true);
    }
    for (const r of rows) { const b = r.querySelector('[data-repost]'); if (b && (mine.reposted || []).includes(Number(r.dataset.pid))) b.setAttribute('aria-pressed', 'true'); }
    for (const el of polls) { const picks = (mine.picked || {})[el.dataset.pid] || []; if (!picks.length) continue;
      el.dataset.was = JSON.stringify(picks); el.classList.add('shown');
      for (const b of el.querySelectorAll('[data-pick]')) b.setAttribute('aria-pressed', String(picks.includes(b.dataset.pick)));
      pollPaint(el); }
  }
  // Taking something back is asked first, in a sheet at the foot of the window: the question, a button that does it, and
  // a way out. Answers true only for the button; Escape, the backdrop and Cancel all mean no.
  function sure(question, doIt, note) {
    return new Promise(done => {
      const d = document.createElement('dialog'); d.className = 'sheet'; d.setAttribute('aria-label', question);
      d.innerHTML = '<p class="q">' + esc(question) + '</p>' + (note ? '<p class="dim">' + esc(note) + '</p>' : '') + '<div class="row"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn danger" data-yes>' + esc(doIt) + '</button></div>';
      let said = false; const end = yes => { if (said) return; said = true; d.close(); d.remove(); done(yes); };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-no]')) end(false); else if (e.target.closest('[data-yes]')) end(true); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(false); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-no]').focus();
    });
  }
  const UNDO = { get follow() { return Tx('SayUnfollow', "Unfollow"); }, get subscribe() { return Tx('SayUnsubscribe', "Unsubscribe"); } };      // what stopping each is called
  // Repost and quote (Shervin, 8 December): one button, two choices. Reposting shares the post with the people who follow
  // the member; quoting opens a new post that references it on a line of its own, beneath the member's words.
  let rpMenu = null;
  const rpClose = () => { if (rpMenu) { rpMenu.menu.remove(); rpMenu.btn.setAttribute('aria-expanded', 'false'); rpMenu = null; } };
  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-repost]'), item = e.target.closest('.rpmenu [data-rp]');
    if (item && rpMenu) {
      e.preventDefault(); e.stopPropagation();
      const b = rpMenu.btn, tag = b.dataset.repost, does = item.dataset.rp; rpClose();
      if (!ME) return go(loginFor());
      if (does === 'quote') return composer({ text: '\n#' + tag, atStart: true });
      const was = b.getAttribute('aria-pressed') === 'true';
      if (was && !(await sure(Tx('SayUndoYourRepostOf0gty', "Undo your repost of #{}?", tag), Tx('SayUndoRepost', "Undo repost"), Tx('SayItLeavesTheFollowingOfThePeopleWhoFollowYouY6cde', "It leaves the Following of the people who follow you. You can repost it again at any time.")))) return;
      const r = await post('/api/act', { verb: 'repost', post: tag, on: !was }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      b.setAttribute('aria-pressed', String(r.on));
      const n = b.parentElement && b.parentElement.querySelector('[data-n="reposts"]'); if (n) n.textContent = num(r.count + (Number(b.dataset.quotes) || 0));
      return toast(r.on ? Tx('SayRepostedToThePeopleWhoFollowYou', "Reposted to the people who follow you") : Tx('SayRepostUndone', "Repost undone"));
    }
    if (!btn) { if (rpMenu && !e.target.closest('.rpmenu')) rpClose(); return; }
    e.preventDefault(); e.stopPropagation();
    if (rpMenu && rpMenu.btn === btn) return rpClose();
    rpClose();
    const on = btn.getAttribute('aria-pressed') === 'true', menu = document.createElement('div');
    menu.className = 'ddmenu rpmenu'; menu.setAttribute('role', 'menu');
    menu.innerHTML = '<button type="button" role="menuitem" data-rp="repost">' + pic('Reposted', 'retweet') + '<span>' + (on ? Hx('SayUndoRepost', "Undo repost") : esc(W('Reposted'))) + '</span></button>'
      + '<button type="button" role="menuitem" data-rp="quote">' + pic('QuotePost', 'quote-left') + '<span>' + esc(W('QuotePost')) + '</span></button>';
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    menu.style.top = (r.bottom + h + 8 > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : r.bottom + 6) + 'px';
    btn.setAttribute('aria-expanded', 'true'); rpMenu = { btn, menu };
    menu.querySelector('button').focus({ preventScroll: true });
  }, true);
  document.addEventListener('keydown', e => { if (rpMenu && e.key === 'Escape') { const b = rpMenu.btn; rpClose(); b.focus(); } });
  window.addEventListener('scroll', () => rpClose(), { passive: true });
  // Voting in a poll: a step through the poll with the options picked, as an answer in a walk is written
  document.addEventListener('click', async e => {
    const opt = e.target.closest('.poll [data-pick]'), vote = e.target.closest('.poll [data-pvote]');
    if (!opt && !vote) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    const el = (opt || vote).closest('.poll'), multi = el.dataset.multi === '1', was = JSON.parse(el.dataset.was || '[]');
    if (opt && multi) { opt.setAttribute('aria-pressed', String(opt.getAttribute('aria-pressed') !== 'true')); const v = el.querySelector('[data-pvote]'); if (v) v.hidden = false; return; }
    const picks = multi ? [...el.querySelectorAll('[data-pick][aria-pressed="true"]')].map(b => b.dataset.pick) : [opt.dataset.pick];
    if (!multi && was.length === 1 && was[0] === picks[0]) return;
    if (!picks.length) return toast(Tx('SayPickAtLeastOne', "Pick at least one"));
    el.classList.add('busy');
    const r = await post('/api/step', { root: el.dataset.poll, post: el.dataset.poll, picks }).catch(() => null);
    el.classList.remove('busy');
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatVoteDidNotReachTheServerTryAgain8rpr', "That vote did not reach the server. Try again"));
    for (const b of el.querySelectorAll('[data-pick]')) { const t = b.dataset.pick, v = Number(b.dataset.votes) || 0; b.dataset.votes = v + (picks.includes(t) ? 1 : 0) - (was.includes(t) ? 1 : 0); b.setAttribute('aria-pressed', String(picks.includes(t))); }
    if (!was.length) el.dataset.voters = (Number(el.dataset.voters) || 0) + 1;
    el.dataset.was = JSON.stringify(picks); el.classList.add('shown');
    const v = el.querySelector('[data-pvote]'); if (v) v.hidden = true;
    pollPaint(el);
  }, true);
  // Following a #hashtag as one follows a person (Shervin, 8 December): the posts that reference it come into Following
  document.addEventListener('click', async e => {
    const f = e.target.closest('[data-fewer]'), u = e.target.closest('[data-unfewer]');
    if (!f && !u) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    const tag = (f || u).dataset.fewer || (f || u).dataset.unfewer;
    if (u && !(await sure(Tx('SayShowPostsLikeAgain2ru7', "Show posts like #{} again?", tag), Tx('SayShowAgain', "Show again"), Tx('SayItCanComeBackIntoYourForYouAndItsAuthorCount5uni', "It can come back into your For You, and its author counts as before.")))) return;
    const r = await post('/api/act', { verb: 'fewer', post: tag, on: !!f }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (f) { const art = f.closest('article.post'); if (art) art.outerHTML = '<div class="fewer" role="status">' + pic('ShowFewer', 'eye-slash') + '<span>' + Hx('SayFewerPostsLikeThisFromNowOn5g06', "Fewer posts like this from now on.") + '</span><button type="button" class="linkish" data-unfewer="' + esc(tag) + '">' + Hx('SayUndo', "Undo") + '</button></div>'; }
    else { const n = u.closest('.fewer'); if (n) n.innerHTML = '<span>' + Hx('SayItCanShowAgain9wzn', "It can show again.") + '</span>'; }
  }, true);
  const checkMark = ok => '<span class="fck' + (ok ? ' on' : '') + '" aria-label="' + (ok ? Hx('SayDone', "Done") : Hx('SayNotDoneYet', "Not done yet")) + '">' + icon(ok ? 'circle-check' : 'circle') + '</span>';
  const tagFollowBtn = (tag, on, count) => '<button type="button" class="btn small tagf' + (on ? ' line' : '') + '" data-act="followPost" data-post="' + esc(tag) + '" aria-pressed="' + !!on + '" title="' + esc(count + (count === 1 ? ' ' + Tx('SayFollows3db3', "follows") : ' ' + Tx('SayFollow0ioo', "follow")) + ' ' + Tx('SayPostsThatReferenceItComeIntoYourFollowing2gtp', "#{}. Posts that reference it come into your Following", tag)) + '">'
    + (on ? icon('check') : '') + esc(W('Follow')) + (count ? ' <b data-n="followPost">' + num(count) + '</b>' : '') + '</button>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    if (b.disabled) return;
    const verb = b.dataset.act, was = b.getAttribute('aria-pressed') === 'true';
    if (was && UNDO[verb] && b.dataset.user && !(await sure(UNDO[verb] + ' @' + b.dataset.user + '?', UNDO[verb], Tx('SayYouCanFollowAgainAtAnyTime32yg', "You can follow again at any time.")))) return;
    if (was && verb === 'followPost' && !(await sure(Tx('SayUnfollow7t40', "Unfollow #{}?", b.dataset.post), Tx('SayUnfollow', "Unfollow"), Tx('SayThePostsThatReferenceItLeaveYourFollowingYou0rdt', "The posts that reference it leave your Following. You can follow it again at any time.")))) return;
    b.disabled = true;
    try {
      const r = await post('/api/act', { verb, post: b.dataset.post, user: b.dataset.user, on: !was });
      if (!r.ok) return toast(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
      if (verb === 'followPost') { b.outerHTML = tagFollowBtn(b.dataset.post, r.on, r.count); firstTick(); }
      else if (b.dataset.post) setPressed(b, r.on, r.count); else if (b.closest('.fsteps') || b.hasAttribute('data-inrow')) { b.setAttribute('aria-pressed', r.on ? 'true' : 'false'); b.innerHTML = r.on ? icon('check') : esc(W('Follow')); b.classList.toggle('line', !!r.on); firstTick(); sugRefresh(); } else { render(); sugRefresh(); }      // a press on a user redraws the profile: the count, the button, what the menu offers
      if (verb === 'follow' && r.on && b.hasAttribute('data-ai')) aiOpen(b.dataset.user, true);      // a follow keeps no key (Shervin, 10 December, 2:40 pm): a window offers a connection of its own, named, which unfollowing leaves be
    } catch (err) { toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); } finally { b.disabled = false; }
  }, true);
  // The count of views. For an administrator, and for the post's author, it opens the list of every view with its type,
  // which is the entry the ledger's post menu calls @Views; a count of none has no list to open.
  const seesViews = p => !!ME && (ME.admin || ME.id === p.author.id);
  const viewsOf = (p, keep) => seesViews(p) && p.counts.views > 0 ? '<a class="stat"' + (keep ? ' data-keep' : '') + ' href="/' + esc(p.hashtag) + '?links=' + encodeURIComponent(H('Views')) + '#links" title="' + Hx('SaySeeEveryViewOfThisPost', "See every view of this post") + '" aria-label="' + Hx('SayViewsSeeEveryViewOfThisPost72wc', "{} views. See every view of this post", num(p.counts.views)) + '">' + icon('chart-bar') + ' ' + num(p.counts.views) + '</a>'
    : '<span>' + icon('chart-bar') + ' ' + num(p.counts.views) + '</span>';
  const empty = (title, line) => '<div class="empty"><b>' + esc(title) + '</b>' + esc(line) + '</div>';
  const head = (title, back, extra = '') => '<div class="head"><h1>' + (back ? '<a href="/" data-back aria-label="' + Hx('SayBack', "Back") + '">' + icon('arrow-left') + '</a>' : '') + '<span>' + esc(title) + '</span>' + extra + '</h1></div>';
  // The sign-in page, with the way back to where the reader was: once signed in, they are taken there.
  const loginFor = () => urlOf('login') + '?next=' + encodeURIComponent(location.pathname + location.search);
  // A page for members, opened by a visitor: they go straight to the sign-in page, which says why and brings them back after.
  // The address is replaced, so Back does not lead to the page again.
  const signInFirst = () => { history.replaceState(null, '', loginFor()); render(); return ''; };
  // Leaving goes through an address, /logout: the server removes the session there and sends the reader to the site's home page.
  const leave = () => '<a class="btn line" href="' + urlOf('logout') + '">' + pic('logout') + esc(W('logout')) + '</a>';
  // A word at the foot of the window. With a way on (a new post, a new user) it is a small card laid over the page: what
  // happened, the link to it, and a cross. It leaves by itself after 12 seconds, and waits while the pointer or the keyboard is on it.
  function toast(text, href, label) {
    document.querySelectorAll('.toast').forEach(x => { clearTimeout(x._t); x.remove(); });
    const t = document.createElement('div'); t.className = 'toast' + (href ? ' way' : ''); t.setAttribute('role', 'status');
    if (!href) { t.textContent = text; document.body.appendChild(t); t._t = setTimeout(() => t.remove(), 2600); return; }
    const does = typeof href === 'function';                  // a press that does something (Undo), where others lead somewhere
    t.innerHTML = '<span class="tick">' + icon('check') + '</span><span class="said"><b></b>' + (does ? '<button type="button" class="linkbtn"></button>' : '<a></a>') + '</span><button type="button" aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>';
    t.querySelector('b').textContent = text; const a = t.querySelector('.said').lastElementChild; if (does) a.addEventListener('click', () => href()); else a.href = href; a.textContent = label;
    const leave = () => { clearTimeout(t._t); t._t = setTimeout(() => t.remove(), 12000); }, stay = () => clearTimeout(t._t);
    t.addEventListener('mouseenter', stay); t.addEventListener('mouseleave', leave); t.addEventListener('focusin', stay); t.addEventListener('focusout', leave);
    t.addEventListener('click', e => { if (e.target.closest('button, a')) { clearTimeout(t._t); t.remove(); } });
    document.body.appendChild(t); leave();
  }

