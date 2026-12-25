  /* The menu over a conversation: on its left, who it is assigned to (where two or more team entities Genie is on for could
     take it); on its right, compact: read, snooze, priority, star, done; and More, with a summary and a translation made by
     the member's own AI app. Each is an entity under @MessagesConversationMenu, drawn in its followers' order with its own
     name. */
  const IN_MENU = [['read', 'MessagesMarkRead'], ['snooze', 'MessagesSnooze'], ['priority', 'MessagesPriority'], ['star', 'MessagesStar'], ['done', 'MessagesMarkDone'], ['more', 'MessagesMore']];
  // 46 hours, not 48; the entity keeps the handle it was born with
  const IN_SNOOZE = [['MessagesSnooze1Hour', 1], ['MessagesSnooze3Hours', 3], ['MessagesSnooze6Hours', 6], ['MessagesSnooze12Hours', 12], ['MessagesSnooze24Hours', 24], ['MessagesSnooze48Hours', 46], ['MessagesSnoozeCustom', 0]];
  const inTr = { key: '', to: null, map: {}, busy: false }, inLangs = { got: null };
  const whenSaid = iso => { const d = new Date(iso), today = new Date(); return d.toLocaleString(undefined, { weekday: d.toDateString() === today.toDateString() ? undefined : 'short', month: Math.abs(d - today) > 6 * 864e5 ? 'short' : undefined, day: Math.abs(d - today) > 6 * 864e5 ? 'numeric' : undefined, hour: 'numeric', minute: '2-digit' }); };
  function inMenu(r) {
    const tag = esc(r.tag), btn = (act, on, ic, h, label) => '<button type="button" class="inact' + (on ? ' on' : '') + '" data-inact="' + act + '" data-tag="' + tag + '" aria-pressed="' + !!on + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + pic(h, ic) + '</button>';
    const staff = r.staff && r.staff.length > 1 ? '<label class="inassign" title="' + esc(W('MessagesAssignTo')) + '">' + pic('MessagesAssignTo', 'user') + '<select data-inassign="' + tag + '" aria-label="' + esc(W('MessagesAssignTo')) + '"><option value="">' + (r.assigned ? Hx('SayNoOne', "No one") : esc(W('MessagesAssignTo'))) + '</option>'
      + r.staff.map(t => '<option value="' + esc(t.handle) + '"' + (r.assigned && r.assigned.handle === t.handle ? ' selected' : '') + '>' + esc(t.name) + (t.job ? ' · ' + esc(t.job) : '') + '</option>').join('') + '</select></label>' : '';
    const item = ([k, h]) => k === 'read' ? btn(r.read ? 'unread' : 'read', r.read, r.read ? 'eye' : 'eye-slash', h, r.read ? Tx('SayMarkAsUnread', "Mark as unread") : Tx('SayMarkAsRead', "Mark as read"))
      : k === 'snooze' ? '<span class="indrop"><button type="button" class="inact' + (r.snoozed ? ' on' : '') + '" data-indrop="snooze" aria-haspopup="true" aria-expanded="false" title="' + esc(r.snoozed ? Tx('SaySnoozedUntil3mhs', "Snoozed until {}", whenSaid(r.snoozed)) : W(h)) + '" aria-label="' + esc(W(h)) + '">' + pic(h, 'clock') + '</button><div class="indropmenu" role="menu" hidden>'
          + (r.snoozed ? '<button type="button" role="menuitem" data-inact="unsnooze" data-tag="' + tag + '"><b>' + Hx('SayEndTheSnooze', "End the snooze") + '</b><small>' + Hx('SaySnoozedUntil3mhs', "Snoozed until {}", esc(whenSaid(r.snoozed))) + '</small></button>' : '')
          + inOrder('MessagesSnooze', IN_SNOOZE, x => x[0]).map(([sh, hours]) => hours ? '<button type="button" role="menuitem" data-insnooze="' + hours + '" data-tag="' + tag + '"><span>' + esc(W(sh)) + '</span><small>' + esc(whenSaid(new Date(Date.now() + hours * 36e5).toISOString())) + '</small></button>'
            : '<form class="insnoozeat" data-insnoozeat="' + tag + '"><label><span>' + esc(W(sh)) + '</span><input type="datetime-local" name="at" required min="' + esc(new Date(Date.now() - new Date().getTimezoneOffset() * 6e4 + 6e4).toISOString().slice(0, 16)) + '"></label><button class="btn small">' + esc(W('MessagesSnooze')) + '</button></form>').join('') + '</div></span>'
      : k === 'priority' ? btn(r.priority ? 'unpriority' : 'priority', r.priority, 'flag', h, r.priority ? Tx('SayNotAPriority', "Not a priority") : W(h))
      : k === 'star' ? btn(r.starred ? 'unstar' : 'star', r.starred, 'star', h, r.starred ? Tx('SayUnstar', "Unstar") : W(h))
      : k === 'done' ? '<button type="button" class="inact indoneb' + (r.done ? ' on' : '') + '" data-indone="' + tag + '" data-on="' + (r.done ? '0' : '1') + '" aria-pressed="' + !!r.done + '" title="' + esc(r.done ? Tx('SayNotDone', "Not done") : W(h)) + '" aria-label="' + esc(r.done ? Tx('SayNotDone', "Not done") : W(h)) + '">' + pic(h, 'check') + '</button>'
      : '<span class="indrop"><button type="button" class="inact" data-indrop="more" aria-haspopup="true" aria-expanded="false" title="' + esc(W(h)) + '" aria-label="' + esc(W(h)) + '">' + pic(h, 'bars') + '</button><div class="indropmenu wide" role="menu" hidden>'
          + '<button type="button" role="menuitem" data-insum="' + tag + '">' + pic('MessagesSummarize', 'list-check') + '<span>' + esc(W('MessagesSummarize')) + '</span></button>'
          + '<form class="intrform" data-intr="' + tag + '"><span>' + pic('MessagesTranslate', 'comment') + esc(W('MessagesTranslate')) + '</span><select name="to" aria-label="' + esc(W('MessagesTranslate')) + '">'
            + (inLangs.got && inLangs.got.languages ? inLangs.got.languages.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === ((r.primary || {}).handle || 'English') ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('')
              : '<option value="' + esc((r.primary || {}).handle || '') + '">' + esc((r.primary || {}).name || Tx('SayEnglish', "{English}")) + '</option>') + '</select><button class="btn small">' + esc(W('MessagesTranslate')) + '</button></form>'
          + (inTr.to ? '<button type="button" role="menuitem" data-inuntr>' + icon('eye-slash') + '<span>' + Hx('SayHideTheTranslation', "Hide the translation") + '</span></button>' : '') + '</div></span>';
    return '<div class="inmenu" data-inmenu="' + tag + '">' + staff + '<span class="inacts" role="toolbar" aria-label="' + esc(W('MessagesConversationMenu')) + '">' + inOrder('MessagesConversationMenu', IN_MENU, x => x[1]).map(item).join('') + '</span></div>';
  }
  // under the head: what it is marked with, the summary made of it, and a translation offered where its other side writes in another language
  let inGenieSaid = '';                                     // Genie AI's answer to the conversation on screen, while it waits for a person
  function inAside(r) {
    const marks = [r.gone ? '<span class="inmark">' + icon('trash') + Hx('SayDeletedInItsApp', "Deleted in its {app}") + '</span>' : '', r.snoozed ? '<span class="inmark">' + icon('clock') + Hx('SaySnoozedUntil3mhs', "Snoozed until {}", esc(whenSaid(r.snoozed))) + '</span>' : '',
      r.assigned && r.assigned.name ? '<span class="inmark">' + icon('user') + Hx('SayAssignedTo0ikz', "Assigned to {}", '<b>' + esc(r.assigned.name) + '</b>') + '</span>' : '',
      r.priority ? '<span class="inmark pri">' + icon('flag') + esc(W('MessagesPriority')) + '</span>' : ''].filter(Boolean).join('');
    const own = (r.primary && r.primary.code) || (navigator.language || 'en').slice(0, 2).toLowerCase(), other = r.spoken && r.spoken !== own && !inTr.to;
    const sum = r.summary ? '<section class="insum"><h3>' + pic('MessagesSummarize', 'list-check') + esc(W('ConversationSummary')) + '<small class="dim">' + esc(r.summary.by.name) + ' · ' + (r.summary.time ? ago(r.summary.time) : '') + '</small>'
        + (r.summary.stale ? '<button type="button" class="btn small line" data-insum="' + esc(r.tag) + '">' + Hx('SaySummarizeAgainNewMessagesCame27jj', "Summarize again: new {messages} came") + '</button>' : '') + '</h3><p>' + esc(r.summary.text) + '</p></section>' : '';
    const offer = other ? '<p class="inoffer">' + icon('comment') + '<span>' + Hx('SayTheyWriteIn9qky', "They write in {}.", '<b>' + esc(langName(r.spoken)) + '</b>') + '</span><button type="button" class="btn small" data-intrto="' + esc((r.primary || {}).handle || own) + '" data-tag="' + esc(r.tag) + '">'
        + Hx('SayTranslateInto7tcq', "Translate into {}", esc((r.primary || {}).name || langName(own))) + '</button>' + (r.primary || !ME ? '' : '<button type="button" class="linkish dim" data-editme="' + esc(ME.handle) + '">' + Hx('SaySetYourPrimaryLanguage', "Set your primary language") + '</button>') + '</p>' : '';
    // shown in a language: said so, with the way back, and an offer to make it the member's own
    const shown = inTr.to ? '<p class="inoffer on">' + icon('comment') + '<span>' + Hx('SayShownIn9e0l', "Shown in {}", '<b>' + esc(inTr.to.name) + '</b>') + '</span>'
        + (!r.primary || r.primary.handle !== inTr.to.handle ? '<button type="button" class="btn small line" data-inprimary="' + esc(inTr.to.handle) + '">' + Hx('SayMakeItMyPrimaryLanguage', "Make it my primary language") + '</button>' : '')
        + '<button type="button" class="btn small line" data-inuntr>' + Hx('SayHideTheTranslation', "Hide the translation") + '</button></p>' : '';
    // What Genie AI made of the guest's newest message (apps/7704294.js): its answer, to put in the reply box and send as a
    // person's own, or that no skill fits. Once it answered by itself, that is said.
    const g = r.genie; inGenieSaid = g && g.current && g.state === 'read' ? g.reply || '' : '';
    const genie = !g ? '' : g.state === 'auto' ? '<p class="inmarks"><span class="inmark">' + pic('GenieAI', 'robot') + '<span>' + Hx('SayGenieAIAnsweredTheGuestByItself1qho', "{Genie AI} answered the {guest} by itself") + (g.skill ? Hx('SayByTheSkill4ap9', ", by the {skill} {}", esc(g.skill.name)) : '') + '</span></span></p>'
      : g.current && g.state === 'read' ? '<section class="insum ingenie"><h3>' + pic('GenieAI', 'robot') + esc(W('GenieAI')) + (g.skill ? '<small class="dim">' + esc(g.skill.name) + ' ' + Hx('SaySure8za1', "· {}% sure", n(g.confidence)) + '</small>' : '')
        + (g.reply ? '<button type="button" class="btn small line" data-ingenie>' + Hx('SayUseThisAnswer', "Use this answer") + '</button>' : '') + '</h3><p>' + esc(g.reply || g.note || '') + '</p></section>' : '';
    return (marks ? '<p class="inmarks">' + marks + '</p>' : '') + offer + shown + sum + genie;
  }
  document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('[data-ingenie]') || !inGenieSaid) return; const box = document.querySelector('form[data-insend] textarea'); if (!box) return; box.value = inGenieSaid; inDraft.text = inGenieSaid; box.focus(); box.dispatchEvent(new Event('input', { bubbles: true })); });
  const langName = code => { try { return new Intl.DisplayNames([navigator.language || 'en'], { type: 'language' }).of(code) || code; } catch (e) { return code; } };
  // read, said as soon as a conversation shows, and in the list beside it
  async function inMarkRead(tag) {
    const row = msgSide.rows.get(tag); if (row) { row.read = true; sideDraw(true, true); }
    await post('/api/inbox/act', { thread: tag, do: 'read' }).catch(() => null);
  }
  // every language, with the member's primary one first, once
  async function inLanguages() { if (!inLangs.got) inLangs.got = await get('/api/inbox/languages').catch(() => null); return inLangs.got; }
  async function inTranslate(tag, to) {
    if (inTr.busy) return; inTr.busy = true; toast(Tx('SayTranslating85dr', "Translating…"));
    const r = await post('/api/inbox/translate', { thread: tag, to }).catch(() => null);
    inTr.busy = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    Object.assign(inTr, { key: 'in:' + tag, to: r.to, map: r.messages || {} });
    toast(r.made ? Tx('SayTranslatedInto5d2s', "Translated into {}", r.to.name) : Tx('SayShownIn9e0l', "Shown in {}", r.to.name)); render();
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const t = e.target, drop = t.closest('[data-indrop]');
    // a menu opens under its button, and closes on a press anywhere else
    for (const m of document.querySelectorAll('.indropmenu:not([hidden])')) if (!m.parentElement.contains(t)) { m.hidden = true; const b = m.parentElement.querySelector('[data-indrop]'); if (b) b.setAttribute('aria-expanded', 'false'); }
    if (drop) {
      e.preventDefault(); const m = drop.parentElement.querySelector('.indropmenu'), open = m.hidden; m.hidden = !open; drop.setAttribute('aria-expanded', String(open));
      if (open && drop.dataset.indrop === 'more') {      // the languages, the member's primary one first
        const sel = m.querySelector('select[name=to]'), L = await inLanguages();
        if (sel && L && L.languages && sel.options.length < 2) { const first = (L.primary || {}).handle || sel.value || 'English'; sel.innerHTML = L.languages.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === first ? ' selected' : '') + '>' + esc(x.name) + '</option>').join(''); }
      }
      return;
    }
    const act = t.closest('[data-inact]:not(.indoneb)'), snooze = t.closest('[data-insnooze]'), sum = t.closest('[data-insum]'), to = t.closest('[data-intrto]'), untr = t.closest('[data-inuntr]');
    if (untr) { e.preventDefault(); Object.assign(inTr, { to: null, map: {} }); return render(); }
    const prim = t.closest('[data-inprimary]');
    if (prim) { e.preventDefault(); prim.disabled = true; const r = await post('/api/inbox/primary', { language: prim.dataset.inprimary }).catch(() => null);
      if (!r || !r.ok) { prim.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      inLangs.got = null; toast(Tx('SayIsYourPrimaryLanguageNow6222', "{} is your primary language now", r.primary.name)); return render(); }
    if (to) { e.preventDefault(); return inTranslate(to.dataset.tag, to.dataset.intrto); }
    if (sum) {
      e.preventDefault(); if (sum.disabled) return; sum.disabled = true; toast(Tx('SaySummarizing1de5', "Summarizing…"));
      const r = await post('/api/inbox/summary', { thread: sum.dataset.insum }).catch(() => null);
      sum.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      return render();
    }
    if (!act && !snooze) return;
    e.preventDefault(); const b = act || snooze; if (b.disabled) return; b.disabled = true;
    const tag = b.dataset.tag, what = act ? act.dataset.inact : 'snooze';
    const r = await post('/api/inbox/act', { thread: tag, do: what, ...(snooze ? { hours: Number(snooze.dataset.insnooze) } : {}) }).catch(() => null);
    b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    inAfter(tag, what, snooze ? new Date(Date.now() + Number(snooze.dataset.insnooze) * 36e5).toISOString() : '');
  });
  // a conversation marked done or snoozed waits for no reply any more: the count beside Waiting follows at once
  const noWait = (row, bx) => { if (row && row.waits) { row.waits = undefined; if (bx) bx.waits = Math.max(0, (bx.waits || 0) - 1); } };
  // what a mark changes in the list beside, at once, then the conversation drawn again
  function inAfter(tag, what, until) {
    const row = msgSide.rows.get(tag), bx = msgSide.box;
    if (row) {
      if (what === 'read' || what === 'unread') row.read = what === 'read';
      if (what === 'priority' || what === 'unpriority') row.priority = what === 'priority';
      if (what === 'star' || what === 'unstar') row.starred = what === 'star';
      if (what === 'snooze') { row.snoozed = until; row.done = false; noWait(row, bx); if ((chatState.status === 'pending' || chatState.status === 'waiting') && bx) { msgSide.rows.delete(tag); bx.pending = Math.max(0, (bx.pending || 0) - 1); bx.done = (bx.done || 0) + 1; } }
      if (what === 'unsnooze') row.snoozed = undefined;
    }
    toast(menuSay('MessagesDid', what, until ? whenSaid(until) : ''));
    menuNumsAt = 0; menuNums(true); render();
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches) return;
    if (f.matches('[data-insnoozeat]')) {
      e.preventDefault(); const at = f.elements.at.value, until = at ? new Date(at).toISOString() : '', b = f.querySelector('button'); if (!until || b.disabled) return; b.disabled = true;
      const r = await post('/api/inbox/act', { thread: f.dataset.insnoozeat, do: 'snooze', until }).catch(() => null);
      b.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      return inAfter(f.dataset.insnoozeat, 'snooze', until);
    }
    if (f.matches('[data-intr]')) { e.preventDefault(); return inTranslate(f.dataset.intr, f.elements.to.value); }
  });
  document.addEventListener('change', async e => {
    const sel = e.target.closest && e.target.closest('[data-inassign]'); if (!sel) return;
    sel.disabled = true;
    const what = sel.value ? 'assign' : 'unassign', r = await post('/api/inbox/act', { thread: sel.dataset.inassign, do: what, to: sel.value }).catch(() => null);
    sel.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const row = msgSide.rows.get(sel.dataset.inassign); if (row) row.assigned = sel.value ? { handle: sel.value, name: sel.options[sel.selectedIndex].textContent.split(' · ')[0] } : undefined;
    inAfter(sel.dataset.inassign, what, '');
  });
  async function inThreadPage(tag) {
    const before = new URLSearchParams(location.search).get('before') || '';
    const r = await get('/api/messages/' + encodeURIComponent('in:' + tag) + (/^\d{1,6}$/.test(before) ? '?before=' + before : ''));
    const back = '<a class="btn line small mback" href="' + urlOf('messages') + '" aria-label="' + Hx('SayAllYourConversations', "All your {conversations}") + '">' + icon('arrow-left') + '</a>';
    if (!r || !r.ok) return '<div class="chathead">' + back + '</div>' + empty(Tx('SayThatConversationCannotBeOpened', "That {conversation} cannot be opened"), Tx('SayItIsNotAmongTheConversationsYourConnectionsB83b1', "It is not among the {conversations} your {connections} brought in."));
    document.title = r.title + ' | ' + W('Messages');
    const key = 'in:' + r.tag;
    if (chatState.key !== key) { chatState.key = key; chatState.bottom = true; chatState.files = []; chatState.reply = null; }
    // a thread of texts, calls or chat messages is answered from here, through the number it runs through
    // (a conversation a PMS brought in is answered too, sent through that PMS the way the guest last wrote, or another way chosen
    // here)
    const a = r.kind === 'PMSTexts' || r.kind === 'PMSWhatsApp' || r.kind === 'Conversations' ? await get('/api/msg/thread?thread=' + encodeURIComponent(r.tag)).catch(() => null) : null, can = (a && a.ok && a.can) || {};
    if (inDraft.key !== key) { inDraft.key = key; inDraft.text = ''; inDraft.way = ''; }
    const ways = (a && a.ways) || [], wayNow = ways.some(w => w.key === inDraft.way) ? inDraft.way : ways.length ? ways[0].key : '';
    // opened: read, said once, as soon as it shows
    ready = () => { if (chatState.bottom) chatToEnd(); if (!r.read) inMarkRead(r.tag); if (!inLangs.got) inLanguages().then(() => { const sel = document.querySelector('.intrform select'); if (sel && sel.options.length < 2 && inLangs.got && inLangs.got.languages) { const first = (r.primary || {}).handle || 'English'; sel.innerHTML = inLangs.got.languages.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === first ? ' selected' : '') + '>' + esc(x.name) + '</option>').join(''); } }); };
    if (inTr.key !== key) Object.assign(inTr, { key, to: null, map: {}, busy: false });
    else if (inTr.to) { const again = await get('/api/inbox/translation?thread=' + encodeURIComponent(r.tag) + '&to=' + encodeURIComponent(inTr.to.handle)).catch(() => null); if (again && again.ok) inTr.map = again.messages || {}; }
    const tr = inTr.to ? inTr.map : {};
    // (a message here is not reported as seen, as one of a chat is: nobody waits for a receipt, and every one would be a chain)
    const msg = m => '<li class="msg' + (m.way === 'out' ? ' own' : m.way === 'note' ? ' note' : '') + '" data-inmid="' + esc(m.tag) + '"><div class="bubble"><b class="msgby">' + (m.by ? '<a href="/@' + esc(m.by.handle) + '" data-glance="@' + esc(m.by.handle) + '">' + esc(m.who || m.by.name) + '</a>' : esc(m.who || r.source.name)) + '</b>'
      + '<p class="intext">' + esc(m.text) + '</p>' + (tr[m.tag] && tr[m.tag] !== m.text ? '<p class="intrans" lang="' + esc(inTr.to.code || '') + '">' + icon('comment') + '<span>' + esc(tr[m.tag]) + '</span></p>' : '') + '<a class="msgwhen" href="/' + esc(m.tag) + '" title="' + esc(m.time ? new Date(m.time).toLocaleString() : '') + '">' + esc(m.via ? m.via + ' · ' : '') + (m.time ? ago(m.time) : '') + '</a></div></li>';
    return '<div class="chathead inhead">' + back + '<a class="chatav insrc" href="/@' + esc(r.source.handle) + '" data-glance="@' + esc(r.source.handle) + '">' + coverIcon(r.source.cover, 'comment') + '</a><div><b>' + esc(r.title) + '</b><small class="dim">' + esc(r.source.name) + ' · ' + (r.count === 1 ? Hx('Say1Message5257', "1 {message}") : Hx('SayMessages9zej', "{} {messages}", n(r.count))) + '</small></div>'
      + inMenu(r) + '</div>' + inAside(r)
      + (r.about.length || (a && a.member) ? '<p class="inabout">' + r.about.map(a => '<a class="pmschip" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + coverIcon(a.cover, 'cube') + esc(a.name) + '</a>').join('')
        // whoever wrote in from a number a member of Mench signs in with: said here, looked up now and kept nowhere
        + (a && a.member ? '<a class="pmschip" href="/@' + esc(a.member.handle) + '" data-glance="@' + esc(a.member.handle) + '">' + coverIcon(a.member.cover, 'user') + Hx('SayOnMench55dy', "On {Mench}: {}", '<b>' + esc(a.member.name) + '</b>') + '</a>' : '') + '</p>' : '')
      + (r.older ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '?before=' + esc(r.older) + '">' + Hx('SayEarlierMessages', "Earlier {messages}") + '</a></p>' : '')
      + (before ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '">' + Hx('SayTheLatestMessages', "The latest {messages}") + '</a></p>' : '')
      + (r.messages.length ? '<ol class="msgs">' + r.messages.map(msg).join('') + '</ol>' : '<p class="dim chatfirst">' + Hx('SayNothingHasBeenSaidInItYet59wn', "Nothing has been said in it yet.") + '</p>')
      + (can.text ? '<form class="insend" data-insend="' + esc(r.tag) + '"><textarea class="field" name="text" rows="2" maxlength="' + esc(a.most || 1600) + '" placeholder="' + (r.kind === 'PMSWhatsApp' ? Hx('SayWriteAWhatsAppMessage2249', "Write {a WhatsApp} {message}") : r.kind === 'Conversations' ? Hx('SayWriteAnAnswer', "Write an answer") : Hx('SayWriteAText', "Write a text")) + '" aria-label="' + Hx('SayYourAnswer', "Your answer") + '" required>' + esc(inDraft.text) + '</textarea>'
          + '<div class="insendrow"><span class="dim">' + icon('lock') + ' ' + Hx('SaySentThroughAndWrittenHereAsYourIntentReadOnl1gch', "Sent through {} and written here as your {intent}, read only by the {members} of this {connection}.", '<b>' + esc(a.through || r.source.name) + '</b>') + (a.assistant ? ' ' + icon('robot') + ' ' + Hx('SayAnAIAssistantAnswersThisNumberToo253o', "An AI assistant answers this number too.") : '') + '</span>'
          + (ways.length > 1 ? '<label class="insway"><span class="dim">' + Hx('SaySendBy', "Send by") + '</span><select name="way" class="field" aria-label="' + Hx('SaySendBy', "Send by") + '">' + ways.map(w => '<option value="' + esc(w.key) + '"' + (w.key === wayNow ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('') + '</select></label>' : '')
          + (can.call ? '<button type="button" class="btn small line" data-incall=""' + esc(r.tag) + '" data-with="' + esc(a.with || '') + '">' + pic('PMSCall', 'microphone') + '<span>' + esc(W('PMSCall')) + '</span></button>' : '')
          + '<button type="submit" class="btn small">' + pic('PMSSendMessage', 'arrow-right') + '<span>' + esc(W('PMSSendMessage')) + '</span></button></div></form>'
        : '<div class="inreply"><p class="dim">' + icon('lock') + ' ' + (a ? Hx('SayPrivateReadByWhoeverMadeThisConnectionAndThe6a7l', "Private: read by whoever made this {connection} and the {members} of its {space}.") + (a.why ? ' ' + esc(a.why) + '.' : '') : Hx('SayPrivateReadByWhoeverMadeThisConnectionAndThe0z8k', "Private: read by whoever made this {connection} and the {members} of its {space}. It is answered where it came from for now: answering from here is not built yet.")) + '</p>' + inDoneBtn(r.tag, r.done) + '</div>');
  }
  // what is being written in answer to a thread, kept while the page is open: drawing the page again does not lose it
  const inDraft = { key: '', text: '', way: '' };
  document.addEventListener('input', e => { const box = e.target; if (box && box.matches && box.matches('form[data-insend] textarea')) inDraft.text = box.value; });
  document.addEventListener('change', e => { const box = e.target; if (box && box.matches && box.matches('form[data-insend] select[name=way]')) inDraft.way = box.value; });
  document.addEventListener('keydown', e => { const box = e.target; if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && box && box.matches && box.matches('form[data-insend] textarea')) { e.preventDefault(); box.form.requestSubmit(); } });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches) return;
    if (f.matches('form[data-insend]')) {                    // an answer: sent through the thread's own number, then the thread is read again
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]'), text = f.text.value.trim(); if (btn.disabled || !text) return;
      btn.disabled = true;
      const r = await post('/api/msg/send', { thread: f.dataset.insend, text, way: f.way ? f.way.value : undefined }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      inDraft.text = ''; f.text.value = ''; chatState.bottom = true; if (document.activeElement) document.activeElement.blur();
      return render();
    }
    if (f.matches('form[data-innew]')) {                     // a new text: through one of the numbers of a phone connection
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]'); if (btn.disabled) return;
      const cut = f.from.value.indexOf(' '), to = f.to.value.trim(), text = f.text.value.trim();
      if (!to || !text) return sayIn(f, Tx('SayFillInEveryField', "Fill in every field"));
      sayIn(f, ''); btn.disabled = true;
      const r = await post('/api/msg/send', { connection: f.from.value.slice(0, cut), from: f.from.value.slice(cut + 1), to, text }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      $('dlg').close(); toast(Tx('SaySent', "Sent"));
      return r.thread ? go(chatHref('in:' + r.thread)) : render();
    }
    if (f.matches('form[data-incallform]')) {                // a call: the member's own phone rings first, then theirs
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]'), my = f.my.value.trim(); if (btn.disabled) return;
      if (!my) return sayIn(f, Tx('SayEnterYourOwnPhoneNumber', "Enter your own phone number"));
      sayIn(f, ''); btn.disabled = true;
      const r = await post('/api/msg/call', { thread: f.dataset.incallform, my }).catch(() => null);
      btn.disabled = false;
      if (!r || !r.ok) return sayIn(f, (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      try { localStorage.removeItem('menchMyPhone'); } catch (err) { /* a browser that keeps nothing */ }
      $('dlg').close(); toast(Tx('SayYourPhoneRingsFirstAnswerItAndTheCallGoesOnT8tvc', "Your phone rings first. Answer it, and the call goes on to them"));
    }
  });
  // The window that calls somebody. The phone that rings first is the one the member called with last, else the one in their
  // profile (keeps.js). One that this browser alone still keeps comes before both, until they call with it
  const callRead = async (chat, whom) => {
    let mine = ''; try { mine = localStorage.getItem('menchMyPhone') || ''; } catch (err) { /* a browser that keeps nothing */ }
    if (!mine) mine = ((await get('/api/msg/phone').catch(() => null)) || {}).phone || '';
    return dialog(W('PMSCall') + (whom ? ' ' + whom : ''), pic('PMSCall', 'microphone'), '<p class="hint">' + esc((word('PMSCall') || {}).about || '') + '</p>'
      + fl('incallmy', Tx('SayYourOwnPhoneNumber', "Your own phone number"), '<input class="field" id="incallmy" name="my" type="tel" inputmode="tel" autocomplete="tel" placeholder="+1 604 555 0123" value="' + esc(mine) + '" required>', Hx('SayWithItsCountryCodeItIsKeptForYourNextCallAnd7f49', "With its country code. It is kept for your next call, and never shown to them."))
      + dlgEnd(W('PMSCall')), { incallform: chat });
  };
  const callAsk = (chat, whom) => windowOnce(callRead)(chat, whom);      // (read before its window opens: page/onewindow.js, which is joined after this part)
  document.addEventListener('click', async e => {
    const ring = e.target.closest('[data-incall]'), fresh = e.target.closest('[data-innewtext]');
    if (ring) return callAsk(ring.dataset.incall, ring.dataset.with);
    if (fresh) {
      if (fresh.disabled) return; fresh.disabled = true;
      const r = await get('/api/msg/froms').catch(() => null), srcs = (r && r.sources) || [];
      fresh.disabled = false;
      if (!srcs.length) return toast(Tx('SayNoneOfYourPhoneConnectionsMaySendATextYetInC8oxb', "None of your phone {connections} may send a text yet. In {Connectors}, give one {Read and write} for {}", W('PMSTexts')));
      return dialog(W('PMSNewThread'), pic('PMSNewThread', 'comment'), '<p class="hint">' + esc((word('PMSNewThread') || {}).about || '') + '</p>'
        + fl('intfrom', Tx('SayFrom', "From"), '<select class="field" id="intfrom" name="from">' + srcs.map(x => x.numbers.map(nu => '<option value="' + esc(x.connection + ' ' + nu.number) + '">' + esc(nu.number + (nu.name && nu.name !== nu.number ? ' · ' + nu.name : '') + ' · ' + x.name) + '</option>').join('')).join('') + '</select>')
        + fl('intto', Tx('SayTo', "To"), '<input class="field" id="intto" name="to" type="tel" inputmode="tel" autocomplete="off" placeholder="+1 604 555 0123" required>', Hx('SayAPhoneNumberWithItsCountryCode0bey', "A phone number, with its country code."))
        + fl('inttext', Tx('SayText', "Text"), '<textarea class="field" id="inttext" name="text" rows="4" maxlength="1600" required></textarea>')
        + dlgEnd(W('PMSSendMessage')), { innew: '1' });
    }
  });
  // The list read again in place after a choice above it: only the list and its counts, never the conversation beside it
  async function msgRedraw() {
    const mine = msgSide.turn = (msgSide.turn || 0) + 1, fresh = msgSide.sig !== inSig();
    const side = document.querySelector('#main .mside'), into = side && side.querySelector('.inlist');
    if (into && fresh) into.classList.add('reading');
    const [list, box] = await Promise.all([ask('/api/messages'), ask(inboxUrl())]);
    if (mine !== msgSide.turn) return;
    if (into) into.classList.remove('reading');
    if (!list || !list.chats) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    sideTake(list, box);
    if (fresh && side) side.scrollTop = 0;
    sideDraw(true, true);
  }
  const toolsDraw = () => { const h = document.querySelector('#main .mside .intop'); if (h) h.innerHTML = sideTools(); };
  // which source, which status, the filters and the grouping
  document.addEventListener('change', e => {
    const t = e.target; if (!t.closest || !t.closest('#main .mside .intop')) return;
    if (t.matches('select[data-insrc]')) { chatState.source = t.value; chatState.requests = false; }
    else if (t.matches('select[data-ingroup]')) chatState.group = t.value;
    else if (t.matches('select[data-indate]')) { chatState.date = t.value; if (t.value === 'between' && !chatState.from) { const d = new Date(); chatState.from = ymdOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29)); chatState.to = ymdOf(d); } }
    else if (t.matches('input[data-infrom]')) chatState.from = t.value;
    else if (t.matches('input[data-into]')) chatState.to = t.value;
    else if (t.matches('select[data-inlisting]')) chatState.listing = t.value;
    else if (t.matches('select[data-inkind]')) chatState.kind = t.value;
    else if (t.matches('select[data-inshow]')) chatState.mark = t.value;
    else if (t.matches('select[data-inassignee]')) chatState.assignee = t.value;
    else if (t.matches('select[data-inmanysnooze]')) { if (t.value) inMany('snooze', { hours: Number(t.value) }); return; }
    else return;
    msgRedraw();
  });
  // the conversation menu's marks for every conversation picked, a hundred at a time
  async function inMany(what, extra) {
    const tags = [...chatState.picked]; if (!tags.length) return;
    for (const b of document.querySelectorAll('#main .inpickbar button, #main .inpickbar select')) b.disabled = true;
    let made = 0;
    for (let i = 0; i < tags.length; i += 100) {
      const r = await post('/api/inbox/act', { threads: tags.slice(i, i + 100), do: what, ...extra }).catch(() => null);
      if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); break; }
      made += Math.min(100, tags.length - i);
    }
    toast(Tx('SayConversationsMarked1vkb', "{} {conversations} marked", n(made)));
    chatState.picked.clear(); chatState.pick = false; menuNumsAt = 0; menuNums(true);
    return msgRedraw();
  }
  // A conversation picked, or let go: a press on its box, or on the row while picking (shift picks every row between)
  function pickRow(tag, on, shift) {
    const rows = [...document.querySelectorAll('#main .mside li.inrow')].map(li => li.dataset.intag), at = rows.indexOf(tag), from = rows.indexOf(chatState.lastPick);
    const span = shift && from >= 0 && at >= 0 ? rows.slice(Math.min(at, from), Math.max(at, from) + 1) : [tag];
    for (const x of span) { if (on) chatState.picked.add(x); else chatState.picked.delete(x);
      const li = document.querySelector('#main .mside li.inrow[data-intag="' + CSS.escape(x) + '"]'); if (li) { li.classList.toggle('picked', on); const box = li.querySelector('[data-inpick]'); if (box) box.checked = on; } }
    chatState.lastPick = tag; toolsDraw();
  }
  document.addEventListener('click', e => {                                          // while picking, a press on a row picks it instead of opening it
    if (!chatState.pick) return; const a = e.target.closest && e.target.closest('#main .mside li.inrow > a'); if (!a) return;
    e.preventDefault(); e.stopPropagation(); const tag = a.parentElement.dataset.intag; pickRow(tag, !chatState.picked.has(tag), e.shiftKey);
  }, true);
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('#main .mside .inlist a[href]'); if (a) msgSide.y = window.scrollY; }, true);      // where the list was, on a phone, for coming back to it
  // every conversation of a group, or of the whole list, as the server finds them all: none is left out for not being read yet
  function groupDays(key) {
    const d = new Date(), back = k => ymdOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - k)), m = /^(\d{4})-(\d\d)$/.exec(key);
    const r = key === 'today' ? [back(0), back(0)] : key === 'yesterday' ? [back(1), back(1)] : key === 'week' ? [back(6), back(2)] : key === 'month' ? [back(29), back(7)] : m ? [m[1] + '-' + m[2] + '-01', ymdOf(new Date(Number(m[1]), Number(m[2]), 0))] : ['', ''];
    const [f, t] = inRange(); return [f && f > r[0] ? f : r[0], t && (!r[1] || t < r[1]) ? t : r[1]];
  }
  async function pickMany(extra, on, btn) {
    if (btn) btn.disabled = true;
    const r = await ask(inboxUrl('', { ids: '1', group: '', ...extra }));
    if (btn) btn.disabled = false;
    if (!r || !r.ok) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    for (const tag of r.tags) if (on) chatState.picked.add(tag); else chatState.picked.delete(tag);
    if (r.cut) toast(Tx('SayTheFirstArePickedPickTheRestOnceTheseAreDone88vt', "The first {} are picked: pick the rest once these are done", n(r.tags.length)));
    sideDraw(true, true);
  }
  document.addEventListener('click', async e => {
    const t = e.target; if (!t.closest || !t.closest('#main .mside')) return;
    const st = t.closest('[data-instate]'), done = t.closest('[data-indone]'), more = t.closest('[data-inmore]'), box = t.closest('[data-inpick]'), gbox = t.closest('[data-ingpick]');
    if (st) { chatState.status = st.dataset.instate; return msgRedraw(); }
    if (t.closest('[data-inpanel]')) { chatState.panel = !chatState.panel; return toolsDraw(); }
    if (t.closest('[data-inclear]')) { Object.assign(chatState, { date: '', from: '', to: '', kind: '', listing: '', assignee: '' }); return msgRedraw(); }
    const many = t.closest('[data-inmany]'); if (many) return inMany(many.dataset.inmany, {});
    if (t.closest('[data-inpickmode]')) { chatState.pick = !chatState.pick; if (!chatState.pick) chatState.picked.clear(); return sideDraw(true, true); }
    if (t.closest('[data-inunpick]')) { chatState.picked.clear(); return sideDraw(true, true); }
    if (box) { e.stopPropagation(); return pickRow(box.dataset.inpick, box.checked, e.shiftKey); }
    if (gbox) { const g = gbox.dataset.ingpick, by = chatState.group, [from, to] = by === 'date' ? groupDays(g) : inRange();
      return pickMany({ from, to, ...(by === 'listing' ? { listing: g } : by === 'source' ? { source: g } : by === 'kind' ? { kind: g } : by === 'state' ? { state: g } : {}) }, gbox.checked, null); }
    const all = t.closest('[data-inpickall]'); if (all) return pickMany({}, true, all);
    const mark = t.closest('[data-inmark]');
    if (mark) {
      const on = mark.dataset.inmark === '1', tags = [...chatState.picked], many = tags.length;
      if (!many || mark.disabled) return;
      // many at once is said again before it is done: a second press does it
      if (many > 20 && !mark.dataset.armed) { mark.dataset.armed = '1'; mark.querySelector('span').textContent = on ? Tx('SayPressAgainToMarkAsDone6w6g', "Press again to mark {} as done", n(many)) : Tx('SayPressAgainToMarkAsPending9xbo', "Press again to mark {} as pending", n(many)); return; }
      for (const b of document.querySelectorAll('#main .inpickbar button')) b.disabled = true;
      let made = 0;
      for (let i = 0; i < tags.length; i += 100) {
        const r = await post('/api/inbox/done', { threads: tags.slice(i, i + 100), done: on }).catch(() => null);
        if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); break; }
        made += Math.min(100, tags.length - i); mark.querySelector('span').textContent = n(made) + ' / ' + n(many);
      }
      toast(on ? Tx('SayMarkedAsDone1yrz', "{} marked as done", n(made)) : Tx('SayMarkedAsPending4vrr', "{} marked as pending", n(made)));
      chatState.picked.clear(); chatState.pick = false; menuNumsAt = 0; menuNums(true);
      return msgRedraw();
    }
    if (done) {
      e.preventDefault(); if (done.disabled) return; done.disabled = true;
      const on = done.dataset.on === '1', r = await post('/api/inbox/done', { thread: done.dataset.indone, done: on }).catch(() => null);
      if (!r || !r.ok) { done.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
      toast(on ? Tx('SayMarkedAsDone', "Marked as done") : Tx('SayPendingAgain', "Pending again"));
      // shown at once: its row leaves the list it was in (or stays, marked, where the list holds both), and the counts follow
      const tag = done.dataset.indone, row = msgSide.rows.get(tag), bx = msgSide.box;
      if (on) noWait(row, bx);
      if (row) { if (chatState.status === 'all') row.done = on; else msgSide.rows.delete(tag); }
      if (bx) { bx.pending = Math.max(0, (bx.pending || 0) + (on ? -1 : 1)); bx.done = Math.max(0, (bx.done || 0) + (on ? 1 : -1)); if (chatState.status !== 'all') bx.matching = Math.max(0, (bx.matching || 0) - 1); }
      sideDraw(true, true);
      menuNumsAt = 0; menuNums(true);
      return;
    }
    if (more) return sideMore(more);
  });
  // the button over a thread that says it is done turns as soon as it is pressed, wherever it is
  document.addEventListener('click', async e => {
    const over = e.target.closest && e.target.closest('#main .mmain .indoneb[data-indone]'); if (!over || over.disabled) return;
    over.disabled = true;
    const on = over.dataset.on === '1', tag = over.dataset.indone, r = await post('/api/inbox/done', { thread: tag, done: on }).catch(() => null);
    if (!r || !r.ok) { over.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    toast(on ? Tx('SayMarkedAsDone', "Marked as done") : Tx('SayPendingAgain', "Pending again"));
    const row = msgSide.rows.get(tag), bx = msgSide.box;
    if (on) noWait(row, bx);
    if (row) { row.snoozed = undefined; if (chatState.status === 'all') row.done = on; else if ((chatState.status === 'done') !== on) msgSide.rows.delete(tag); }
    if (bx) { bx.pending = Math.max(0, (bx.pending || 0) + (on ? -1 : 1)); bx.done = Math.max(0, (bx.done || 0) + (on ? 1 : -1)); }
    sideDraw(true, true); menuNumsAt = 0; menuNums(true); render();
  });
  // A conversation with an AI app: the member's questions on the right, its answers on the left, each marked private or
  // public; a public one is an intent anyone can open. Writing here asks it in private, as a message to it alone.
  async function aiThreadPage(handle) {
    const before = new URLSearchParams(location.search).get('before') || '';
    const r = await get('/api/messages/' + encodeURIComponent('ai:' + handle) + (/^\d{1,18}$/.test(before) ? '?before=' + before : ''));
    const back = '<a class="btn line small mback" href="' + urlOf('messages') + '" aria-label="' + Hx('SayAllYourConversations', "All your {conversations}") + '">' + icon('arrow-left') + '</a>';
    if (!r || r.missing) return '<div class="chathead">' + back + '</div>' + empty(Tx('SayThatConversationCannotBeOpened', "That {conversation} cannot be opened"), Tx('SayNoAIModelIsCalled4j29', "No {AI model} is called @{}.", handle));
    document.title = r.app.name + ' | ' + W('Messages');
    const key = 'ai:' + r.app.handle;
    if (chatState.key !== key) { chatState.key = key; chatState.bottom = true; chatState.files = []; }
    ready = () => { const box = $('chatbox'); if (box) { box.value = chatDraft.get(key) || ''; chatGrow(box); } drawChatFiles(); if (chatState.bottom) chatToEnd(); };
    const msg = m => { const body = rich((m.title ? m.title + '\n' : '') + String(m.text || ''), m.known, m.files, 'task');      // read as a conversation: the lines that only wire an intent (its ideas, the intent it answers) are left out; the intent itself has them all
      return '<li class="msg' + (m.mine ? ' own' : '') + '" data-mid="' + esc(m.hashtag) + '">' + (!m.mine ? '<a class="msgav" href="/@' + esc(m.by.handle) + '" data-glance="@' + esc(m.by.handle) + '">' + avatar(m.by) + '</a>' : '')
        + '<div class="bubble">' + (!m.mine ? '<b class="msgby">' + esc(m.by.name || m.by.handle) + '</b>' : '')
        + (m.closed ? '<p class="dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</p>' : body.html + mediaOf({ files: body.media }, body.media))
        + '<a class="msgwhen" href="/' + esc(m.hashtag) + '" title="' + esc(new Date(m.time).toLocaleString()) + '">' + (m.public ? icon('hashtag') + ' ' + Hx('SayPublicIntent52wg', "Public {intent} ·") + ' ' : icon('lock') + ' ') + ago(m.time) + '</a></div></li>'; };
    return '<div class="chathead">' + back + '<a href="/@' + esc(r.app.handle) + '" data-glance="@' + esc(r.app.handle) + '">' + avatar(r.app) + '</a><div><b>' + esc(r.app.name) + ' <i class="aitag">' + Hx('SayAI7ibg', "AI") + '</i></b><small class="dim">' + Hx('SayYourQuestionsToAndItsAnswersPrivateAndPublic3rkq', "Your questions to @{} and its answers, private and public", esc(r.app.handle)) + '</small></div></div>'
      + (r.older ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '?before=' + esc(r.older) + '">' + Hx('SayEarlier', "Earlier") + '</a></p>' : '')
      + (before ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '">' + Hx('SayTheLatest', "The latest") + '</a></p>' : '')
      + (r.messages.length ? '<ol class="msgs">' + r.messages.map(msg).join('') + '</ol>' : '<p class="dim chatfirst">' + Hx('SayNothingYetAskSomething398w', "Nothing yet. Ask @{} something.", esc(r.app.handle)) + '</p>')
      + (r.connected ? '<form class="chatsend" data-chatsend="' + esc(r.app.handle) + '"><div id="chatfiles" class="chatfiles"></div><div class="chatrow"><label class="btn line small chatadd" title="' + Hx('SayAPhotoOrAVideo', "A photo or a video") + '" aria-label="' + Hx('SayAddAPhotoOrAVideo', "Add a photo or a video") + '">' + icon('image') + '<input type="file" id="chatfile" accept="image/*,video/*" multiple hidden></label>'
          + '<textarea id="chatbox" rows="1" placeholder="' + Hx('SayAskPrivately2bo6', "Ask @{}, privately", esc(r.app.handle)) + '" aria-label="' + Hx('SayAPrivateQuestionTo2mdi', "A private question to {}", esc(r.app.name)) + '"></textarea><button class="btn small">' + Hx('SaySend', "Send") + '</button></div><p class="dim" data-msg aria-live="polite"></p></form>'
        : '<p class="note dim chatfirst">' + icon('lock') + ' ' + Hx('SayFollowAndConnectYourOwnKeyToAskItHere0u96', "Follow @{} and connect your own key to ask it here.", esc(r.app.handle)) + ' <a class="at" href="/@' + esc(r.app.handle) + '">@' + esc(r.app.handle) + '</a></p>');
  }
  async function chatPage(key) {
    const before = new URLSearchParams(location.search).get('before') || '';
    const r = await get('/api/messages/' + key.split('+').map(encodeURIComponent).join('+') + (/^\d{1,18}$/.test(before) ? '?before=' + before : ''));
    const back = '<a class="btn line small mback" href="' + urlOf('messages') + '" aria-label="' + Hx('SayAllYourConversations', "All your {conversations}") + '">' + icon('arrow-left') + '</a>';
    if (r && r.aiThread) return aiThreadPage(r.aiThread);
    if (!r || r.missing) return '<div class="chathead">' + back + '</div>' + empty(Tx('SayThatChatCannotBeOpened', "That chat cannot be opened"), r && r.missing ? Tx('SayIsNotOnMench0yjo', "@{} is not on {Mench}.", (r.missing.join(', @'))) : Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    const others = r.members.filter(u => u.id !== ME.id), group = others.length > 1;
    document.title = (others.length ? others.map(u => u.name || u.handle).join(', ') : ME.name) + ' | ' + W('Messages');
    if (chatState.key !== r.key) { chatState.key = r.key; chatState.bottom = true; chatState.files = []; chatState.reply = null; }
    chatLooked(r.key, r.messages);
    if (r.key !== key && location.pathname !== chatHref(r.key)) history.replaceState(null, '', chatHref(r.key) + location.search);
    ready = () => { const box = $('chatbox'); if (box) { box.value = chatDraft.get(r.key) || ''; chatGrow(box); } drawChatFiles(); if (chatState.bottom) chatToEnd(); };
    const msg = m => {
      const drop = m.answers ? new Set(['+#' + m.answers.hashtag.toLowerCase()]) : null;      // the line that names the message it answers is shown as the quote above it
      const body = rich((m.title && !(drop && drop.has(m.title.toLowerCase())) ? m.title + '\n' : '') + String(m.text || ''), m.known, m.files, m.task ? 'task' : 'chat', drop);      // a task in a chat reads as it does in the task app, which it opens in
      const snip = [m.title || '', ...String(m.text || '').split('\n')].filter(l => !/^\s*[;+][@#]/.test(l)).join(' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      return '<li class="msg' + (m.mine ? ' own' : '') + '" data-mid="' + esc(m.hashtag) + '" data-mby="' + esc(m.by.name || m.by.handle) + '" data-msnip="' + esc(snip || Tx('SayAPhotoOrAVideo', "A photo or a video")) + '">' + (group && !m.mine ? '<a class="msgav" href="/@' + esc(m.by.handle) + '" data-glance="@' + esc(m.by.handle) + '">' + avatar(m.by) + '</a>' : '')
        + '<div class="bubble">' + (group && !m.mine ? '<b class="msgby">' + esc(m.by.name || m.by.handle) + '</b>' : '')
        + (m.answers ? '<button type="button" class="msgq" data-mgo="' + esc(m.answers.hashtag) + '"><b>' + esc(m.answers.name) + '</b><span>' + esc(m.answers.text) + '</span></button>' : '')
        + (m.closed ? '<p class="dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</p>' : (m.task ? '<a class="msgtask" href="' + esc(urlOf('tasks') + '?task=' + encodeURIComponent(m.hashtag)) + '">' + pic('tasks', 'list-check') + esc(W('todo')) + '</a>' : '') + body.html + mediaOf({ files: body.media }, body.media))
        + '<a class="msgwhen" href="/' + esc(m.hashtag) + '" title="' + esc(new Date(m.time).toLocaleString()) + '">' + ago(m.time) + '</a>'
        + reactsOf(m.reactions) + '</div>'
        + (m.closed ? '' : '<span class="msgacts"><button type="button" data-mreply aria-label="' + Hx('SayAnswerThisMessage', "Answer this {message}") + '" title="' + Hx('SayAnswerThisMessage', "Answer this {message}") + '">' + icon('comment') + '</button><button type="button" data-mreact aria-haspopup="menu" aria-label="' + Hx('SayReactWithAnEmoji', "React with an emoji") + '" title="' + Hx('SayReactWithAnEmoji', "React with an emoji") + '">' + icon('face-smile') + '</button></span>')
        + '</li>';
    };
    // a request: said above the chat, with the two answers to it
    const asking = !r.request ? '' : '<div class="chatask" role="status">' + pic('MessageRequests', 'comment') + '<span><b>@' + esc(r.request.from) + '</b> ' + Hx('SayIsNotSomeoneYouFollowAcceptToKeepThisChatWit31v6', "is not someone you follow. Accept to keep this chat with your {messages}. Answering accepts it too.") + '</span>'
      + '<span class="row"><button type="button" class="btn small" data-maccept="' + esc(r.request.from) + '">' + Hx('SayAccept', "Accept") + '</button><button type="button" class="btn line small" data-mblock="' + esc(r.request.from) + '">' + Hx('SayBlock', "Block") + '</button></span></div>';
    return '<div class="chathead">' + back + others.slice(0, 4).map(u => '<a href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u) + '</a>').join('') + '<div><b>' + (others.length ? people(others) : Hx('SayIntentsToYourself', "{Intents} to yourself")) + '</b><small class="dim">'
        + icon('lock') + ' ' + Hx('SayPrivateOnlyCanReadThisChat0epm', "Private: only {} can read this chat", (others.length ? Hx('SayYouAnd3nfc', "you and {}", (group ? Hx('SayThesePeople3vyy', "these {} people", others.length) : '@' + esc(others[0].handle))) : Hx('SayYou8pmq', "you"))) + '</small></div></div>'
      + asking
      + (r.older ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(r.key)) + '?before=' + esc(r.older) + '">' + Hx('SayEarlierMessages', "Earlier {messages}") + '</a></p>' : '')
      + (before ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(r.key)) + '">' + Hx('SayTheLatestMessages', "The latest {messages}") + '</a></p>' : '')
      + (r.messages.length ? '<ol class="msgs">' + r.messages.map(msg).join('') + '</ol>' : '<p class="dim chatfirst">' + Hx('SayNothingHereYetWriteTheFirstMessage54s0', "Nothing here yet. Write the first {message}.") + '</p>')
      + (r.seen && r.seen.length ? '<p class="msgseen">' + icon('check') + (group ? Hx('SaySeenBy7kt7', "Seen by {}", (r.seen.map(h => '@' + esc(h)).join(', '))) : Hx('SaySeen', "Seen")) + '</p>' : '')
      + '<form class="chatsend" data-chatsend="' + esc(r.key) + '"><div id="chatre" class="chatre"' + (chatState.reply ? '' : ' hidden') + '>' + chatReHtml() + '</div><div id="chatfiles" class="chatfiles"></div><div class="chatrow"><label class="btn line small chatadd" title="' + Hx('SayAPhotoOrAVideo', "A photo or a video") + '" aria-label="' + Hx('SayAddAPhotoOrAVideo', "Add a photo or a video") + '">' + icon('image') + '<input type="file" id="chatfile" accept="image/*,video/*" multiple hidden></label>'
      + '<textarea id="chatbox" rows="1" placeholder="' + Hx('SayAMessage', "{A message}") + '" aria-label="' + Hx('SayAMessageTo8mcq', "{A message} to {}", (esc(others.length ? people(others) : Tx('SayYourself60d3', "yourself")))) + '"></textarea><button class="btn small">' + Hx('SaySend', "Send") + '</button></div><p class="dim" data-msg aria-live="polite"></p></form>';
  }
  // The reactions under a message: each emoji with how many gave it; the reader's own is marked, and a press takes it back
  const reactsOf = list => !list || !list.length ? '<span class="msgre" data-msgre hidden></span>' : '<span class="msgre" data-msgre>' + list.map(x => '<button type="button" data-mre="' + esc(x.emoji) + '" aria-pressed="' + !!x.mine + '" title="' + (x.mine ? Hx('SayTakeYourReactionBack', "Take your reaction back") : Hx('SayReactWithThisToo', "React with this too")) + '">' + esc(x.emoji) + (x.count > 1 ? '<i>' + x.count + '</i>' : '') + '</button>').join('') + '</span>';
  const chatReHtml = () => chatState.reply ? '<span>' + icon('comment') + ' ' + Hx('SayAnswering3rh9', "Answering {}: {}", '<b>' + esc(chatState.reply.by) + '</b>', esc(chatState.reply.text)) + '</span><button type="button" data-mreoff aria-label="' + Hx('SayDoNotAnswerThatMessage', "Do not answer that {message}") + '">' + icon('times') + '</button>' : '';
  const QUICK = ['\u{1F44D}', '\u2764\uFE0F', '\u{1F602}', '\u{1F62E}', '\u{1F622}', '\u{1F64F}'];
  let reMenu = null;
  const reClose = () => { if (reMenu) { reMenu.remove(); reMenu = null; } };
  async function reactTo(li, emoji) {
    const r = await post('/api/react', { intent: li.dataset.mid, emoji }).catch(() => null);
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const at = li.querySelector('[data-msgre]'); if (at) at.outerHTML = reactsOf(r.reactions);
  }
  document.addEventListener('click', async e => {
    const t = e.target;
    const asks = t.closest('[data-chatasks]'); if (asks) { chatState.requests = !chatState.requests; return msgRedraw(); }
    const pick = t.closest('.remenu [data-e]'); if (pick && reMenu) { const li = reMenu.li; reClose(); return reactTo(li, pick.dataset.e); }
    if (reMenu && !t.closest('.remenu')) reClose();
    const li = t.closest('li.msg');
    if (t.closest('[data-mre]') && li) return reactTo(li, t.closest('[data-mre]').dataset.mre);
    if (t.closest('[data-mreact]') && li) {
      const b = t.closest('[data-mreact]'), menu = document.createElement('div'); menu.className = 'remenu'; menu.setAttribute('role', 'menu'); menu.li = li;
      menu.innerHTML = QUICK.map(x => '<button type="button" role="menuitem" data-e="' + x + '">' + x + '</button>').join('');
      document.body.appendChild(menu);
      const r = b.getBoundingClientRect(), w = menu.offsetWidth; menu.style.left = Math.max(8, Math.min(r.left - w / 2, innerWidth - w - 8)) + 'px'; menu.style.top = Math.max(8, r.top - menu.offsetHeight - 6) + 'px';
      reMenu = menu; return;
    }
    if (t.closest('[data-mreply]') && li) { chatState.reply = { tag: li.dataset.mid, by: li.dataset.mby, text: li.dataset.msnip }; const at = $('chatre'); if (at) { at.innerHTML = chatReHtml(); at.hidden = false; } const box = $('chatbox'); if (box) box.focus(); return; }
    if (t.closest('[data-mreoff]')) { chatState.reply = null; const at = $('chatre'); if (at) { at.innerHTML = ''; at.hidden = true; } return; }
    const goq = t.closest('[data-mgo]'); if (goq) { const to = document.querySelector('li.msg[data-mid="' + CSS.escape(goq.dataset.mgo) + '"]'); if (to) { to.scrollIntoView({ block: 'center', behavior: 'smooth' }); to.classList.add('flash'); setTimeout(() => to.classList.remove('flash'), 1400); } else go('/' + goq.dataset.mgo); return; }
    const acc = t.closest('[data-maccept]'); if (acc) { const r = await post('/api/act', { verb: 'acceptMessages', entity: acc.dataset.maccept, on: true }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); chatState.requests = false; toast(Tx('SayAcceptedItIsWithYourMessagesNow6tok', "Accepted: it is with your {messages} now")); return render(); }
    const blk = t.closest('[data-mblock]'); if (blk) { if (!(await sure(Tx('SayBlock5gbh', "Block @{}?", blk.dataset.mblock), Tx('SayBlock', "Block"), Tx('SayNeitherOfYouWillSeeOrReachTheOtherYouCanUnbl42zv', "Neither of you will see or reach the other. You can unblock them from their {profile}.")))) return;
      const r = await post('/api/act', { verb: 'block', entity: blk.dataset.mblock, on: true }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); chatState.requests = false; go(urlOf('messages')); return; }
  });
  window.addEventListener('scroll', reClose, { passive: true });
  const chatGrow = box => { box.style.height = 'auto'; box.style.height = Math.min(220, box.scrollHeight + 2) + 'px'; };
  function drawChatFiles() {
    const at = $('chatfiles'); if (!at) return;
    at.innerHTML = chatState.files.map((f, i) => '<span class="chatf">' + (f.kind === 'video' ? icon('film') : f.kind === 'audio' ? icon('microphone') : '<img src="' + esc(f.url) + '" alt="">') + (f.busy ? '<i>' + Math.round(f.busy * 100) + '%</i>' : '') + '<button type="button" data-chatunf="' + i + '" aria-label="' + Hx('SayTakeItOut', "Take it out") + '">' + icon('times') + '</button></span>').join('');
  }
  window.addEventListener('scroll', () => { if (route()[0] === 'messages') chatState.bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80; }, { passive: true });
  document.addEventListener('input', e => { if (e.target.id === 'chatbox') { chatDraft.set(chatState.key, e.target.value); chatGrow(e.target); } });
  document.addEventListener('keydown', e => { if (e.target.id === 'chatbox' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
  document.addEventListener('click', e => {
    const nw = e.target.closest('[data-chatnew]'); if (nw) { const f = document.querySelector('[data-chatto]'); if (f) { f.hidden = !f.hidden; if (!f.hidden) $('chatto').focus(); } return; }
    const un = e.target.closest('[data-chatunf]'); if (un) { chatState.files.splice(Number(un.dataset.chatunf), 1); drawChatFiles(); return; }
  });
  let chatToTimer = 0;
  document.addEventListener('input', e => {
    if (e.target.id !== 'chatto') return;
    clearTimeout(chatToTimer);
    const last = e.target.value.split(/[\s,]+/).pop().replace(/^@/, '');
    if (!last) return;
    chatToTimer = setTimeout(async () => { const got = await ask('/api/suggest?sign=%40&q=' + encodeURIComponent(last)), list = $('chattolist'), before = e.target.value.replace(/[^\s,]*$/, '');
      if (got && list) list.innerHTML = got.map(x => '<option value="' + esc(before + '@' + x.name) + '">' + esc(x.title || '') + '</option>').join(''); }, 150);
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-chatto]')) return;
    e.preventDefault();
    const handles = [...new Set(f.to.value.split(/[\s,+]+/).map(h => h.replace(/^@/, '').trim()).filter(h => /^[A-Za-z0-9_]{1,80}$/.test(h)))];
    if (!handles.length) { $('chattosay').textContent = Tx('SayNameOnePersonOrSeveralForAGroupHandleAnother2hw1', "Name one person, or several for a group: @{handle}, @another"); return; }
    go(chatHref(handles.sort((a, b) => a.localeCompare(b)).join('+')));
  });
  document.addEventListener('change', async e => {
    if (e.target.id !== 'chatfile') return;
    const files = [...e.target.files]; e.target.value = '';
    for (const file of files) {
      const kind = /^video\//.test(file.type) ? 'video' : 'photo', item = { kind, url: kind === 'photo' ? URL.createObjectURL(file) : '', busy: 0.01 };
      chatState.files.push(item); drawChatFiles();
      const r = await sendFile(await smaller(file), part => { item.busy = Math.max(0.01, part); drawChatFiles(); }, true);
      item.busy = 0;
      if (!r.ok) { chatState.files.splice(chatState.files.indexOf(item), 1); toast(r.error || Tx('SayThatFileCouldNotBeSent', "That file could not be sent")); }
      else { item.handle = r.handle; item.url = item.url || r.url; }
      drawChatFiles();
    }
  });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-chatsend]')) return;
    e.preventDefault();
    const box = $('chatbox'), btn = f.querySelector('button.btn:not(.chatadd)'), say = f.querySelector('[data-msg]');
    if (btn.disabled) return;
    if (chatState.files.some(x => x.busy)) { say.textContent = Tx('SayWaitForTheFilesToFinishSending', "Wait for the files to finish sending"); return; }
    const text = box.value, files = chatState.files.filter(x => x.handle).map(x => x.handle);
    if (!text.trim() && !files.length) return;
    btn.disabled = true; say.textContent = '';
    try {
      const r = await post('/api/messages', { to: f.dataset.chatsend.split('+').filter(Boolean).length ? f.dataset.chatsend.split('+') : [ME.handle], text, files, reply: chatState.reply ? chatState.reply.tag : undefined });
      if (!r.ok) { say.textContent = r.error || Tx('SayThatDidNotGoThrough', "That did not go through"); return; }
      box.value = ''; chatDraft.delete(chatState.key); chatState.files = []; chatState.bottom = true; chatState.reply = null;
      render();
    } catch (err) { say.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); } finally { btn.disabled = false; }
  });
