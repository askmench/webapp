  /* ---------- messages ---------- */
  // The list of conversations, and how it is shown: it stays where it is while a conversation opens beside it, grows as it
  // is scrolled, and can be filtered by space, status, date, whom it is with, property and kind, grouped, and picked from many at a
  // time. Arriving at Messages from anywhere else starts it afresh: pending, every conversation, newest first.
  const chatDraft = new Map(), chatState = { key: '', bottom: true, files: [], reply: null, only: '', hold: '',
    space: '', source: '', status: 'pending', date: '', from: '', to: '', kind: '', listing: '', group: '', mark: '', assignee: '', panel: false, pick: false, picked: new Set(), lastPick: '' };      // (only: messages, or actions, alone; hold: the conversation marked unread by hand while it is open, which stays so)
  const chatAfresh = () => { Object.assign(chatState, { space: new URLSearchParams(location.search).get('space') || '', source: '', status: 'pending', date: '', from: '', to: '', kind: '', listing: '', group: '', mark: '', assignee: '', panel: false, pick: false, lastPick: '' }); chatState.picked.clear(); };
  const ymdOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // the days the date filter covers, in this reader's clock: [from, to], either one '' for no end
  function inRange() {
    const d = new Date(), back = k => ymdOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - k)), c = chatState.date;
    return c === 'today' ? [back(0), back(0)] : c === 'yesterday' ? [back(1), back(1)] : /^\d+$/.test(c) ? [back(Number(c) - 1), ''] : c === 'between' ? [chatState.from, chatState.to] : ['', ''];
  }
  function inboxUrl(before, extra) {
    const [from, to] = inRange();
    return '/api/inbox?' + new URLSearchParams({ space: chatState.space, source: chatState.source, state: chatState.status, from, to, kind: chatState.kind, listing: chatState.listing, group: chatState.group, mark: chatState.mark, assignee: chatState.assignee, tz: String(new Date().getTimezoneOffset()), ...(before ? { before } : {}), ...(extra || {}) });
  }
  const inFilters = () => (chatState.date ? 1 : 0) + (chatState.kind ? 1 : 0) + (chatState.listing ? 1 : 0) + (chatState.assignee ? 1 : 0) + (chatState.mark ? 1 : 0);
  const inSig = () => JSON.stringify([chatState.space, chatState.source, chatState.status, inRange(), chatState.kind, chatState.listing, chatState.group, chatState.mark, chatState.assignee]);
  // What the list holds, kept while Messages is open so that it can grow, be read again in place, and be drawn again with
  // boxes to pick from: every conversation, page by page (`rows`, by its tag, in the order they came).
  const msgSide = { sig: '', rows: new Map(), more: '', groups: [], box: null, main: '', at: '', before: '' };
  const beforeAt = () => new URLSearchParams(location.search).get('before') || '';      // how far back the open conversation is shown from, where the address says one
  const people = list => list.map(u => esc(u.name || u.handle)).join(', ');
  // A conversation is known by a key: the people in it (Ana+Bo), be they a person, an AI model, a space or an app, or in: and the hashtag of the first intent of one a
  // connection brought in. Its address says them as every app does: /messages/@Ana+@Bo, /messages/Hashtag. (A chat with nobody else is the reader's own)
  const tagHref = tag => chatHref(tag[0] === '@' ? tag : 'in:' + tag);      // of a row of the list: "@Ana+@Bo", or a hashtag
  // the conversation that opened, under the address it has today: a link from before may have led there by another, and one with its people in another order
  const chatSaid = key => { const to = chatHref(key); if (route()[0] !== 'messages' || decodeURIComponent(location.pathname) === decodeURIComponent(to)) return; msgSide.at = to; rowMark(); history.replaceState(null, '', to + location.search); };
  // Beside the list a conversation has a column of its own, which scrolls by itself (web/styles.css): nothing that is opened or done in it moves the page or the list. On a phone, where one of
  // the two is the page, the page scrolls. `talkBox`: that column, or null on a phone
  const talkBox = () => { const box = document.querySelector('#main .mmain'); return box && getComputedStyle(box).overflowY === 'auto' ? box : null; };
  // a conversation is shown from its newest message, at its end; and whether the reader is there
  const chatToEnd = () => { const box = talkBox(); if (box) box.scrollTop = box.scrollHeight; else window.scrollTo(0, document.documentElement.scrollHeight); };
  const chatAtEnd = () => { const box = talkBox(); return box ? box.scrollTop + box.clientHeight >= box.scrollHeight - 80 : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80; };
  // the page of a conversation, as its column shows it
  const threadOf = key => /^in:/i.test(key) ? inThreadPage(key.slice(3)) : talkPage(key.replace(/^ai:/i, ''));
  // A row of the left column: whom the conversation is with, and the newest of it, a message or an action. One with a guest has the picture of the connection it came through and the
  // property it is about. The button at its end says it is done.
  const inRow = (t, src) => { const href = tagHref(t.tag), last = t.last || {}, pick = chatState.pick, on = chatState.picked.has(t.tag), who = t.with || [];
    // what it is marked with: unread in bold with a dot, a flag for a priority, a star, when a snooze ends, who it is assigned to
    const marks = (t.priority ? '<i class="inm pri" title="' + esc(W('MessagesPriority')) + '">' + icon('flag') + '</i>' : '') + (t.starred ? '<i class="inm star" title="' + esc(W('MessagesStar')) + '">' + icon('star') + '</i>' : '')
      + (t.gone ? '<i class="inm" title="' + Hx('SayDeletedInItsApp', "Deleted in its {app}") + '">' + icon('trash') + '</i>' : '') + (t.snoozed ? '<i class="inm" title="' + esc(Tx('SaySnoozedUntil3mhs', "Snoozed until {}", whenSaid(t.snoozed))) + '">' + icon('clock') + '<small>' + esc(whenSaid(t.snoozed)) + '</small></i>' : '')
      + (t.assigned && t.assigned.name ? '<i class="inm who" title="' + esc(Tx('SayAssignedTo0ikz', "Assigned to {}", t.assigned.name)) + '">' + icon('user') + '<small>' + esc(t.assigned.name.split(' ')[0]) + '</small></i>' : '');
    const face = t.own ? '<span class="chatav' + (who.length > 1 ? ' many' : '') + '">' + who.slice(0, 2).map(u => avatar(u)).join('') + '</span>' : '<span class="chatav insrc" title="' + esc(src ? src.name : '') + '">' + coverIcon(src ? src.cover : '', t.kind === 'GuestReviews' ? 'heart' : 'comment') + '</span>';
    const newest = t.bare ? Hx('SayNothingWrittenYet', "Nothing written yet") : last.act ? actShort(last.act) : (t.own ? last.way === 'out' ? Hx('SayYou0yqt', "You:") + ' ' : last.who ? esc(last.who) + ': ' : '' : (last.way === 'out' ? icon('arrow-right') + ' ' : '') + (last.who ? esc(last.who) + ': ' : '')) + esc(last.text || (last.files ? Tx('SayAPhotoOrAVideo', "A photo or a video") : ''));
    return '<li class="inrow' + (pick ? ' picking' : '') + (on ? ' picked' : '') + (t.read === false ? ' unread' : '') + '" data-intag="' + esc(t.tag) + '">' + (pick && !t.space ? '<label class="inpick"><input type="checkbox" data-inpick="' + esc(t.tag) + '"' + (on ? ' checked' : '') + ' aria-label="' + Hx('SayPick4m0c', "Pick {}", esc(t.title)) + '"></label>' : '')
      + '<a href="' + esc(href) + '">' + face + '<span class="chatmid"><b>' + esc(t.title) + (t.kind === 'ai' ? ' <i class="aitag">' + Hx('SayAI7ibg', "AI") + '</i>' : '') + '</b><small>' + newest + '</small>'
      + (t.listing && chatState.group !== 'listing' ? '<i class="inprop">' + esc(t.listing.name) + '</i>' : '') + (t.space ? '<i class="inprop">' + icon('eye') + ' ' + esc(t.space.name) + '</i>' : '') + (marks ? '<span class="inms">' + marks + '</span>' : '') + '</span><span class="dim chatwhen">' + (t.read === false ? '<i class="indot" aria-label="' + esc(Tx('SayUnread', "Unread")) + '"></i>' : '') + (t.time ? ago(t.time) : '') + '</span></a>'
      + (pick || t.bare || t.space ? '' : t.done && !t.snoozed ? '<button type="button" class="indone on" data-indone="' + esc(t.tag) + '" data-on="0" title="' + Hx('SayMarkAsPending', "Mark as pending") + '" aria-label="' + Hx('SayMarkAsPending', "Mark as pending") + '">' + icon('clock-rotate-left') + '</button>'
        : '<button type="button" class="indone" data-indone="' + esc(t.tag) + '" data-on="1" title="' + Hx('SayMarkAsDone', "Mark as done") + '" aria-label="' + Hx('SayMarkAsDone', "Mark as done") + '">' + icon('check') + '</button>') + '</li>'; };
  // the button over a thread that says it is done, or pending again
  const inDoneBtn = (tag, isDone) => isDone ? '<button type="button" class="btn small line indoneb" data-indone="' + esc(tag) + '" data-on="0">' + icon('check') + '<span>' + Hx('SayDone', "Done") + '</span><small>' + Hx('SayMarkAsPending', "Mark as pending") + '</small></button>'
    : '<button type="button" class="btn small indoneb" data-indone="' + esc(tag) + '" data-on="1">' + icon('check') + '<span>' + Hx('SayMarkAsDone', "Mark as done") + '</span></button>';
  // what a group of the list is called
  function inGroupName(g, x) {
    if (g === 'date' && x.key === 'none') return Tx('SayNothingWrittenYet', "Nothing written yet");
    if (g === 'date') { const k = x.key, w = { today: 'MessagesToday', yesterday: 'MessagesYesterday', week: 'MessagesLast7Days', month: 'MessagesLast30Days' }[k];
      if (w) return W(w); const m = /^(\d{4})-(\d\d)$/.exec(k); return m ? new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : k; }
    if (g === 'state') return W(x.key === 'done' ? 'MessagesDone' : x.key === 'snoozed' ? 'MessagesSnoozed' : 'MessagesPending');
    if (g === 'listing' && x.key === 'none') return Tx('SayAboutNoListing', "About no {listing}");
    if (x.key[0] === '~') return menuSay('MessagesWith', x.key.slice(1));
    return x.name || x.key;
  }
  // Read what the list holds afresh from the first page (a new list), or merge that page into what it holds (the same list
  // read again: the pages below it are kept, and what the first page covers is as the first page now says)
  function sideTake(box) {
    const sig = inSig(), same = msgSide.sig === sig, page = box && box.threads ? box.threads : [];
    msgSide.box = box;
    if (!same || !box || !box.more || !msgSide.rows.size) { msgSide.rows = new Map(page.map(t => [t.tag, t])); msgSide.more = box ? box.more || '' : ''; }
    else {
      // grouped lists are paged by place, so the pages below are only kept while nothing above them moved
      const floor = page.length ? Date.parse(page[page.length - 1].time) || 0 : 0, keep = [...msgSide.rows.values()].filter(t => !chatState.group && (Date.parse(t.time) || 0) < floor && !page.some(x => x.tag === t.tag));
      if (chatState.group && [...msgSide.rows.keys()].slice(0, page.length).join() !== page.map(t => t.tag).join()) { msgSide.rows = new Map(page.map(t => [t.tag, t])); msgSide.more = box.more; }
      else if (!chatState.group) { msgSide.rows = new Map([...page, ...keep].map(t => [t.tag, t])); if (!keep.length) msgSide.more = box.more; }
    }
    msgSide.groups = box && box.groups ? box.groups : [];
    if (box && Number.isFinite(box.pending) && chatState.status === 'pending' && !chatState.space && !chatState.source && !inFilters()) partNums.talks = box.pending;
    if (box && chatState.space && !box.space) chatState.space = '';                      // (a space they are not in any more)
    if (!same) chatState.picked.clear();                                                  // what was picked was picked from another list
    msgSide.sig = sig;
  }
  // the rows of the list as it stands, in order, each group of a grouped list after its heading
  function sideRows() {
    const srcOf = new Map(((msgSide.box && msgSide.box.sources) || []).map(x => [x.handle, x])); let was = null;
    return [...msgSide.rows.values()].map(t => {
      let head = '';
      if (chatState.group && t.group !== was) { was = t.group; const g = msgSide.groups.find(y => y.key === was) || { key: was, count: 0 };
        head = '<li class="ingroup" data-ing="' + esc(was) + '">' + (chatState.pick ? '<label class="inpick"><input type="checkbox" data-ingpick="' + esc(was) + '" aria-label="' + Hx('SayPickEveryConversationIn5oht', "Pick every {conversation} in {}", esc(inGroupName(chatState.group, g))) + '"></label>' : '') + '<span>' + esc(inGroupName(chatState.group, g)) + '</span><b>' + n(g.count) + '</b></li>'; }
      return head + inRow(t, srcOf.get(t.source));
    }).join('');
  }
  // the end of the list: read on as it comes into sight, or said to be the end
  const sideEnd = () => msgSide.more ? '<p class="chatolder" data-inmore="' + esc(msgSide.more) + '"><span class="pagespin" aria-hidden="true"></span><button type="button" class="btn line small">' + Hx('SayOlderConversations', "Older {conversations}") + '</button></p>' : '';
  // the list itself: its rows and its end, or what to do when it is empty
  function sideList() {
    return msgSide.rows.size ? '<ul class="chats">' + sideRows() + '</ul>' + sideEnd()
      : chatState.space && chatState.status === 'pending' && !inFilters() && !chatState.source ? empty(Tx('SayNothingIsPendingIn8tii', "Nothing is pending in {}", ((msgSide.box || {}).space || {}).name || ''), Tx('SayItsGroupsAndItsPeopleAreAboveShowsEveryConve9fvo', "Its groups and its people are above. {} shows every {conversation} that belongs to it.", W('MessagesAll')))
      : inFilters() || chatState.source || chatState.space ? empty(Tx('SayNoConversationMatches', "No {conversation} matches"), Tx('SayChangeOrClearTheFiltersAbove0njo', "Change or clear the filters above."))
      : chatState.status === 'done' ? empty(Tx('SayNothingDoneYet', "Nothing done yet"), Tx('SayAConversationYouMarkAsDoneIsKeptHere5fzq', "{A conversation} you mark as done is kept here."))
      : chatState.status === 'snoozed' ? empty(Tx('SayNothingIsSnoozed', "Nothing is snoozed"), Tx('SayAConversationYouSnoozeWaitsHereUntilItsTimeC0ioe', "{A conversation} you snooze waits here until its time comes, or until something new happens in it."))
      : chatState.status === 'all' ? empty(Tx('SayNoMessagesYet', "No {messages} yet"), Tx('SayPressNewMessageNameOnePersonOrSeveralAndWrit374e', "Press New {message}, name one person or several, and write. Only the people you name will read it."))
      : empty(Tx('SayNothingIsPending', "Nothing is pending"), Tx('SayEveryConversationIsAnsweredOrDoneANewMessage1r8b', "Every {conversation} is answered or done. A new {message}, or an action that asks for you, brings its {conversation} back here."));
  }
  // Above the list: whom the conversations are with, which status, the filters and the grouping, and picking many at once
  function sideTools() {
    const box = msgSide.box || {}, sources = box.sources || [], src = chatState.source, asks = src === '~requests';
    const asksBar = (!box.requests || chatState.space) && !asks ? '' : '<button type="button" class="chatasks" data-chatasks aria-pressed="' + asks + '">' + pic('MessageRequests', 'comment') + '<span>' + (asks ? Hx('SayBackToYourMessages', "Back to your {messages}") : esc(W('MessageRequests'))) + '</span>' + (asks ? '' : '<b>' + box.requests + '</b>') + '</button>';
    if (asks) return asksBar;
    const opt = (v, now, label) => '<option value="' + esc(v) + '"' + (v === now ? ' selected' : '') + '>' + label + '</option>';
    const count = { pending: box.pending || 0, done: box.done || 0, all: (box.pending || 0) + (box.done || 0) + (box.bare || 0), snoozed: box.snoozed || 0 }, f = inFilters(), mk = box.marks || {};
    const status = '<span class="inst" role="group" aria-label="' + esc(W('MessagesStatus')) + '">' + menuPairs('MessagesStatus').map(([v, name]) => '<button type="button" data-instate="' + v + '" aria-pressed="' + (chatState.status === v) + '" title="' + n(count[v]) + '">' + name + (v !== 'all' && count[v] ? ' <b>' + shortNum(count[v]) + '</b>' : '') + '</button>').join('') + '</span>';
    const [from, to] = [chatState.from, chatState.to], lists = box.listings || [], kinds = box.kinds || [];
    const panel = !chatState.panel ? '' : '<div class="inpanel">'
      // only unread, priority, starred or assigned; and how the list is put in groups
      + '<label><span>' + esc(W('MessagesShow')) + '</span><select class="field" data-inshow>' + menuPairs('MessagesShow').map(([v, name]) => opt(v, chatState.mark, name + (v && mk[v] !== undefined ? ' (' + n(mk[v]) + ')' : ''))).join('') + '</select></label>'
      + '<label><span>' + esc(W('MessagesGroupBy')) + '</span><select class="field" data-ingroup>' + menuPairs('MessagesGroupBy').map(([v, name]) => opt(v, chatState.group, name)).join('') + '</select></label>'
      + '<label><span>' + esc(W('MessagesDates')) + '</span><select class="field" data-indate>' + menuPairs('MessagesDates').map(([v, name]) => opt(v, chatState.date, name)).join('') + '</select></label>'
      + (chatState.date === 'between' ? '<span class="inbetween"><input class="field" type="date" data-infrom value="' + esc(from) + '" aria-label="' + Hx('SayFrom', "From") + '"><input class="field" type="date" data-into value="' + esc(to) + '" aria-label="' + Hx('SayTo', "To") + '"></span>' : '')
      + (lists.length ? '<label><span>' + esc(W('MessagesByProperty')) + '</span><select class="field" data-inlisting>' + opt('', chatState.listing, esc(menuSay('MessagesEvery', 'listing')))
        + lists.map(l => opt(l.handle, chatState.listing, (l.handle === 'none' ? Hx('SayAboutNoListing', "About no {listing}") : esc(l.name)) + ' (' + n(l.count) + ')')).join('') + '</select></label>' : '')
      + (kinds.length ? '<label><span>' + esc(W('MessagesByKind')) + '</span><select class="field" data-inkind>' + opt('', chatState.kind, esc(menuSay('MessagesEvery', 'kind'))) + kinds.map(k => opt(k.kind, chatState.kind, esc(k.name) + ' (' + n(k.count) + ')')).join('') + '</select></label>' : '')
      + ((box.assignees || []).length ? '<label><span>' + esc(W('MessagesAssignTo')) + '</span><select class="field" data-inassignee>' + opt('', chatState.assignee, esc(menuSay('MessagesEvery', 'assignee'))) + box.assignees.map(a => opt(a.handle, chatState.assignee, esc(a.name) + ' (' + n(a.count) + ')')).join('') + '</select></label>' : '')
      + (f ? '<button type="button" class="btn line small" data-inclear>' + Hx('SayClearTheFilters', "Clear the filters") + '</button>' : '') + '</div>';
    const said = f || chatState.group ? '<p class="hint inmatch">' + (box.matching === 1 ? Hx('Say1Conversation755y', "1 {conversation}") : Hx('SayConversations5hwy', "{} {conversations}", n(box.matching || 0))) + '</p>' : '';
    const picked = chatState.picked.size, pickBar = !chatState.pick ? '' : '<div class="inpickbar" role="toolbar" aria-label="' + esc(W('MessagesPicked')) + '"><b>' + (picked === 1 ? Hx('Say1Picked4kns', "1 picked") : Hx('SayPicked1c8t', "{} picked", n(picked))) + '</b>'
      + (box.matching > picked ? '<button type="button" class="btn line small" data-inpickall>' + Hx('SayPickAll55ma', "Pick all {}", n(box.matching)) + '</button>' : '')
      + (picked ? menuChoices('MessagesPicked').filter(e => (e.key !== 'done' || chatState.status !== 'done') && (e.key !== 'pending' || chatState.status !== 'pending')).map(e => e.key === 'snooze'
          ? '<label class="inmanysnooze">' + coverIcon(e.cover, 'clock') + '<select class="field" data-inmanysnooze aria-label="' + esc(e.name) + '"><option value="">' + esc(e.name) + '</option>' + menuPairs('MessagesSnooze').filter(([hours]) => Number(hours) > 0).map(([hours, name]) => '<option value="' + hours + '">' + name + '</option>').join('') + '</select></label>'
          : '<button type="button" class="btn small' + (e.key === 'done' ? '' : ' line') + '" ' + (e.key === 'done' ? 'data-inmark="1"' : e.key === 'pending' ? 'data-inmark="0"' : 'data-inmany="' + e.key + '"') + '>' + coverIcon(e.cover, 'check') + '<span>' + esc(e.name) + '</span></button>').join('')
        + '<button type="button" class="btn line small" data-inunpick>' + Hx('SayClear', "Clear") + '</button>' : '') + '</div>';
    // whom they are with: the kinds of the member's own, then each connection, with how many there are of this status; the one chosen stays
    const many = x => chatState.status === 'done' || chatState.status === 'snoozed' ? x.done || 0 : chatState.status === 'all' ? (x.pending || 0) + (x.done || 0) + (x.bare || 0) : x.pending || 0, called = x => x.handle[0] === '~' ? menuSay('MessagesWith', x.handle.slice(1)) : x.name;
    const kin = menuChoices('MessagesWith').map(e => sources.find(x => x.handle === '~' + e.key)).filter(Boolean), from$ = [...kin, ...sources.filter(x => !x.kin)].filter(x => many(x) > 0 || x.handle === src);
    const tools = '<div class="intools"><select class="field" data-insrc aria-label="' + Hx('SayShowTheConversationsOf', "Show the {conversations} of") + '">' + opt('', src, esc(menuSay('MessagesEvery', 'source'))) + from$.map(x => opt(x.handle, src, esc(called(x)) + ' (' + n(many(x)) + ')')).join('') + '</select>'
      + '<button type="button" class="btn line small" data-inpanel aria-expanded="' + !!chatState.panel + '">' + icon('filter') + '<span>' + Hx('SayFilters', "Filters") + '</span>' + (f + (chatState.group ? 1 : 0) ? '<b class="inbadge">' + (f + (chatState.group ? 1 : 0)) + '</b>' : '') + '</button>'
      + '<button type="button" class="btn line small" data-inpickmode aria-pressed="' + !!chatState.pick + '" title="' + Hx('SaySelect', "Select") + '" aria-label="' + Hx('SaySelect', "Select") + '">' + icon('square-check') + '</button></div>';
    // the space everything under it is of: every one of theirs, each under the one it stands under, with how many conversations it would show
    const spaces = box.spaces || [], space = !spaces.length ? '' : '<label class="inspace' + (chatState.space ? ' on' : '') + '">' + pic('Workspaces', 'users-rectangle') + '<select class="field" data-inspace aria-label="' + Hx('SayShowTheConversationsOfASpace', "Show the {conversations} of {a space}") + '">' + opt('', chatState.space, esc(menuSay('MessagesEvery', 'space')))
      + spaces.map(t => opt(t.handle, chatState.space, '\u2003'.repeat(t.depth) + esc(t.name) + (t.count ? ' (' + n(t.count) + ')' : ''))).join('') + '</select></label>';
    return space + '<div class="inbar">' + status + '</div>'
      + (box.waiting ? '<p class="hint inwait">' + icon('clock-rotate-left') + ' ' + Hx('SayReadingWhichListingsGenieIsOnForTheirConvers05uu', "Reading which {listings} {Genie} is on for: their {conversations} show here once it is read.") + '</p>' : '')
      + tools + panel + said + pickBar + asksBar;
  }
  // the whole left column's content: the form to start a chat, the tools, whom to write to, and the list
  function chatList(box) {
    const start = '<form class="chatnew" data-chatto hidden><label for="chatto">' + Hx('SayTo', "To") + '</label><input id="chatto" name="to" list="chattolist" autocomplete="off" placeholder="' + Hx('SayHandleAnotherForAGroup9rpu', "@{handle}, @another for a group") + '" aria-describedby="chattosay"><datalist id="chattolist"></datalist>'
      + '<button class="btn small">' + Hx('SayOpenTheChat', "Open the chat") + '</button><p class="dim" id="chattosay" aria-live="polite"></p><ul class="nlist" id="chatnear"></ul></form>';
    if (!box || !box.threads) return start + empty(Tx('SayYourMessagesCouldNotBeRead', "Your {messages} could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    sideTake(box);
    return start + '<div class="intop">' + sideTools() + '</div><div class="indir">' + nearFolds() + '</div><div class="inlist">' + sideList() + '</div>';
  }
  /* The rows as they read now, put among the ones that stand there. A row that reads the same stays the element it is, so a list that is drawn again while a conversation is opened or answered
     beside it shows what changed and nothing else: no row flashes or moves, and no picture is loaded again. `said`: what a row was drawn from, whatever became of it on the page since (a
     picture that is gone left its letter) */
  const rowsSaid = list => { for (const li of list) li.said = li.said || li.outerHTML; return list; };
  function rowsInto(into, html) {
    const next = document.createElement('div'); next.innerHTML = html;
    const now = next.querySelector('ul.chats'), was = into.querySelector('ul.chats'), fresh = rowsSaid(now ? [...now.children] : []); if (!now || !was) { into.replaceChildren(...next.childNodes); return; }
    const keyOf = li => li.dataset.intag === undefined ? 'group ' + li.dataset.ing : li.dataset.intag, had = new Map([...was.children].map(li => [keyOf(li), li]));
    const rows = fresh.map(li => { const key = keyOf(li), old = had.get(key); if (!old || old.said !== li.said) return li; had.delete(key); return old; }), stay = new Set(rows);
    for (const li of [...was.children]) if (!stay.has(li)) li.remove();
    rows.forEach((li, i) => { if (was.children[i] !== li) was.insertBefore(li, was.children[i] || null); });
    const end = into.querySelector('[data-inmore]'), to = next.querySelector('[data-inmore]'); if (end && to && end.dataset.inmore === to.dataset.inmore) return;      // (it may be reading on already)
    if (end) end.remove(); if (to) into.append(to);
  }
  // the row of the open conversation is marked: said beside the rows and not in them, so that opening another draws neither of the two again
  const rowMark = () => { for (const a of document.querySelectorAll('#main .mside .inlist li > a[href]')) if (a.getAttribute('href') === msgSide.at) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); };
  // the tools above it, where they say something else now; the row of states stays where it was scrolled to
  function toolsInto(top) { const html = sideTools(); if (top.said === html) return; const x = (top.querySelector('.inst') || {}).scrollLeft || 0; top.innerHTML = top.said = html; const row = top.querySelector('.inst'); if (row) row.scrollLeft = x; }
  // The list drawn again where it stands, from what it holds. Scrolled down, the row at the top of the column stays there, whatever came or went above it
  function sideDraw(tools, force) {      // force: the tools too, even where a box among them is being used (a choice was just made in it)
    const side = document.querySelector('#main .mside'), into = side && side.querySelector('.inlist'); if (!into) return;
    if (tools) { const top = side.querySelector('.intop'); if (top && (force || !top.contains(document.activeElement))) toolsInto(top); }
    let key = '', at = 0; const box = side.getBoundingClientRect();
    if (side.scrollTop > 8) for (const li of into.querySelectorAll('li[data-intag]')) { const r = li.getBoundingClientRect(); if (r.bottom > box.top + 4) { key = li.dataset.intag; at = r.top; break; } }
    rowsInto(into, sideList()); rowMark();
    if (key) { const now = [...into.querySelectorAll('li[data-intag]')].find(li => li.dataset.intag === key), by = now ? now.getBoundingClientRect().top - at : 0; if (by) side.scrollTop += by; }
    sideWatch();
  }
  // the end of the list read on as it comes into sight in the column (the column scrolls by itself, beside the conversation)
  let sideEye = null;
  const sideScrolls = side => side.scrollHeight > side.clientHeight + 1;      // the column scrolls by itself (beside a conversation), or is the page (a phone)
  function sideWatch() {
    if (sideEye) { sideEye.disconnect(); sideEye = null; }
    const side = document.querySelector('#main .mside'), end = side && side.querySelector('[data-inmore]'); if (!end || !('IntersectionObserver' in window)) return;
    const narrow = !sideScrolls(side);      // on a phone the column is the page, which scrolls
    sideEye = new IntersectionObserver(seen => { if (seen.some(s => s.isIntersecting)) sideMore(end); }, { root: narrow ? null : side, rootMargin: '0px 0px 1000px 0px' });
    sideEye.observe(end);
  }
  async function sideMore(end) {
    if (!end || end.dataset.busy || !msgSide.more) return; end.dataset.busy = '1'; end.classList.add('busy');
    const sig = msgSide.sig, r = await ask(inboxUrl(msgSide.more));
    if (sig !== msgSide.sig || !end.isConnected) return;                                // the list was changed meanwhile
    if (!r || !r.ok) { delete end.dataset.busy; end.classList.remove('busy'); return; }   // left as a button to press; the next scroll does not hammer a server that is not answering
    for (const t of r.threads) msgSide.rows.set(t.tag, t);
    msgSide.more = r.more || ''; if (r.groups) msgSide.groups = r.groups;
    sideDraw(false);
  }
  // Messages: every conversation in one list, the open one beside it. /messages lists them; /messages/@Ana+@Bo is the one with @Ana and @Bo, and /messages/Hashtag one a
  // connection brought in. Its other tab is At Work (apps/3541686.page.work.js).
  views.messages = async arg => {
    document.title = W('Messages') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    if (!arg && partAt('messages') === 'work') return workPage();
    // two columns, as Tasks: every conversation on the left, the open one beside it (on a phone, one or the other). Opening
    // another conversation draws only the right column again (msgOpen): the list stays as it is, where it is.
    const key = chatKey(arg), at = key ? chatHref(key) : '';
    if (!String(drawnPage || '').startsWith('messages/')) { chatAfresh(); msgSide.sig = ''; }      // arriving: pending, every conversation, newest first
    msgSide.at = at; msgSide.before = beforeAt();
    const [box, main] = await Promise.all([get(inboxUrl()).catch(() => null), key ? threadOf(key) : Promise.resolve(''), key ? null : nearRead()]);
    msgSide.main = main || msgNone(); if (partNums.work === undefined) ask('/api/work?day=' + pfToday()).then(w => { if (w && w.waits) { partNums.work = w.waits.length; menuPaint(); } });
    msgSide.icons = kit; ready = (was => () => { rowsSaid(document.querySelectorAll('#main .mside ul.chats > li')); rowMark(); if (was) was(); msgSide.shown = msgSide.main; sideWatch(); menuPaint(); nearRead(); })(ready);
    return appHead('Messages', '', (box && (box.sources || []).some(x => x.lines === 'twilio') ? '<button type="button" class="btn small line" data-innewtext>' + pic('PMSNewThread', 'comment') + '<span>' + esc(W('PMSNewThread')) + '</span></button>' : '') + '<button type="button" class="btn small" data-chatnew>' + icon('plus') + '<span>' + Hx('SayNewMessage', "New {message}") + '</span></button>')
      + '<div class="mcols' + (key ? ' open' : '') + (fold2('messages') ? ' f2' : '') + '"' + sideStyle('messages') + '>' + sideGrip('messages') + '<nav class="mside" aria-label="' + Hx('SayYourConversations', "Your {conversations}") + '">' + fold2Btn('messages') + chatList(box) + '</nav><section class="mmain">'
      + msgSide.main + '</section></div>';
  };
  /* A conversation opened beside the list, or the open one again once something was done in it: its column is drawn, and nothing else. The list stays where it is and goes on being scrolled:
     the row of the open one is marked at once, and what was done in a conversation is read into its row in place. The column says it is loading; the open one stands until it is read again,
     where it was being read. A conversation chosen while another loads takes its place. It gives false where the page has to be drawn whole: the list is not on it, its other tab is opened, or the
     icons have come since it was drawn (page/icons.js) */
  function msgOpen(arg, mine, page) {
    const cols = document.querySelector('#main .mcols'); if (!ME || !cols || !cols.querySelector('.mside .inlist') || msgSide.icons !== kit || (!arg && partAt('messages') === 'work')) return false;
    const key = chatKey(arg), at = key ? chatHref(key) : '', before = beforeAt(), again = msgSide.at === at, same = again && msgSide.before === before, right = cols.querySelector('.mmain');
    msgSide.at = at; msgSide.before = before; drawnPage = page; document.title = W('Messages') + ' | ' + SITE.name;
    rowMark(); cols.classList.toggle('open', !!key);
    if (again) msgRedraw();
    if (!key) {                                                                  // the list alone: on a phone, where it was; asked for once more, at its top
      right.innerHTML = msgSide.main = msgSide.shown = msgNone();
      if (again) cols.querySelector('.mside').scrollTop = 0; else if (!talkBox() && msgSide.y) window.scrollTo(0, msgSide.y);
      return true;
    }
    if (again && !same) chatState.bottom = true;                                 // what was said earlier, or the latest again: from its end too
    if (!same) right.innerHTML = '<div class="pageload" role="status"><span class="pagespin" aria-hidden="true"></span><span class="vh">' + Hx('SayLoading', "Loading") + '</span></div>';
    return threadOf(key).then(html => { if (mine !== turn) return; talkInto(right, msgSide.main = html); if (ready) ready(); watchMore(); })
      .catch(e => { if (mine === turn) right.innerHTML = empty(Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment60t2', "{}. Try again in a moment.", e.message)); });
  }
  // the column of the conversation drawn anew: where it was being read, it stays (a view that shows it at its end does that after this)
  function talkInto(right, html) { const y = right.scrollTop; right.innerHTML = msgSide.shown = html; if (y) right.scrollTop = y; }
  // Messages read again as the ledger moves: the list keeps its place and what it has grown to, and the conversation beside
  // it is drawn again only where it now reads differently
  function msgPatch() {
    const cols = document.querySelector('#main .mcols'); if (!ME || !cols || !cols.querySelector('.mside .inlist')) return false;
    sideDraw(true); nearRead();
    if (msgSide.main !== msgSide.shown) talkInto(cols.querySelector('.mmain'), msgSide.main);
    return true;
  }
  views.messages.beside = msgOpen; views.messages.patch = msgPatch;      // asked by the page around it as it is drawn, and drawn again (page/inview.js, page/current.js)
