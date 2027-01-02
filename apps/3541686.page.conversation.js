  /* The menu over a conversation: on its left, who it is assigned to (where two or more team entities Genie is on for could
     take it); on its right, compact: read, snooze, priority, star, done; and More, with what it shows (all of it, the messages or the actions alone) and, for one a
     connection brought in, a summary and a translation made by the member's own AI app. Each is an entity under @MessagesConversationMenu, drawn in its followers' order with its own
     name. */
  const inTr = { key: '', to: null, map: {}, busy: false }, inLangs = { got: null };
  const whenSaid = iso => { const d = new Date(iso), today = new Date(); return d.toLocaleString(undefined, { weekday: d.toDateString() === today.toDateString() ? undefined : 'short', month: Math.abs(d - today) > 6 * 864e5 ? 'short' : undefined, day: Math.abs(d - today) > 6 * 864e5 ? 'numeric' : undefined, hour: 'numeric', minute: '2-digit' }); };
  function inMenu(r) {
    const tag = esc(r.tag), btn = (act, on, ic, h, label) => '<button type="button" class="inact' + (on ? ' on' : '') + '" data-inact="' + act + '" data-tag="' + tag + '" aria-pressed="' + !!on + '" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + coverIcon(h, ic) + '</button>';
    const staff = r.staff && r.staff.length > 1 ? '<label class="inassign" title="' + esc(W('MessagesAssignTo')) + '">' + pic('MessagesAssignTo', 'user') + '<select data-inassign="' + tag + '" aria-label="' + esc(W('MessagesAssignTo')) + '"><option value="">' + (r.assigned ? Hx('SayNoOne', "No one") : esc(W('MessagesAssignTo'))) + '</option>'
      + r.staff.map(t => '<option value="' + esc(t.handle) + '"' + (r.assigned && r.assigned.handle === t.handle ? ' selected' : '') + '>' + esc(t.name) + (t.job ? ' · ' + esc(t.job) : '') + '</option>').join('') + '</select></label>' : '';
    const item = ({ key: k, name, cover }) => k === 'read' ? btn(r.read ? 'unread' : 'read', r.read, r.read ? 'eye' : 'eye-slash', cover, r.read ? Tx('SayMarkAsUnread', "Mark as unread") : Tx('SayMarkAsRead', "Mark as read"))
      : k === 'snooze' ? '<span class="indrop"><button type="button" class="inact' + (r.snoozed ? ' on' : '') + '" data-indrop="snooze" aria-haspopup="true" aria-expanded="' + (chatState.drop === 'snooze') + '" title="' + esc(r.snoozed ? Tx('SaySnoozedUntil3mhs', "Snoozed until {}", whenSaid(r.snoozed)) : name) + '" aria-label="' + esc(name) + '">' + coverIcon(cover, 'clock') + '</button><div class="indropmenu" role="menu"' + (chatState.drop === 'snooze' ? '' : ' hidden') + '>'
          + (r.snoozed ? '<button type="button" role="menuitem" data-inact="unsnooze" data-tag="' + tag + '"><b>' + Hx('SayEndTheSnooze', "End the snooze") + '</b><small>' + Hx('SaySnoozedUntil3mhs', "Snoozed until {}", esc(whenSaid(r.snoozed))) + '</small></button>' : '')
          + menuPairs('MessagesSnooze').map(([hours, said]) => Number(hours) > 0 ? '<button type="button" role="menuitem" data-insnooze="' + hours + '" data-tag="' + tag + '"><span>' + said + '</span><small>' + esc(whenSaid(new Date(Date.now() + hours * 36e5).toISOString())) + '</small></button>'
            : '<form class="insnoozeat" data-insnoozeat="' + tag + '"><label><span>' + said + '</span><input type="datetime-local" name="at" required min="' + esc(new Date(Date.now() - new Date().getTimezoneOffset() * 6e4 + 6e4).toISOString().slice(0, 16)) + '"></label><button class="btn small">' + esc(W('MessagesSnooze')) + '</button></form>').join('') + '</div></span>'
      : k === 'priority' ? btn(r.priority ? 'unpriority' : 'priority', r.priority, 'flag', cover, r.priority ? Tx('SayNotAPriority', "Not a priority") : name)
      : k === 'star' ? btn(r.starred ? 'unstar' : 'star', r.starred, 'star', cover, r.starred ? Tx('SayUnstar', "Unstar") : name)
      : k === 'done' ? (over => '<button type="button" class="inact indoneb' + (over ? ' on' : '') + '" data-indone="' + tag + '" data-on="' + (over ? '0' : '1') + '" aria-pressed="' + over + '" title="' + esc(over ? Tx('SayMarkAsPending', "Mark as pending") : name) + '" aria-label="' + esc(over ? Tx('SayMarkAsPending', "Mark as pending") : name) + '">' + coverIcon(cover, 'check') + '</button>')(!!r.done && !r.snoozed)
      : '<span class="indrop"><button type="button" class="inact" data-indrop="more" aria-haspopup="true" aria-expanded="' + (chatState.drop === 'more') + '" title="' + esc(name) + '" aria-label="' + esc(name) + '">' + coverIcon(cover, 'bars') + '</button><div class="indropmenu wide" role="menu"' + (chatState.drop === 'more' ? '' : ' hidden') + '>'
          + menuChoices('MessagesOnly').map(e => '<button type="button" role="menuitemradio" aria-checked="' + (chatState.only === e.key) + '" data-inonly="' + e.key + '">' + (chatState.only === e.key ? icon('check') : coverIcon(e.cover, 'circle')) + '<span>' + esc(e.name) + '</span></button>').join('')
          + (r.own ? '' : '<button type="button" role="menuitem" data-insum="' + tag + '">' + pic('MessagesSummarize', 'list-check') + '<span>' + esc(W('MessagesSummarize')) + '</span></button>'
          + '<form class="intrform" data-intr="' + tag + '"><span>' + pic('MessagesTranslate', 'comment') + esc(W('MessagesTranslate')) + '</span><select name="to" aria-label="' + esc(W('MessagesTranslate')) + '">'
            + (inLangs.got && inLangs.got.languages ? inLangs.got.languages.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === ((r.primary || {}).handle || 'English') ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('')
              : '<option value="' + esc((r.primary || {}).handle || '') + '">' + esc((r.primary || {}).name || Tx('SayEnglish', "{English}")) + '</option>') + '</select><button class="btn small">' + esc(W('MessagesTranslate')) + '</button></form>')
          + (inTr.to ? '<button type="button" role="menuitem" data-inuntr>' + icon('eye-slash') + '<span>' + Hx('SayHideTheTranslation', "Hide the translation") + '</span></button>' : '') + '</div></span>';
    return '<div class="inmenu" data-inmenu="' + tag + '">' + staff + '<span class="inacts" role="toolbar" aria-label="' + esc(W('MessagesConversationMenu')) + '">' + menuChoices('MessagesConversationMenu').map(item).join('') + '</span></div>';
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
    // person's own, what is left for a person, or that nothing answers it. Once it answered by itself, that is said.
    const g = r.genie; inGenieSaid = g && g.current && g.state === 'read' ? g.reply || '' : '';
    const genie = !g ? '' : g.state === 'auto' ? '<p class="inmarks"><span class="inmark">' + pic('GenieAI', 'robot') + '<span>' + Hx('SayGenieAIAnsweredTheGuestByItself1qho', "{Genie AI} answered the {guest} by itself") + (g.skill ? Hx('SayByTheSkill4ap9', ", by the {skill} {}", esc(g.skill.name)) : '') + '</span></span></p>'
      : g.current && g.state === 'read' ? '<section class="insum ingenie"><h3>' + pic('GenieAI', 'robot') + esc(W('GenieAI')) + (g.reply ? '<small class="dim">' + esc((g.asks || [g]).map(a => a.skill && a.skill.name).filter(Boolean).join(', ') || (g.review ? '' : W('GenieAnsweredFromFacts'))) + ' ' + Hx('SaySure8za1', "· {}% sure", n(g.confidence)) + '</small>' : '')
        + (g.reply && ((r.a || {}).can || {}).text ? '<button type="button" class="btn small line" data-ingenie>' + (g.review ? Hx('SayCopyTheAnswer', "Copy the answer") : Hx('SayUseThisAnswer', "Use this answer")) + '</button>' : '') + '</h3><p>' + esc(g.reply || g.note || '') + '</p>' + (g.reply && g.person ? '<p class="dim">' + pic('GenieWaitsForAPerson') + ' ' + esc(g.person) + '</p>' : '') + inToDo(g, ((r.a || {}).can || {}).text) + gaStands(g) + lawKept(g.law) + '</section>' : '';
    return (marks ? '<p class="inmarks">' + marks + '</p>' : '') + offer + shown + sum + genie;
  }
  document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('[data-ingenie]') || !inGenieSaid) return; const box = document.querySelector('form[data-insend] textarea'); if (!box) return copyText(inGenieSaid);      /* (a review is answered where it stands) */ box.value = inGenieSaid; box.focus(); box.dispatchEvent(new Event('input', { bubbles: true })); });
  // what somebody has to do for it, as Genie AI says it: a task with one press, and then the way to it
  const inToDo = (g, can) => (!g.task ? '' : '<p class="intask">' + pic('GenieAsksForATask') + ' <span>' + esc(g.task) + '</span>' + (g.made ? ' <a class="u" href="/' + esc(g.made) + '">' + Hx('SayOpenTheTask', "Open the {task}") + '</a>' : can ? ' <button type="button" class="btn small line" data-intask="' + esc(g.reading) + '">' + Hx('SayMakeTheTask', "Make the {task}") + '</button>' : '') + '</p>');
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-intask]'); if (!b) return; const at = b.closest('.intask'), was = at.innerHTML;
    tellAt({ on: 'genietask/' + b.dataset.intask, to: '/api/genieai', body: { do: 'task', reading: b.dataset.intask }, again: false, show: is => { at.innerHTML = was; const x = at.querySelector('button'); if (is && x) x.outerHTML = '<i class="skchip">' + icon('check') + ' ' + Hx('SayItIsATaskNow', "It is {a task} now") + '</i>'; }, yes: r => { const c = at.querySelector('.skchip'); if (c && r.task) c.outerHTML = '<a class="u" href="/' + esc(r.task.tag) + '">' + Hx('SayOpenTheTask', "Open the {task}") + '</a>'; } }); });
  const langName = code => { try { return new Intl.DisplayNames([navigator.language || 'en'], { type: 'language' }).of(code) || code; } catch (e) { return code; } };
  // read, said as soon as a conversation shows, and in the list beside it. One the member just marked unread stays so until they open it again
  const inMarkRead = tag => { if (chatState.hold !== tag) talkMark([tag], 'read'); };
  // every language, with the member's primary one first, once
  async function inLanguages() { if (!inLangs.got) inLangs.got = await get('/api/inbox/languages').catch(() => null); return inLangs.got; }
  async function inTranslate(tag, to) {
    if (inTr.busy) return; inTr.busy = true; toast(Tx('SayTranslating85dr', "Translating…"));
    const r = await post('/api/inbox/translate', { thread: tag, to }).catch(() => null);
    inTr.busy = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    Object.assign(inTr, { key: 'in:' + tag, to: r.to, map: r.messages || {} });
    toast(r.made ? Tx('SayTranslatedInto5d2s', "Translated into {}", r.to.name) : Tx('SayShownIn9e0l', "Shown in {}", r.to.name)); talkDraw();
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest) return;
    const t = e.target, drop = t.closest('[data-indrop]');
    // a menu opens under its button, and closes on a press anywhere else
    for (const m of document.querySelectorAll('.indropmenu:not([hidden])')) if (!m.parentElement.contains(t)) { m.hidden = true; chatState.drop = ''; const b = m.parentElement.querySelector('[data-indrop]'); if (b) b.setAttribute('aria-expanded', 'false'); }
    if (drop) {
      e.preventDefault(); const m = drop.parentElement.querySelector('.indropmenu'), open = m.hidden; m.hidden = !open; chatState.drop = open ? drop.dataset.indrop : ''; drop.setAttribute('aria-expanded', String(open));
      if (open && drop.dataset.indrop === 'more') {      // the languages, the member's primary one first
        const sel = m.querySelector('select[name=to]'), L = await inLanguages();
        if (sel && L && L.languages && sel.options.length < 2) { const first = (L.primary || {}).handle || sel.value || 'English'; sel.innerHTML = L.languages.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === first ? ' selected' : '') + '>' + esc(x.name) + '</option>').join(''); }
      }
      return;
    }
    const act = t.closest('[data-inact]:not(.indoneb)'), snooze = t.closest('[data-insnooze]'), sum = t.closest('[data-insum]'), to = t.closest('[data-intrto]'), untr = t.closest('[data-inuntr]');
    if (untr) { e.preventDefault(); Object.assign(inTr, { to: null, map: {} }); chatState.drop = ''; return talkDraw(); }
    const only = t.closest('[data-inonly]'); if (only) { e.preventDefault(); chatState.only = only.dataset.inonly; chatState.drop = ''; talkDraw(); return render(); }      // (of what is here already at once, and then of all that was said)
    const prim = t.closest('[data-inprimary]');
    if (prim) { e.preventDefault(); return void atOnce({ on: 'language', part: 'primary', quiet: true, to: '/api/inbox/primary', body: { language: prim.dataset.inprimary }, show: on => { prim.hidden = on; }, yes: r => { inLangs.got = null; toast(Tx('SayIsYourPrimaryLanguageNow6222', "{} is your primary language now", r.primary.name)); render(); } }); }
    if (to) { e.preventDefault(); return inTranslate(to.dataset.tag, to.dataset.intrto); }
    if (sum) {
      e.preventDefault(); if (sum.disabled) return; sum.disabled = true; toast(Tx('SaySummarizing1de5', "Summarizing…"));
      const r = await post('/api/inbox/summary', { thread: sum.dataset.insum }).catch(() => null);
      sum.disabled = false;
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      return render();
    }
    if (!act && !snooze) return;
    e.preventDefault(); inDo((act || snooze).dataset.tag, act ? act.dataset.inact : 'snooze', snooze ? new Date(Date.now() + Number(snooze.dataset.insnooze) * 36e5).toISOString() : undefined);
  });
  // A mark over a conversation: it shows at once, over it and in the list beside it, and what was done is said (3541686.page.atonce.js). `x`: until when it is snoozed, or who it is given to
  function inDo(tag, what, x) { chatState.hold = what === 'unread' ? tag : ''; chatState.drop = ''; talkMark([tag], what, x); toast(menuSay('MessagesDid', what, what === 'snooze' ? whenSaid(x) : '')); }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches) return;
    if (f.matches('[data-insnoozeat]')) {
      e.preventDefault(); const at = f.elements.at.value; if (at) inDo(f.dataset.insnoozeat, 'snooze', new Date(at).toISOString()); return;
    }
    if (f.matches('[data-intr]')) { e.preventDefault(); return inTranslate(f.dataset.intr, f.elements.to.value); }
  });
  document.addEventListener('change', e => {
    const sel = e.target.closest && e.target.closest('[data-inassign]'); if (!sel) return;
    inDo(sel.dataset.inassign, sel.value ? 'assign' : 'unassign', sel.value ? { handle: sel.value, name: sel.options[sel.selectedIndex].textContent.split(' · ')[0] } : undefined);
  });
  // which day, said for a stay: "Tue, Dec 30"
  const stayDay = t => new Date(t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  // where the stay of a guest's conversation stands today, for its head
  const staySays = s => { if (!s || !s.sure) return ''; const now = Date.now(), a = Date.parse(s.in), z = Date.parse(s.out), who = s.guests > 1 ? ', ' + Tx('SayGuests4wwl', "{} {guests}", n(s.guests)) : '';
    return now < a ? Tx('SayArrivesLeaves7wzq', "Arrives {}, leaves {}", stayDay(s.in), stayDay(s.out)) + who : now < z ? Tx('SayStayingUntil6edv', "Staying until {}", stayDay(s.out)) + who : Tx('SayLeft2nst', "Left {}", stayDay(s.out)); };
  // a conversation starts at its end, and what was being shown or written in the one before is left behind
  const talkAt = key => { if (chatState.key === key) return; if (chatState.key) begunKeep(chatState.key); Object.assign(chatState, { key, bottom: true, files: [], reply: null, only: '', hold: '', drop: '', crew: false, looked: '' }); };
  const backBtn = () => '<a class="btn line small mback" href="' + esc(listUrl()) + '" aria-label="' + Hx('SayAllYourConversations', "All your {conversations}") + '">' + icon('arrow-left') + '</a>';
  const older = (r, key, before) => (r.older ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '?before=' + esc(r.older) + '">' + Hx('SayEarlier', "Earlier") + '</a></p>' : '') + (before ? '<p class="chatolder"><a class="btn line small" href="' + esc(chatHref(key)) + '">' + Hx('SayTheLatest', "The latest") + '</a></p>' : '');
  /* One a connection brought in, read: what was said in it, how it can be answered, and the words of it in the language it is shown in. A thread of texts, calls or chat messages is answered from here, through the number it
     runs through; a conversation a PMS brought in is answered too, sent through that PMS the way the guest last wrote, or another way chosen here. Both are asked for side by side, but where its row in the list says that it
     is of a kind nobody answers from here. (`how`: get, or ask where it is read ahead) */
  async function inThreadRead(tag, before, only, how) {
    const answers = kind => ['PMSTexts', 'PMSWhatsApp', 'Conversations', 'PMSEmails'].includes(kind), way = '/api/msg/thread?thread=' + encodeURIComponent(tag), asks = () => how(way).catch(() => null), row = msgSide.rows.get(tag), soon = !row || answers(row.kind) ? asks() : null;
    const said = '/api/messages/' + encodeURIComponent('in:' + tag) + '?' + new URLSearchParams({ ...(/^\d{1,6}$/.test(before) ? { before } : {}), ...(only ? { only } : {}) }), r = await how(said);
    if (r && r.view) return { view: r.view };      // (the hashtag of a view: that tab)
    if (!r || !r.ok) {
      const who = how === get && await get('/api/messages/' + encodeURIComponent(tag)).catch(() => null); if (who && who.ok) return ownRead(tag, before, only, how);      // (a chat, by an address from before a person stood there with their @)
      return { says: '<div class="chathead">' + backBtn() + '</div>' + empty(Tx('SayThatConversationCannotBeOpened', "That {conversation} cannot be opened"), Tx('SayItIsNotAmongTheConversationsYourConnectionsB83b1', "It is not among the {conversations} your {connections} brought in.")) };
    }
    const key = 'in:' + r.tag, [a, again] = await Promise.all([answers(r.kind) ? soon || asks() : null, inTr.key === key && inTr.to ? how('/api/inbox/translation?thread=' + encodeURIComponent(r.tag) + '&to=' + encodeURIComponent(inTr.to.handle)).catch(() => null) : null]);
    if (again && again.ok && inTr.key === key && inTr.to) inTr.map = again.messages || {};
    const lock = { who: [Tx('SayWhoeverMade2r0l', "whoever made {}", (r.readers || [])[0] || r.source.name)], in: (r.readers || []).slice(1) };      // who can read it, said at each of its lines
    return { key, r: { ...r, a, lock, items: r.items.map(x => (x.type === 'act' ? { ...x, lock } : x)) }, before, only, html: inThreadHtml, from: [said, ...(a ? [way] : [])] };
  }
  function inThreadHtml(r, { key, before }) {
    const a = r.a, can = (a && a.ok && a.can) || {}, ways = (a && a.ways) || [], wayNow = ways.some(w => w.key === inWay.way) ? inWay.way : ways.length ? ways[0].key : '';
    const tr = inTr.key === key && inTr.to ? inTr.map : {}, lock = r.lock;
    // (a message here is not reported as seen, as one of a chat is: whoever opened the conversation read it, and that is what its eye says)
    const msg = m => '<li class="msg' + (m.way === 'out' ? ' own' : m.way === 'note' ? ' note' : '') + '" data-inmid="' + esc(m.tag) + '"><div class="bubble"><b class="msgby">' + (m.by ? '<a href="/@' + esc(m.by.handle) + '" data-glance="@' + esc(m.by.handle) + '">' + esc(m.by.name || m.who) + '</a>' : esc((m.way === 'in' && r.called) || m.who || r.source.name)) + '</b>'
      + (m.text ? '<p class="intext">' + (m.way === 'note' && m.by ? tmoText(m) : esc(m.text)) + '</p>' : '') + mediaOf({ files: (m.files || []).map(({ handle, ...f }) => f) }) + (tr[m.tag] && tr[m.tag] !== m.text ? '<p class="intrans" lang="' + esc(inTr.to.code || '') + '">' + icon('comment') + '<span>' + esc(tr[m.tag]) + '</span></p>' : '') + itemEnd({ ...m, lock }, m.time, m.soon ? '' : '/' + m.tag, m.via ? m.via + ' · ' : '') + '</div>' + (m.soon ? '' : '<span class="msgacts">' + workBtn(m, r.tag) + mkBtn(m, r.tag) + (m.way === 'in' && r.kind === 'Conversations' && !m.became ? fixBtn(m, r.tag) : '') + skillBtn(m.tag, m.skill, r.tag) + '</span>') + '</li>';
    const stay = staySays(r.stay);
    return '<div class="chathead inhead">' + backBtn() + '<a class="chatav insign" href="/@' + esc(r.source.handle) + '" data-glance="@' + esc(r.source.handle) + '">' + srcFace(r, r.source, 'comment') + '</a><div><b>' + esc(r.called || r.title) + '</b><small class="dim">' + [stay, srcSays(r, r.source)].filter(Boolean).map(esc).join(' · ') + '</small></div>'
      + inMenu(r) + '</div>' + inAside(r)
      + (r.about.length || (a && (a.member || a.known)) ? '<p class="inabout">' + r.about.map(a => '<a class="pmschip" href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + coverIcon(a.cover, 'cube') + esc(a.name) + '</a>').join('')
        // whoever wrote in from a number a member of Mench signs in with: said here, looked up now and kept nowhere
 + inKnown(a && a.known)
        + (a && a.member ? '<a class="pmschip" href="/@' + esc(a.member.handle) + '" data-glance="@' + esc(a.member.handle) + '">' + coverIcon(a.member.cover, 'user') + Hx('SayOnMench55dy', "On {Mench}: {}", '<b>' + esc(a.member.name) + '</b>') + '</a>' : '') + '</p>' : '')
      + older(r, key, before)
      + (r.items.length ? '<ol class="msgs">' + itemsHtml(r.items, msg, r.fresh, inTr.key === key && inTr.to ? inTr.to.handle + Object.keys(tr).length : '') + '</ol>' : '<p class="dim chatfirst">' + Hx('SayNothingHasBeenSaidInItYet59wn', "Nothing has been said in it yet.") + '</p>')
      + inTurn(r.tag, a && a.assistant)
      + (can.text ? inWriting(r) + '<form class="insend" data-insend="' + esc(r.tag) + '"' + (tmo.open.has(r.tag) ? ' hidden' : '') + '><textarea class="field" name="text" rows="2" data-own maxlength="' + esc(a.most || 1600) + '" placeholder="' + (r.kind === 'PMSWhatsApp' ? Hx('SayWriteAWhatsAppMessage2249', "Write {a WhatsApp} {message}") : r.kind === 'Conversations' || r.kind === 'PMSEmails' ? Hx('SayWriteAnAnswer', "Write an answer") : Hx('SayWriteAText', "Write a text")) + '" aria-label="' + Hx('SayYourAnswer', "Your answer") + '" required>' + esc(chatDraft.get(key) || '') + '</textarea>'
          + '<div class="insendrow"><span class="dim">' + icon('lock') + ' ' + Hx('SaySentThroughAndWrittenHereAsYourIntentReadOnl1gch', "Sent through {} and written here as your {intent}, read only by the {members} of this {connection}.", '<b>' + esc(a.through || r.source.name) + '</b>') + '</span>'
          + (ways.length > 1 ? '<label class="insway"><span class="dim">' + Hx('SaySendBy', "Send by") + '</span><select name="way" class="field" aria-label="' + Hx('SaySendBy', "Send by") + '">' + ways.map(w => '<option value="' + esc(w.key) + '"' + (w.key === wayNow ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('') + '</select></label>' : '')
          + tmoBtn(r) + svrBtn(r, chatDraft.get(key) || '')
          + (can.call ? '<button type="button" class="btn small line" data-incall="' + esc(r.tag) + '" data-with="' + esc(a.with || '') + '">' + pic('PMSCall', 'microphone') + '<span>' + esc(W('PMSCall')) + '</span></button>' : '')
          + '<button type="submit" class="btn small">' + pic('PMSSendMessage', 'arrow-right') + '<span>' + esc(W('PMSSendMessage')) + '</span></button></div></form>'
        : '<div class="inreply" data-inreply="' + esc(r.tag) + '"' + (tmo.open.has(r.tag) ? ' hidden' : '') + '><p class="dim">' + icon('lock') + ' ' + (a ? Hx('SayPrivateReadByWhoeverMadeThisConnectionAndThe6a7l', "Private: read by whoever made this {connection} and the {members} of its {space}.") + (a.why ? ' ' + esc(a.why) + '.' : '') : Hx('SayPrivateReadByWhoeverMadeThisConnectionAndThe0z8k', "Private: read by whoever made this {connection} and the {members} of its {space}. It is answered where it came from for now: answering from here is not built yet.")) + '</p>' + tmoBtn(r) + inDoneBtn(r.tag, r.done && !r.snoozed) + '</div>')
      + tmoForm(r);      // (what is for teammates alone stands in the place of either: apps/3541686.page.teamonly.js)
  }
  // who wrote or called, as far as the bookings of the space say: their name, and each home with its days. How sure that is, is said by it
  const inKnown = k => !k ? '' : k.several.length ? '<span class="pmschip">' + icon('user') + Hx('SayThisNumberIsOnReservationsOf9lpk', "This number is on {reservations} of {}", '<b>' + esc(k.several.join(', ')) + '</b>') + '</span>' : k.other ? '<span class="pmschip">' + icon('user') + Hx('SayCallsThemselvesAndTheNumberIsOnAnotherNamesR2l36', "Calls themselves {}, and the number is on another name's {reservation}", '<b>' + esc(k.other) + '</b>') + '</span>'
    : '<span class="pmschip" title="' + esc(k.step === 'proved' ? Tx('SayTheyGaveTheCodeOfTheirReservation', "They gave the code of their {reservation}") : Tx('SayByTheirNumberAlone', "By their number alone")) + '">' + icon(k.step === 'proved' ? 'circle-check' : 'user') + '<b>' + esc(k.name) + '</b></span>'
      + k.stays.map(s => '<a class="pmschip" href="/@' + esc(s.h) + '" data-glance="@' + esc(s.h) + '">' + icon('calendar') + esc(s.homeName) + ' · ' + esc(stayDay(s.in + 'T12:00:00')) + ' – ' + esc(stayDay(s.out + 'T12:00:00')) + '</a>').join('');
  // whose turn it is where an assistant answers the number: it, or one of the team, with the button that hands the conversation over
  function inTurn(tag, x) {
    if (!x) return '';
    const who = '<b>' + esc(x.name) + '</b>', btn = (what, says) => '<button type="button" class="btn small line" data-inact="' + what + '" data-tag="' + esc(tag) + '">' + says + '</button>';
    if (x.answers) return '<p class="inturn">' + icon('robot') + '<span>' + (x.texts ? Hx('SayAnswersHereByItselfUntilOneOfYouDoes59ht', "{} answers here by itself, until one of you does.", who) : Hx('SayTakesCallsNobodyPicksUpTextsAreYoursToAnswer7yie', "{} takes calls nobody picks up. Texts are yours to answer.", who)) + '</span>' + (x.texts ? btn('mine', Hx('SayIAnswerThis', "I answer this")) : '') + '</p>';
    return '<p class="inturn you">' + icon('user') + '<span>' + (x.why === 'handed' ? Hx('SayPassedThisOnToYou6knm', "{} passed this on to you.", who) : x.why === 'taken' && x.who ? Hx('SayAnswersThisIsSilentHere3f53', "{} answers this. {} is silent here.", '<b>' + esc(x.who) + '</b>', who) : x.who ? Hx('SayWroteHereSoIsSilent3nmd', "{} wrote here, so {} is silent.", '<b>' + esc(x.who) + '</b>', who) : Hx('SayOneOfYouAnsweredSoIsSilentHere1v6u', "One of you answered, so {} is silent here.", who)) + '</span>' + btn('back', Hx('SayGiveItBack', "Give it back")) + '</p>';
  }
  // by which way the answer to a thread goes, as it was chosen, kept while that conversation is open. (What is written in it: 3541686.page.begun.js)
  const inWay = { key: '', way: '' };
  document.addEventListener('input', e => { const box = e.target; if (box && box.matches && box.matches('form[data-insend] textarea')) begunSay('in:' + box.form.dataset.insend, box.value); });
  document.addEventListener('change', e => { const box = e.target; if (box && box.matches && box.matches('form[data-insend] select[name=way]')) inWay.way = box.value; });
  document.addEventListener('keydown', e => { const box = e.target; if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && box && box.matches && box.matches('form[data-insend] textarea')) { e.preventDefault(); box.form.requestSubmit(); } });
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches) return;
    if (f.matches('form[data-insend]')) {                    // an answer: it stands there at once, and is sent through the thread's own number behind that
      e.preventDefault(); const text = f.text.value.trim(); if (text) answerTo(f.dataset.insend, text, f.way ? f.way.value : undefined, svrTake(f.dataset.insend)); return;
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
      $('dlg').close(); toast(Tx('SayYourPhoneRingsFirstAnswerItAndTheCallGoesOnT8tvc', "Your phone rings first. Answer it, and the call goes on to them"));
    }
  });
  // The window that calls somebody. The phone that rings first is the one the member called with last, else the one in their profile (apps/5736774.keeps.js)
  const callRead = async (chat, whom) => {
    const mine = ((await get('/api/msg/phone').catch(() => null)) || {}).phone || '';
    return dialog(W('PMSCall') + (whom ? ' ' + whom : ''), pic('PMSCall', 'microphone'), '<p class="hint">' + esc(ofItself('PMSCall')) + '</p>'
      + fl('incallmy', Tx('SayYourOwnPhoneNumber', "Your own phone number"), '<input class="field" id="incallmy" name="my" type="tel" inputmode="tel" autocomplete="tel" placeholder="+1 604 555 0123" value="' + esc(mine) + '" required>', Hx('SayWithItsCountryCodeItIsKeptForYourNextCallAnd7f49', "With its country code. It is kept for your next call, and never shown to them."))
      + dlgEnd(W('PMSCall')), { incallform: chat });
  };
  try { localStorage.removeItem('menchMyPhone'); } catch (e) { /* a browser that keeps nothing */ }      // (it was once kept in the browser alone: nothing of it stays there)
  const callAsk = (chat, whom) => windowOnce(callRead)(chat, whom);      // (read before its window opens: page/onewindow.js, which is joined after this part)
  document.addEventListener('click', async e => {
    const ring = e.target.closest('[data-incall]'), fresh = e.target.closest('[data-innewtext]');
    if (ring) return callAsk(ring.dataset.incall, ring.dataset.with);
    if (fresh) {
      if (fresh.disabled) return; fresh.disabled = true;
      const r = await get('/api/msg/froms').catch(() => null), srcs = (r && r.sources) || [];
      fresh.disabled = false;
      if (!srcs.length) return toast(Tx('SayNoneOfYourPhoneConnectionsMaySendATextYetInC8oxb', "None of your phone {connections} may send a text yet. In {Connectors}, give one {Read and write} for {}", W('PMSTexts')));
      return dialog(W('PMSNewThread'), pic('PMSNewThread', 'comment'), '<p class="hint">' + esc(ofItself('PMSNewThread')) + '</p>'
        + fl('intfrom', Tx('SayFrom', "From"), '<select class="field" id="intfrom" name="from">' + srcs.map(x => x.numbers.map(nu => '<option value="' + esc(x.connection + ' ' + nu.number) + '">' + esc(nu.number + (nu.name && nu.name !== nu.number ? ' · ' + nu.name : '') + ' · ' + x.name) + '</option>').join('')).join('') + '</select>')
        + fl('intto', Tx('SayTo', "To"), '<input class="field" id="intto" name="to" type="tel" inputmode="tel" autocomplete="off" placeholder="+1 604 555 0123" required>', Hx('SayAPhoneNumberWithItsCountryCode0bey', "A phone number, with its country code."))
        + fl('inttext', Tx('SayText', "Text"), '<textarea class="field" id="inttext" name="text" rows="4" maxlength="1600" required></textarea>')
        + dlgEnd(W('PMSSendMessage')), { innew: '1' });
    }
  });
  // The list read again in place after a choice above it: only the list and its counts, never the conversation beside it. Another list than the one that stood there is there at once where it was read on this page before
  async function msgRedraw() {
    const mine = msgSide.turn = (msgSide.turn || 0) + 1, fresh = msgSide.sig !== inSig(), asked = Date.now(), had = fresh && listKept();
    const side = document.querySelector('#main .mside'), into = side && side.querySelector('.inlist');
    if (side && had) { side.scrollTop = 0; sideDraw(true, true); } else if (into && fresh) into.classList.add('reading');
    const box = await ask(inboxUrl());
    if (mine !== msgSide.turn) return;
    if (into) into.classList.remove('reading');
    if (!box || !box.threads) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    sideTake(box, asked); menuPaint();
    if (fresh && side && !had) side.scrollTop = 0;
    sideDraw(true, !had);
  }
  // what somebody looks for: found a moment after they stop typing, or as they press Enter
  let findSoon = 0; const findNow = () => { clearTimeout(findSoon); if (msgSide.sig !== inSig()) msgRedraw(); };
  document.addEventListener('input', e => { if (e.target.id !== 'infind') return; chatState.q = e.target.value; clearTimeout(findSoon); findSoon = setTimeout(findNow, 300); });
  document.addEventListener('keydown', e => { if (e.target.id !== 'infind' || e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); findNow(); } else if (e.key === 'Escape' && chatState.q) { e.preventDefault(); e.target.value = chatState.q = ''; findNow(); } });
  const toolsDraw = () => { const top = document.querySelector('#main .mside .intop'); if (top) toolsInto(top); };
  // a filter is chosen over the list
  document.addEventListener('change', e => {
    const t = e.target; if (!t.closest || !t.closest('#main .mside .intop')) return;
    if (t.matches('select[data-inmanysnooze]')) { if (t.value) inMany('snooze', new Date(Date.now() + Number(t.value) * 36e5).toISOString()); return; }
    const k = t.dataset.infilter; if (!k) return; chatState[k] = t.value;
    if (k === 'date' && t.value === 'between' && !chatState.from) { const d = new Date(); chatState.from = ymdOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29)); chatState.to = ymdOf(d); }
    msgRedraw();
  });
  // one mark for every conversation picked: they show it at once, and the server is told of a hundred at a time. `says`: what was done, for the foot of the page
  function inMany(what, x, says) {
    const tags = [...chatState.picked]; if (!tags.length) return; for (let i = 0; i < tags.length; i += 100) talkMark(tags.slice(i, i + 100), what, x);
    chatState.picked.clear(); chatState.pick = false; msgSoon(true); toast(says || Tx('SayConversationsMarked1vkb', "{} {conversations} marked", n(tags.length)));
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
    if (r.cut) toast(Tx('SayTheFirstAreSelectedSelectTheRestOnceTheseAre29k8', "The first {} are selected: select the rest once these are done", n(r.tags.length)));
    sideDraw(true, true);
  }
  document.addEventListener('click', async e => {
    const t = e.target; if (!t.closest || !t.closest('#main .mside')) return;
    const done = t.closest('[data-indone]'), more = t.closest('[data-inmore]'), box = t.closest('[data-inpick]'), gbox = t.closest('[data-ingpick]'), off = t.closest('[data-inoff]');
    if (t.closest('[data-inpanel]')) { chatState.panel = !chatState.panel; return toolsDraw(); }
    if (off) { const plain = { ...plainList(), q: '' }, k = off.dataset.inoff; for (const x of k === 'date' ? [k, 'from', 'to'] : [k]) chatState[x] = plain[x]; return msgRedraw(); }
    if (t.closest('[data-inclear]')) { Object.assign(chatState, plainList(), { q: '' }); return msgRedraw(); }
    const row = t.closest('li.inrow > a'), hit = row && msgSide.rows.get(row.parentElement.dataset.intag); if (hit) chatState.found = hit.hit ? hit.hit.tag : '';      // (the conversation opens on what was found in it)
    const many = t.closest('[data-inmany]'); if (many) return inMany(many.dataset.inmany);
    if (t.closest('[data-inpickmode]')) { chatState.pick = !chatState.pick; if (!chatState.pick) chatState.picked.clear(); return sideDraw(true, true); }
    if (t.closest('[data-inunpick]')) { chatState.picked.clear(); return sideDraw(true, true); }
    if (box) { e.stopPropagation(); return pickRow(box.dataset.inpick, box.checked, e.shiftKey); }
    if (gbox) { const g = gbox.dataset.ingpick, by = groupNow(), [from, to] = by === 'date' ? groupDays(g) : inRange();
      return pickMany({ from, to, ...(by === 'listing' ? { listing: g } : by === 'source' ? { source: g } : by === 'kind' ? { kind: g } : by === 'state' ? { state: g } : {}) }, gbox.checked, null); }
    const all = t.closest('[data-inpickall]'); if (all) return pickMany({}, true, all);
    const mark = t.closest('[data-inmark]');
    if (mark) {
      const on = mark.dataset.inmark === '1', many = chatState.picked.size;
      if (!many) return;
      // many at once is said again before it is done: a second press does it
      if (many > longest('ConversationsMarkedAtOnePress') && !mark.dataset.armed) { mark.dataset.armed = '1'; mark.querySelector('span').textContent = on ? Tx('SayPressAgainToMarkAsDone6w6g', "Press again to mark {} as done", n(many)) : Tx('SayPressAgainToMarkAsPending9xbo', "Press again to mark {} as pending", n(many)); return; }
      return inMany(on ? 'done' : 'pending', undefined, on ? Tx('SayMarkedAsDone1yrz', "{} marked as done", n(many)) : Tx('SayMarkedAsPending4vrr', "{} marked as pending", n(many)));
    }
    if (done) {
      e.preventDefault(); const on = done.dataset.on === '1'; talkMark([done.dataset.indone], on ? 'done' : 'pending'); return toast(on ? Tx('SayMarkedAsDone', "Marked as done") : Tx('SayPendingAgain', "Pending again"));
    }
    if (more) return sideMore(more);
  });
  // Done, said over a conversation: the next one that waits opens in its place, and on a phone the list. The word can be taken back for as long as it stands at the foot of the page
  document.addEventListener('click', e => {
    const over = e.target.closest && e.target.closest('#main .mmain .indoneb[data-indone]'); if (!over) return; e.preventDefault();
    const on = over.dataset.on === '1', tag = over.dataset.indone, order = [...msgSide.rows.keys()], at = order.indexOf(tag), next = on && chatState.state === 'pending' && at >= 0 ? order[at + 1] || order[at - 1] || '' : null;
    talkMark([tag], on ? 'done' : 'pending'); if (!on) return toast(Tx('SayPendingAgain', "Pending again"));
    const side = document.querySelector('#main .mside'), beside = side && getComputedStyle(side).display !== 'none', here = location.pathname;
    toast(Tx('SayMarkedAsDone', "Marked as done"), () => { talkMark([tag], 'pending'); toast(Tx('SayPendingAgain', "Pending again")); if (decodeURIComponent(location.pathname) !== decodeURIComponent(here)) go(here); }, Tx('SayUndo', "Undo"));
    if (!beside) return go(listUrl());
    if (next !== null) go(next ? tagHref(next) : listUrl());
  });
  // what an AI model's answer says of itself (what it took, how it was answered), folded under its words; without the counts a member chose not to be shown (AI Settings)
  const howSays = how => { const hides = new Set(ME.hides || []), list = (how || []).filter(([h]) => !hides.has(h.toLowerCase())); return !list.length ? '' : '<details class="mhow"><summary>' + Hx('SayHowItWasAnswered', "How it was answered") + '</summary><p>' + list.map(([, name, says]) => '<span>' + esc(name) + ' <b>' + esc(says) + '</b></span>').join('') + '</p></details>'; };
  // What the address brought to be asked ("You could ask", on the page of an agent), and the address without it: once it was sent, the box is empty, and the page draws what is answered
  const chatBrought = () => { const at = new URLSearchParams(location.search), say = at.get('say') || ''; if (say) { at.delete('say'); history.replaceState(history.state, '', location.pathname + ([...at].length ? '?' + at : '')); } return say; };
  // one press makes a task of a message (apps/3897375.said.js), and opens it where it became one already
  const workBtn = (m, of = '') => { const say = m.became ? Tx('SayOpenItsTask', "Open its {task}") : Tx('SayMakeATaskOfIt', "Make {a task} of it"); return '<button type="button" data-tmsg="' + esc(m.tag || m.hashtag) + '" data-of="' + esc(of) + '"' + (m.became ? ' class="on"' : '') + ' aria-label="' + esc(say) + '" title="' + esc(say) + '">' + icon('list-check') + '</button>'; };
  // ...and one press a repair of what a guest writes
  const fixBtn = (m, of) => { const say = Tx('SayReportItAsSomethingToBeMended', "Report it as something to be mended"); return '<button type="button" data-tmsg="' + esc(m.tag) + '" data-of="' + esc(of) + '" data-fix="1" aria-label="' + esc(say) + '" title="' + esc(say) + '">' + icon('wrench') + '</button>'; };
  // whether an AI model or an agent is still at what was written last: one that looks things up takes a while, and says so until its answer is there
  const chatAtIt = (r, now = Date.now()) => { const last = r.items[r.items.length - 1]; return (r.asked ? !!r.asked.length : r.kind === 'ai' && !!r.connected) && !!last && !!last.mine && !last.price && !last.runs && now - Date.parse(last.time) < longest('MinutesAnAnswerMayTake') * 60000; };
  /* A conversation of the member's own, with a person, a few people, an AI model, a space or an app: what was said in bubbles, the reader's own on the right, and what was done between
     them (apps/3541686.page.actions.js). The box at its end always writes to them in private; an intent anyone can read is answered on its own page. */
  async function ownRead(who, before, only, how) {
    const said = '/api/messages/' + who.split('+').map(encodeURIComponent).join('+') + '?' + new URLSearchParams({ ...(/^\d{1,18}$/.test(before) ? { before } : {}), ...(only ? { only } : {}) }), r = await how(said);
    if (!r || !r.ok) return { says: '<div class="chathead">' + backBtn() + '</div>' + empty(Tx('SayThatConversationCannotBeOpened', "That {conversation} cannot be opened"), r && r.missing ? Tx('SayIsNotOnMench0yjo', "@{} is not on {Mench}.", (r.missing.join(', @'))) : Tx('SayTryAgainInAMoment4vj6', "Try again in a moment.")) };
    return { key: r.tag.replace(/@/g, ''), r, before, only, html: ownHtml, from: [said] };
  }
  function ownHtml(r, { key, before, only }) {
    const group = r.with.length > 1, ai = r.kind === 'ai', self = r.kind === 'self', one = r.with[0] || ME, handle = esc(one.handle), many = group || r.space, beside = r.between;      // (beside: what others wrote to each other, read by whoever runs their space)
    const msg = m => {
      const drop = m.answers ? new Set(['+#' + m.answers.hashtag.toLowerCase()]) : null;      // the line that names the message it answers is shown as the quote above it
      const body = rich((m.title && !(drop && drop.has(m.title.toLowerCase())) ? (m.head || m.title) + '\n' : '') + String(m.text || ''), m.known, m.files, ai || m.how || m.task ? 'task' : 'chat', drop);      // (with an AI model, and of a task, the lines that only wire an intent are left out: its ideas, the intent it answers. The intent itself has them all)
      const snip = [m.title || '', ...String(m.text || '').split('\n')].filter(l => !/^\s*[;+][@#]/.test(l) && !MEANT.test(l.trim())).join(' ').replace(/\s+/g, ' ').trim().slice(0, longest('CharactersOfAQuotedMessage')), named = (many || ai) && !m.mine;
      return '<li class="msg' + (m.mine ? ' own' : '') + '" data-mid="' + esc(m.hashtag) + '" data-mby="' + esc(m.by.name || m.by.handle) + '" data-msnip="' + esc(snip || Tx('SayAPhotoOrAVideo', "A photo or a video")) + '">' + (named ? '<a class="msgav" href="/@' + esc(m.by.handle) + '" data-glance="@' + esc(m.by.handle) + '">' + avatar(m.by) + '</a>' : '')
        + '<div class="bubble">' + (named ? '<b class="msgby">' + esc(m.by.name || m.by.handle) + '</b>' : '')
        + (m.answers && !m.answers.near ? '<button type="button" class="msgq" data-mgo="' + esc(m.answers.hashtag) + '"><b>' + esc(m.answers.name) + '</b><span>' + esc(m.answers.text) + '</span></button>' : '')
        + (m.closed ? '<p class="dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</p>' : (m.task ? '<a class="msgtask" href="' + esc(appOn('tasks', m.hashtag)) + '">' + pic('tasks', 'list-check') + esc(W('todo')) + '</a>' : '') + (ai || m.how ? '<div class="mlong">' : '') + body.html + mediaOf({ files: body.media }, body.media) + (ai || m.how ? '</div><button type="button" class="linkbtn mall" data-mall hidden>' + Hx('SayShowAllOfIt', "Show all of it") + '</button>' + howSays(m.how) : ''))
        + (m.runs ? '<p class="mruns">' + pic('Loops', 'arrows-rotate') + '<span>' + esc(loopOften(m.runs)) + '</span></p>' : '')      // (a loop says when it runs in words, as its own page does)
        + (m.asked && m.asked.length ? askedOf({ id: m.id, asked: m.asked }) : '') + waitsOf(m.waits, m.hashtag) + foundOf(m) + (m.half ? '<p class="mword">' + Hx('SayItBrokeOffBeforeItsEndOnlyYouReadWhatCameOfI3gk4', "It broke off before its end. Only you read what came of it.") + '</p><p class="mwordb">' + halfBtns(m.hashtag) + '</p>' : '') + (m.price ? '<p class="mword">' + aiMany(m.price.models, m.price.cost) + '</p><p class="mwordb">' + sureBtns(m.hashtag) + '</p>' : '')
        + itemEnd(m, m.time, m.soon ? '' : '/' + m.hashtag) + reactsOf(m.reactions) + '</div>'
        // (to an AI model or an agent an answer to one message goes on from there, of whichever talk it is)
        + (m.closed || beside || m.soon ? '' : '<span class="msgacts">' + (ai ? (r.connected && !m.runs ? mkBtn(m) + '<button type="button" data-mreply aria-label="' + Hx('SayGoOnFromHere', "Go on from here") + '" title="' + Hx('SayGoOnFromHere', "Go on from here") + '">' + icon('comment') + '</button>' : '') : (m.task ? '' : workBtn(m)) + mkBtn(m) + '<button type="button" data-mreply aria-label="' + Hx('SayAnswerThisMessage', "Answer this {message}") + '" title="' + Hx('SayAnswerThisMessage', "Answer this {message}") + '">' + icon('comment') + '</button><button type="button" data-mreact aria-haspopup="menu" aria-label="' + Hx('SayReactWithAnEmoji', "React with an emoji") + '" title="' + Hx('SayReactWithAnEmoji', "React with an emoji") + '">' + icon('face-smile') + '</button>') + dd('message', { intent: m.hashtag }) + '</span>')
        + '</li>';
    };
    // a request: said above the chat, with the two answers to it
    const asking = !r.request ? '' : '<div class="chatask" role="status">' + pic('MessageRequests', 'comment') + '<span><b>@' + esc(r.request.from) + '</b> ' + Hx('SayIsNotSomeoneYouFollowAcceptToKeepThisConvers6eiy', "is not someone you follow. Accept to keep this {conversation} with your {messages}. Answering accepts it too.") + '</span>'
      + '<span class="row"><button type="button" class="btn small" data-maccept="' + esc(r.request.from) + '">' + Hx('SayAccept', "Accept") + '</button><button type="button" class="btn line small" data-mblock="' + esc(r.request.from) + '">' + Hx('SayBlock', "Block") + '</button></span></div>';
    const says = self ? Hx('SayWhatOnlyYouAndAdministratorsCanRead', "What only you and {administrators} can read") : beside ? Hx('SayYouReadThisBecauseYouRunTheySeeThatYouLooked5iz5', "You read this because you run {}. They see that you looked at it", esc(beside.name)) : group ? Hx('SayOnlyYouThesePeopleAndAdministratorsCanReadWh4ayd', "Only you, these {} people and {administrators} can read what is written here", r.with.length) : r.app ? Hx('SayWhatItDidForYouByItself', "What it did for you by itself") : ai ? Hx('SayWhatYouAskedWhatItAnsweredAndWhatItDid3yad', "What you asked @{}, what it answered, and what it did", handle) : r.space ? (r.space.reads === 1 ? Hx('SayOnlyYouAreInThisSpaceSoFar', "Only you are in this {space} so far") : Hx('SayReadByThePeopleInThisSpaceAndInThoseUnderIt5n2m', "Read by the {} people in this {space} and in those under it", n(r.space.reads))) : '@' + handle;
    const faces = (self ? [ME] : r.with).slice(0, faceMany()).map(u => '<a href="' + (r.agent || (r.agents || []).includes(u.handle) ? esc(appOn('apps', '@' + u.handle)) : '/@' + esc(u.handle)) + '" data-glance="@' + esc(u.handle) + '">' + avatar(u) + '</a>').join('');      // (the page of an agent in Marketplace says what it is linked to)
    // who is in the space, one press away from each: shown under the head at a press
    const crew = r.space && r.space.people && r.space.people.length ? '<button type="button" class="btn small line ncrewb" data-ncrew aria-expanded="' + !!chatState.crew + '">' + icon('user') + '<span>' + n(r.space.people.length) + '</span></button>' : '';
    const box = beside ? '<p class="dim chatfirst">' + r.with.map(u => '<a class="btn small line" href="' + esc(chatHref(u.handle)) + '">' + avatar(u, 's') + '<span>' + Hx('SayWriteTo5yvr', "Write to {}", esc(u.name)) + '</span></a>').join(' ') + '</p>'
      : r.space && !r.space.writes ? '<p class="dim chatfirst">' + Hx('SayOnlyWhoeverIsInThisSpaceWritesHere69qa', "Only whoever is in this {space} writes here.") + '</p>'
      : r.app ? '<p class="dim chatfirst">' + Hx('SayNobodyReadsWhatWouldBeWrittenHereWorksByItse5m4u', "Nobody reads what would be written here: {} works by itself. Change what it does in {}.", esc(one.name), '<a class="at" href="/' + handle + '">' + esc(one.name) + '</a>') + '</p>'
      : r.agent && r.stops ? '<p class="note dim chatfirst">' + icon('clock') + '<span>' + esc(r.stops) + (given('MayConnectAIModels') ? ' <a class="at" href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>' : '') + '</span></p>'
      : r.agent && !r.connected ? '<p class="note dim chatfirst">' + icon('lock') + '<span>' + Hx('SayAnswersYouHereOnceThereIsAnAIModelForItOneOf48gr', "{} answers you here once there is {an AI model} for it: one of your own, connected in {}, or one that whoever runs your {space} shares with it.", esc(one.name), '<a class="at" href="' + urlOf('pms') + '#aimodels">' + esc(W(APP_VIEWS.pms)) + '</a>') + '</span>' + '</p>'
      : ai && !r.connected ? '<p class="note dim chatfirst">' + icon('lock') + ' ' + Hx('SayFollowAndConnectYourOwnKeyToAskItHere0u96', "Follow @{} and connect your own key to ask it here.", handle) + ' <a class="at" href="/@' + handle + '">@' + handle + '</a></p>'
      : '<form class="chatsend" data-chatsend="' + esc(key || ME.handle) + '"><div id="chatre" class="chatre"' + (chatState.reply ? '' : ' hidden') + '>' + chatReHtml() + '</div>' + whoReads(r, key) + rmBox(r) + goesOnHtml(r, key) + (ai ? goesBox() + askedBox() : '') + '<div class="meant chatmeant" data-meant="' + (ai ? 'asks' : '') + '" data-own hidden></div><ul class="sug chatsug" role="listbox" data-namelist data-own hidden></ul><div id="chatfiles" class="chatfiles" data-own></div><div class="chatrow"><label class="btn line small chatadd" title="' + Hx('SayAPhotoOrAVideo', "A photo or a video") + '" aria-label="' + Hx('SayAddAPhotoOrAVideo', "Add a photo or a video") + '">' + icon('image') + '<input type="file" id="chatfile" accept="image/*,video/*" multiple hidden></label>'
        + '<textarea id="chatbox" rows="1" data-own data-names placeholder="' + (ai ? Hx('SayAskPrivately2bo6', "Ask @{}, privately", handle) : r.shares || r.space ? Hx('SayWriteTo5yvr', "Write to {}", esc(r.title)) : Hx('SayWriteToPrivately1080', "Write to {}, privately", esc(self ? Tx('SayYourself60d3', "yourself") : r.title))) + '" aria-label="' + Hx('SayAMessageTo8mcq', "{A message} to {}", esc(self ? Tx('SayYourself60d3', "yourself") : r.title)) + '"></textarea>' + (ai ? voiceBtn() : '') + '<button class="btn small">' + Hx('SaySend', "Send") + '</button></div>' + (r.lent ? '<p class="chatwho">' + icon('lock') + '<span>' + Hx('SayAnsweredWithWhichPaysForWhoeverPaysCanReadIt14dh', "Answered with {}, which {} pays for. Whoever pays can read it too.", esc(r.lent.name), '<b>' + esc(r.lent.by) + '</b>') + '</span></p>' : '') + '<p class="dim" data-msg data-own aria-live="polite"></p></form>';
    // what somebody could begin with, one press each, until they have written something here
    const begin = r.agent && r.agent.asks.length && r.connected && !only && !before && !r.items.some(x => x.mine) ? Hx('SayYouCouldAsk0ahd', "You could ask:") + '<span class="chatbegin">' + r.agent.asks.map(t => '<button type="button" class="btn small line" data-chatsay="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</span>' : '';
    return '<div class="chathead inhead">' + backBtn() + faces + '<div><b>' + (self ? Hx('SayIntentsToYourself', "{Intents} to yourself") : esc(r.title)) + (r.agent ? ' <i class="aitag">' + Hx('SayAgent', "{Agent}") + '</i>' : ai ? ' <i class="aitag">' + Hx('SayAI7ibg', "AI") + '</i>' : '') + '</b><small class="dim">' + (r.agent && r.agent.about ? esc(r.agent.about) : says) + '</small></div>' + crew + (self || beside ? '' : inMenu(r)) + '</div>' + (crew ? '<ul class="nlist ncrew"' + (chatState.crew ? '' : ' hidden') + '>' + r.space.people.map(u => nearRow(u, [u.in, u.runs ? Tx('SayRunsIt8f7a', "runs it") : ''].filter(Boolean).join(' · '))).join('') + '</ul>' : '') + (self || beside ? '' : inAside(r)) + asking + older(r, key, before)
      + (r.items.length ? '<ol class="msgs">' + itemsHtml(r.items, msg, r.fresh) + '</ol>' + (r.asked && chatAtIt(r) ? '<p class="dim chatfirst" role="status">' + r.asked.map(a => Hx('SayIsAnswering5qcj', "{} is answering…", esc(a.name))).join(' ') + '</p>' : chatAtIt(r) ? '<p class="dim chatfirst" role="status">' + Hx('SayIsAnswering5qcj', "{} is answering…", esc(one.name)) + '</p>' : begin ? '<p class="dim chatfirst">' + begin + '</p>' : '') : '<p class="dim chatfirst">' + (only ? Hx('SayNothingOfThatKindBetweenYouYet3aes', "Nothing of that kind between you yet.") : begin ? begin : ai ? Hx('SayNothingYetAskSomething398w', "Nothing yet. Ask @{} something.", handle) : Hx('SayNothingHereYetWriteTheFirstMessage54s0', "Nothing here yet. Write the first {message}.")) + '</p>')
      + box;
  }
  /* Who reads what is written to one person, said over the box before it is sent. Two people who have a space in common write there: whoever runs it reads it too. Where they have several, one
     is chosen, and stays chosen for that conversation while the page is open */
  /* What a message to an AI model or an agent goes on from, over the box: the talk of the last hours, with a press that begins another. Of each talk before it that one is told a line, and opens what it needs (3541686.chats.js).
     One message may be answered instead, of whichever talk: that goes on from there, and is said in its place */
  function goesOnHtml(r, key) {
    const g = r.goes && (goesAlone(key) ? { ...r.goes, earlier: 0 } : r.goes), anew = !!g && (!g.from || chatState.anew === key); if (!g || (anew && !g.from && !g.earlier)) return '';
    return '<p class="chatwho chatfrom" id="chatfrom">' + icon('clock-rotate-left') + '<span>' + (anew ? (!g.earlier ? Hx('SayANewTalk0avt', "A new talk.") : g.earlier === 1 ? Hx('SayANewTalkItIsToldALineOfTheOneBeforeAndOpensI58rz', "A new talk. It is told a line of the one before, and opens it where it needs to.") : Hx('SayANewTalkItIsToldALineOfEachOfTheBeforeAndOpe8uzi', "A new talk. It is told a line of each of the {} before, and opens what it needs.", g.earlier)) : Hx('SayGoesOnFrom646c', "Goes on from: {}", '<b>' + esc(g.from) + '</b>'))
      + (g.from ? ' <button type="button" class="linkish" data-chatanew="' + (anew ? '' : esc(key)) + '">' + (anew ? Hx('SayGoOnFromTheLastOne', "Go on from the last one") : Hx('SayBeginANewTalk', "Begin a new talk")) + '</button>' : '') + '</span></p>';
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-chatanew]'); if (!b) return; chatState.anew = b.dataset.chatanew; goesAfresh(chatState.key, !!chatState.anew); talkDraw(); const box = $('chatbox'); if (box) box.focus(); });
  const chatWhere = new Map(), whereOf = (r, key) => (r.shares || []).find(t => t.handle === chatWhere.get(key)) || (r.shares || []).find(t => t.handle === chatState.space) || (r.shares || [])[0];
  function whoReads(r, key) {
    if (r.kind !== 'people') return ''; const at = whereOf(r, key), who = '<b>' + esc(r.title) + '</b>';
    if (!at) return '<p class="chatwho">' + icon('lock') + '<span>' + Hx('SayReadByYouAnd2gj3', "Read by you and {}", who) + '</span></p>';
    const where = r.shares.length < 2 ? '<b>' + esc(at.name) + '</b>' : '<select class="field" data-chatwhere aria-label="' + Hx('SayTheSpaceYouWriteIn', "The {space} you write in") + '">' + r.shares.map(t => '<option value="' + esc(t.handle) + '"' + (t === at ? ' selected' : '') + '>' + esc(t.name) + '</option>').join('') + '</select>';
    return '<p class="chatwho">' + icon('lock') + '<span>' + Hx('SayReadByYouAndWhoeverRuns6aw5', "Read by you, {}, and whoever runs {}", who, where) + (at.runs.length ? ': ' + esc(listed(at.runs)) : '. ' + Hx('SayTodayThatIsNobodyElse', "Today that is nobody else")) + '</span></p>';
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-chatsay]'), box = b && $('chatbox'); if (!box) return; box.value = b.dataset.chatsay; begunSay(chatState.key, box.value); chatGrow(box); box.focus(); });      // one of the questions an agent offers: put in the box, to be sent or changed
  document.addEventListener('change', e => { if (!e.target.matches || !e.target.matches('[data-chatwhere]')) return; chatWhere.set(chatState.key, e.target.value); talkDraw(); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ncrew]'); if (!b) return; const list = document.querySelector('#main .mmain .ncrew'), open = chatState.crew = list.hidden; list.hidden = !open; b.setAttribute('aria-expanded', String(open)); });
  // The reactions under a message: each emoji with how many gave it; the reader's own is marked, and a press takes it back
  const reactsOf = list => !list || !list.length ? '<span class="msgre" data-msgre hidden></span>' : '<span class="msgre" data-msgre>' + list.map(x => '<button type="button" data-mre="' + esc(x.emoji) + '" aria-pressed="' + !!x.mine + '" title="' + (x.mine ? Hx('SayTakeYourReactionBack', "Take your reaction back") : Hx('SayReactWithThisToo', "React with this too")) + '">' + esc(x.emoji) + (x.count > 1 ? '<i>' + x.count + '</i>' : '') + '</button>').join('') + '</span>';
  const chatReHtml = () => chatState.reply ? '<span>' + icon('comment') + ' ' + Hx('SayAnswering3rh9', "Answering {}: {}", '<b>' + esc(chatState.reply.by) + '</b>', esc(chatState.reply.text)) + '</span><button type="button" data-mreoff aria-label="' + Hx('SayDoNotAnswerThatMessage', "Do not answer that {message}") + '">' + icon('times') + '</button>' : '';
  let reMenu = null;
  const reClose = () => { if (reMenu) { reMenu.remove(); reMenu = null; } };
  document.addEventListener('click', async e => {
    const t = e.target;
    const asks = t.closest('[data-chatasks]'); if (asks) { chatState.source = chatState.source === '~requests' ? '' : '~requests'; return msgRedraw(); }
    const pick = t.closest('.remenu [data-e]'); if (pick && reMenu) { const tag = reMenu.tag; reClose(); return reactTo(tag, pick.dataset.e); }
    if (reMenu && !t.closest('.remenu')) reClose();
    const li = t.closest('li.msg');
    if (t.closest('[data-mre]') && li) return reactTo(li.dataset.mid, t.closest('[data-mre]').dataset.mre);
    if (t.closest('[data-mreact]') && li) {
      const b = t.closest('[data-mreact]'), menu = document.createElement('div'); menu.className = 'remenu'; menu.setAttribute('role', 'menu'); menu.tag = li.dataset.mid;
      menu.innerHTML = menuChoices('QuickReactions').map(e => esc(e.cover)).map(x => '<button type="button" role="menuitem" data-e="' + x + '">' + x + '</button>').join('');
      document.body.appendChild(menu);
      const r = b.getBoundingClientRect(), w = menu.offsetWidth; menu.style.left = Math.max(8, Math.min(r.left - w / 2, innerWidth - w - 8)) + 'px'; menu.style.top = Math.max(8, r.top - menu.offsetHeight - 6) + 'px';
      reMenu = menu; return;
    }
    if (t.closest('[data-mreply]') && li) { chatState.reply = { tag: li.dataset.mid, by: li.dataset.mby, text: li.dataset.msnip }; const at = $('chatre'); if (at) { at.innerHTML = chatReHtml(); at.hidden = false; } const box = $('chatbox'); if (box) box.focus(); return; }
    if (t.closest('[data-mreoff]')) { chatState.reply = null; const at = $('chatre'); if (at) { at.innerHTML = ''; at.hidden = true; } return; }
    const goq = t.closest('[data-mgo]'); if (goq) { const to = document.querySelector('li.msg[data-mid="' + CSS.escape(goq.dataset.mgo) + '"]'); if (to) { to.scrollIntoView({ block: 'center', behavior: 'smooth' }); to.classList.add('flash'); setTimeout(() => to.classList.remove('flash'), 1400); } else go('/' + goq.dataset.mgo); return; }
    const acc = t.closest('[data-maccept]'), blk = t.closest('[data-mblock]'), who = (acc || blk || { dataset: {} }).dataset[acc ? 'maccept' : 'mblock']; if (!who) return;
    if (blk && !(await sure(Tx('SayBlock5gbh', "Block @{}?", who), Tx('SayBlock', "Block"), Tx('SayNeitherOfYouWillSeeOrReachTheOtherYouCanUnbl42zv', "Neither of you will see or reach the other. You can unblock them from their {profile}.")))) return;
    talkAnswered(talk.t ? talk.t.r.tag : '@' + who, who, !!acc); chatState.source = ''; if (acc) toast(Tx('SayAcceptedItIsWithYourMessagesNow6tok', "Accepted: it is with your {messages} now")); msgRedraw(); if (blk) go(listUrl());
  });
  const chatGrow = box => { box.style.height = 'auto'; box.style.height = Math.min(220, box.scrollHeight + 2) + 'px'; };
  function drawChatFiles() {
    const at = $('chatfiles'), html = chatState.files.map((f, i) => '<span class="chatf">' + (f.kind === 'video' ? icon('film') : f.kind === 'audio' ? icon('microphone') : '<img src="' + esc(f.url) + '" alt="">') + (f.busy ? '<i>' + Math.round(f.busy * 100) + '%</i>' : '') + '<button type="button" data-chatunf="' + i + '" aria-label="' + Hx('SayTakeItOut', "Take it out") + '">' + icon('times') + '</button></span>').join(''); if (at && at.said !== html) at.innerHTML = at.said = html;
  }
  // whether the reader is at the end of the conversation, as its column scrolls, or on a phone the page. Whoever is there stays there as a picture comes that makes it longer
  document.addEventListener('scroll', e => { reClose(); if (route()[0] === 'messages' && e.target === (talkBox() || document)) chatState.bottom = chatAtEnd(); }, { capture: true, passive: true });
  for (const came of ['load', 'loadedmetadata']) document.addEventListener(came, e => { if (chatState.bottom && e.target.closest && e.target.closest('#main .mmain .msgs')) chatToEnd(); }, true);
  document.addEventListener('input', e => { if (e.target.id === 'chatbox') { begunSay(chatState.key, e.target.value); chatGrow(e.target); meantSoon(e.target, () => keptIn(talk.now && talk.now.r, chatState.key), () => goesAgain(e.target, 0)); } });      // (and the names in it that have no @, page/meant.js: what an AI model goes by follows them)
  document.addEventListener('keydown', e => { if (e.target.id === 'chatbox' && !namesKey(e) && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });      // (an Enter that takes a name offered while typing sends nothing)
  document.addEventListener('click', e => {
    const nw = e.target.closest('[data-chatnew]'); if (nw) { const f = document.querySelector('[data-chatto]'); if (f) { f.hidden = !f.hidden; if (!f.hidden) { $('chatto').focus(); nearRead(); } } return; }
    const un = e.target.closest('[data-chatunf]'); if (un) { chatState.files.splice(Number(un.dataset.chatunf), 1); drawChatFiles(); return; }
  });
  let chatToTimer = 0;
  document.addEventListener('input', e => {
    if (e.target.id !== 'chatto') return;
    clearTimeout(chatToTimer);
    const last = e.target.value.split(/[\s,]+/).pop().replace(/^@/, '');
    if (!last) return;
    chatToTimer = setTimeout(async () => { const got = await ask('/api/suggest?sign=@&q=' + encodeURIComponent(last)), list = $('chattolist'), before = e.target.value.replace(/[^\s,]*$/, '');
      if (got && list) list.innerHTML = got.map(x => '<option value="' + esc(before + '@' + x.name) + '">' + esc(x.title || '') + '</option>').join(''); }, 150);
  });
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches('[data-chatto]')) return;
    e.preventDefault();
    const handles = [...new Set(f.to.value.split(/[\s,+]+/).map(h => h.replace(/^@/, '').trim()).filter(h => /^[A-Za-z0-9_]{1,80}$/.test(h)))];
    if (!handles.length) { $('chattosay').textContent = Tx('SayNameOnePersonOrSeveralForAGroupHandleAnother2hw1', "Name one person, or several for a group: @{handle}, @another"); return; }
    go(chatHref(handles.sort((a, b) => a.localeCompare(b)).join('+')));
  });
  // Photos and videos go on their way as they are picked, one after another. A message may be sent before they arrived: it stands in its conversation, and waits for them (`sent`, writeTo)
  document.addEventListener('change', e => {
    if (e.target.id !== 'chatfile') return;
    const most = Number(decides('FilesInAMessage')), all = [...e.target.files], its = all.slice(0, Math.max(0, most - chatState.files.length)).map(file => ({ file, kind: /^video\//.test(file.type) ? 'video' : 'photo', url: URL.createObjectURL(file), busy: 0.01 })); e.target.value = '';
    if (all.length > its.length) toast(Tx('SayNotTakenAMessageHoldsPhotosAndVideosAtTheMos0i9l', "{} not taken: {a message} holds {} photos and videos at the most", n(all.length - its.length), n(most)));
    chatState.files.push(...its); drawChatFiles(); its.reduce((before, item) => item.sent = before.then(() => chatFile(item)), Promise.resolve());
  });
  async function chatFile(item) {
    const r = await sendFile(await smaller(item.file), part => { item.busy = Math.max(0.01, part); drawChatFiles(); }, true).catch(() => ({})), i = chatState.files.indexOf(item); item.busy = 0;
    if (r.ok) item.handle = r.handle; else { if (i >= 0) chatState.files.splice(i, 1); toast(r.error || Tx('SayThatFileCouldNotBeSent', "That file could not be sent")); } drawChatFiles();
  }
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches('[data-chatsend]')) return;
    e.preventDefault();
    const box = $('chatbox'); f.querySelector('[data-msg]').textContent = ''; if (box.value.trim() || chatState.files.length) writeTo(f.dataset.chatsend.split('+').filter(Boolean), box.value, (f.querySelector('[data-chatwhere]') || {}).value);
  });
