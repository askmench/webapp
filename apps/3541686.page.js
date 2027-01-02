  /* ---------- messages ---------- */
  // The list of conversations, and how it is shown: it stays where it is while a conversation opens beside it, grows as it
  // is scrolled, and can be picked from many at a time. Its tabs are what is pending, done and snoozed, and after them the views the member made (apps/3541686.page.views.js);
  // whatever else narrows it stands under Filters. Arriving at Messages from anywhere else starts it afresh: pending, every conversation, newest first.
  const NARROW = { space: '', source: '', who: '', date: '', from: '', to: '', kind: '', listing: '', group: '', mark: '', assignee: '', words: '' };      // every filter this page knows, while it narrows nothing
  // What it is narrowed by is a list on Mench, in the order it is offered. One this page does not know is a list of entities somebody placed there, such as the channels guests write by: it goes by its number
  const filters = () => menuChoices('MessagesFilters'), listsIn = () => filters().map(e => e.key).filter(k => /^\d+$/.test(k)), narrow = () => ({ ...NARROW, ...Object.fromEntries(listsIn().map(k => [k, ''])) });
  const byLists = w => listsIn().filter(k => w[k]).map(k => k + ':' + w[k]).join();                 // what is chosen of those, as the server is asked it
  const chatState = { key: '', bottom: true, files: [], reply: null, only: '', hold: '', q: '', found: '',
    state: 'pending', view: 0, ...NARROW, panel: false, pick: false, picked: new Set(), lastPick: '' };      // (only: messages, or actions, alone; hold: the conversation marked unread by hand while it is open, which stays so; view: the number of the view that is open; q: what somebody looks for; found: the message a conversation was found by, until it was shown there)
  const chatAfresh = () => { Object.assign(chatState, narrow(), tabAsked(), { q: '', found: '', panel: false, pick: false, lastPick: '' }); narrowTake('messages', true); chatState.picked.clear(); };      // (but for what its address says)
  const ymdOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // the days the date filter covers, in this reader's clock: [from, to], either one '' for no end
  function inRange() {
    const d = new Date(), back = k => ymdOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - k)), c = chatState.date;
    return c === 'today' ? [back(0), back(0)] : c === 'yesterday' ? [back(1), back(1)] : /^\d+$/.test(c) ? [back(Number(c) - 1), ''] : c === 'between' ? [chatState.from, chatState.to] : ['', ''];
  }
  /* What somebody looks for is found in every conversation the open tab could hold, whether it is pending, done or snoozed: the list stands in those three parts then, the one of the open tab first. In a view it is looked for in what the
     view shows. Words that are a filter of the view itself (`words`) are no search */
  const seeks = () => { const t = chatState.q.trim(); return t.length > 1 || /[^ -~]/.test(t) ? t : ''; }, groupNow = () => chatState.group || (seeks() ? 'state' : ''), wordsNow = () => [chatState.words, seeks()].filter(Boolean).join(' ');
  // what the server is asked for: the filters as they stand, or a view by its number where this page does not know yet what it says, or where it is of something that is gone
  function inboxUrl(before, extra) {
    const [from, to] = inRange(), v = openView(), { space, source, who, state, kind, listing, group, mark, assignee } = chatState;
    return '/api/inbox?' + new URLSearchParams({ ...(chatState.view && (!v || v.gone) ? { view: chatState.view } : { space, source, who, state, from, to, kind, listing, group, mark, assignee, by: byLists(chatState), ...(wordsNow() ? { words: wordsNow() } : {}), ...(seeks() ? { state: 'all', group: groupNow(), first: state } : {}) }), tz: String(new Date().getTimezoneOffset()), ...(before ? { before } : {}), ...(extra || {}) });
  }
  // the filters in use, beyond what the open tab says by itself: a view of the member's own is narrowed as it was made, and any other tab by nothing
  const inUse = () => { const plain = plainList(); return ['state', ...filters().map(e => e.key).filter(k => k !== 'state' && k !== 'words')].filter(k => (chatState[k] || '') !== (plain[k] || '') || (k === 'date' && chatState.date === 'between' && (chatState.from !== plain.from || chatState.to !== plain.to))); };
  const inFilters = () => inUse().filter(k => k !== 'group').length;      // (how the list is put in groups leaves nothing out of it)
  const inSig = () => JSON.stringify([chatState.view, inRange(), byLists(chatState), wordsNow(), !!seeks(), ...['state', 'space', 'source', 'who', 'kind', 'listing', 'group', 'mark', 'assignee'].map(k => chatState[k])]);
  // What the list holds, kept while Messages is open so that it can grow, be read again in place, and be drawn again with
  // boxes to pick from: every conversation, page by page (`rows`, by its tag, in the order they came). `base`: the same as the server gave it, before what
  // was changed here since is laid over it (3541686.page.atonce.js).
  const msgSide = { sig: '', base: null, rows: new Map(), more: '', groups: [], box: null, main: '', at: '', before: '' };
  const beforeAt = () => new URLSearchParams(location.search).get('before') || '';      // how far back the open conversation is shown from, where the address says one
  const people = list => list.map(u => esc(u.name || u.handle)).join(', ');
  // A conversation is known by a key: the people in it (Ana+Bo), be they a person, an AI model, a space or an app, or in: and the hashtag of the first intent of one a
  // connection brought in. Its address says them as every app does: /messages/@Ana+@Bo, /messages/Hashtag. (A chat with nobody else is the reader's own)
  const tagHref = tag => chatHref(tag[0] === '@' ? tag : 'in:' + tag);      // of a row of the list: "@Ana+@Bo", or a hashtag
  // the conversation that opened, under the address it has today: a link from before may have led there by another, and one with its people in another order
  const chatSaid = key => { const to = chatHref(key); if (route()[0] !== 'messages' || decodeURIComponent(location.pathname) === decodeURIComponent(to)) return; msgSide.at = to; rowMark(); history.replaceState(null, '', to + location.search); };
  // Beside the list a conversation has a column of its own, which scrolls by itself (apps/3541686.css): nothing that is opened or done in it moves the page or the list. On a phone, where one of
  // the two is the page, the page scrolls. `talkBox`: that column, or null on a phone
  const talkBox = () => { const box = document.querySelector('#main .mmain'); return box && getComputedStyle(box).overflowY === 'auto' ? box : null; };
  // a conversation is shown from its newest message, at its end; and whether the reader is there
  const chatToEnd = () => { const box = talkBox(); if (box) box.scrollTop = box.scrollHeight; else window.scrollTo(0, document.documentElement.scrollHeight); };
  const chatAtEnd = () => { const box = talkBox(); return box ? box.scrollTop + box.clientHeight >= box.scrollHeight - 80 : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80; };
  // The picture of a conversation a connection brought in: the first letter of whoever it is with, where it says their name, or the picture of the connection, and over it a sign of where they write
  const srcFace = (t, src, or) => (t.called ? avatar({ handle: '', name: t.called }) : '<span class="insrc">' + coverIcon(src ? src.cover : '', or) + '</span>') + (t.way ? '<i class="inway">' + coverIcon(t.way.cover, 'globe') + '</i>' : '');
  const srcSays = (t, src) => [t.way && t.way.name, src && src.name].filter(Boolean).join(' · ');
  // A row of the left column: whom the conversation is with, and the newest of it, a message or an action. One with a guest says the property it is about. The button at its end says it is done.
  const inRow = (t, src) => { const href = tagHref(t.tag), last = t.last || {}, pick = chatState.pick, on = chatState.picked.has(t.tag), who = t.with || [];
    // what it is marked with: unread in bold with a dot, a flag for a priority, a star, when a snooze ends, who it is assigned to
    const marks = (t.priority ? '<i class="inm pri" title="' + esc(W('MessagesPriority')) + '">' + icon('flag') + '</i>' : '') + (t.starred ? '<i class="inm star" title="' + esc(W('MessagesStar')) + '">' + icon('star') + '</i>' : '')
      + (t.gone ? '<i class="inm" title="' + Hx('SayDeletedInItsApp', "Deleted in its {app}") + '">' + icon('trash') + '</i>' : '') + (t.snoozed ? '<i class="inm" title="' + esc(Tx('SaySnoozedUntil3mhs', "Snoozed until {}", whenSaid(t.snoozed))) + '">' + icon('clock') + '<small>' + esc(whenSaid(t.snoozed)) + '</small></i>' : '')
      + (t.assigned && t.assigned.name ? '<i class="inm who" title="' + esc(Tx('SayAssignedTo0ikz', "Assigned to {}", t.assigned.name)) + '">' + icon('user') + '<small>' + esc(t.assigned.name.split(' ')[0]) + '</small></i>' : '');
    const face = t.own ? '<span class="chatav' + (who.length > 1 ? ' many' : '') + '">' + who.slice(0, 2).map(u => avatar(u)).join('') + '</span>' : '<span class="chatav insign" title="' + esc(srcSays(t, src)) + '">' + srcFace(t, src, t.kind === 'GuestReviews' ? 'heart' : 'comment') + '</span>';
    const by = (!t.own && last.way === 'note' ? pic('TeamUsers', 'user-group') + ' ' : '') + ((t.own ? last.way === 'out' : last.mine) ? Hx('SayYou0yqt', "You:") + ' ' : (!t.own && last.way === 'out' ? icon('arrow-right') + ' ' : '') + (last.who ? esc(last.who) + ': ' : '') + (t.kind === 'GuestReviews' ? esc(t.title) + ' · ' : ''));      // (the sign before it: the newest is what one of the teammates wrote for them alone)
    const newest = t.hit ? '<span class="inhit">' + hitSays(t.hit.text) + '</span>' : writesNow(t).length ? '<i class="inwrites">' + icon('pen') + ' ' + writesSays(writesNow(t)) + '</i>' : t.begun ? '<i class="inbegun">' + Hx('SayNotSentYet0e92', "Not sent yet:") + '</i> ' + esc(t.begun) : t.bare ? Hx('SayNothingWrittenYet', "Nothing written yet") : last.act ? actShort(last.act) : by + esc(last.text || (last.files ? Tx('SayAPhotoOrAVideo', "A photo or a video") : ''));
    return '<li class="inrow' + (pick ? ' picking' : '') + (on ? ' picked' : '') + (t.read === false ? ' unread' : '') + '" data-intag="' + esc(t.tag) + '">' + (pick && !t.space ? '<label class="inpick"><input type="checkbox" data-inpick="' + esc(t.tag) + '"' + (on ? ' checked' : '') + ' aria-label="' + Hx('SaySelect5hj3', "Select {}", esc(t.called || t.title)) + '"></label>' : '')
      + '<a href="' + esc(href) + '">' + face + '<span class="chatmid"><b>' + esc(t.called || t.title) + (t.agent ? ' <i class="aitag">' + Hx('SayAgent', "{Agent}") + '</i>' : t.kind === 'ai' ? ' <i class="aitag">' + Hx('SayAI7ibg', "AI") + '</i>' : '') + '</b><small>' + newest + '</small>'
      + (t.listing && chatState.group !== 'listing' ? '<i class="inprop">' + esc(t.listing.name) + '</i>' : '') + (t.space ? '<i class="inprop">' + icon('eye') + ' ' + esc(t.space.name) + '</i>' : '') + (marks ? '<span class="inms">' + marks + '</span>' : '') + '</span><span class="dim chatwhen">' + (t.read === false ? '<i class="indot" aria-label="' + esc(Tx('SayUnread', "Unread")) + '"></i>' : '') + (t.time ? ago(t.time) : '') + '</span></a>'
      + (pick || t.bare || t.space ? '' : t.done && !t.snoozed ? '<button type="button" class="indone on" data-indone="' + esc(t.tag) + '" data-on="0" title="' + Hx('SayMarkAsPending', "Mark as pending") + '" aria-label="' + Hx('SayMarkAsPending', "Mark as pending") + '">' + icon('clock-rotate-left') + '</button>'
        : '<button type="button" class="indone" data-indone="' + esc(t.tag) + '" data-on="1" title="' + Hx('SayMarkAsDone', "Mark as done") + '" aria-label="' + Hx('SayMarkAsDone', "Mark as done") + '">' + icon('check') + '</button>') + '</li>'; };
  // the button over a thread that says it is done, or pending again
  const inDoneBtn = (tag, isDone) => isDone ? '<button type="button" class="btn small line indoneb" data-indone="' + esc(tag) + '" data-on="0">' + icon('check') + '<span>' + Hx('SayDone', "Done") + '</span><small>' + Hx('SayMarkAsPending', "Mark as pending") + '</small></button>'
    : '<button type="button" class="btn small indoneb" data-indone="' + esc(tag) + '" data-on="1">' + icon('check') + '<span>' + Hx('SayMarkAsDone', "Mark as done") + '</span></button>';
  // what was found, with the words that were looked for marked where one begins with them
  function hitSays(text) {
    const words = wordsNow().toLowerCase().match(/[\p{L}\p{N}]+/gu) || []; let out = '', at = 0;
    for (const m of text.matchAll(/[\p{L}\p{N}]+/gu)) { const w = m[0].toLowerCase(), k = Math.max(0, ...words.filter(x => (x.length < 3 && /^[ -~]+$/.test(x) ? w === x : w.startsWith(x))).map(x => x.length)); if (k) { out += esc(text.slice(at, m.index)) + '<mark>' + esc(text.slice(m.index, m.index + k)) + '</mark>'; at = m.index + k; } }
    return out + esc(text.slice(at));
  }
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
  // read again: the pages below it are kept, and what the first page covers is as the first page now says). `asked`: when it was asked for
  function sideTake(box, asked = Date.now()) {
    if (box) viewsTake(box); msgSide.box = box;      // (what the open view says comes with it, and is part of what the list is)
    const sig = inSig(), same = msgSide.sig === sig, was = same && msgSide.base, page = (box && box.threads ? box.threads : []).map(t => Object.assign(asBefore(t, was && was.rows.get(t.tag)), { asked })), now = { sig, asked, box: box && { ...box, asked }, rows: new Map(page.map(t => [t.tag, t])), more: (box && box.more) || '', groups: (box && box.groups) || [] };
    if (was && now.more && was.rows.size) {
      // grouped lists are paged by place, so the pages below are only kept while nothing above them moved
      const floor = page.length ? Date.parse(page[page.length - 1].time) || 0 : 0, tags = [...was.rows.keys()], keep = groupNow() ? (tags.slice(0, page.length).join() === page.map(t => t.tag).join() ? tags.slice(page.length) : []) : tags.filter(tag => !now.rows.has(tag) && (Date.parse(was.rows.get(tag).time) || 0) < floor);
      for (const tag of keep) now.rows.set(tag, was.rows.get(tag)); if (keep.length) now.more = was.more;
    }
    if (box && box.spaces && chatState.space && !box.space) chatState.space = '';                      // (a space they are not in any more)
    if (!same) chatState.picked.clear();                                                  // what was picked was picked from another list
    msgSide.sig = sig; msgSide.base = now; sideLay();
  }
  // the rows of the list as it stands, in order, [key, html] of each, and each group of a grouped list after its heading. A row that reads the same is made once (madeOnce, 3541686.page.atonce.js): how long ago it was is said by the minute
  function sideRows() {
    const srcOf = new Map(((msgSide.box && msgSide.box.sources) || []).map(x => [x.handle, x])), out = [], how = [chatState.pick, groupNow(), wordsNow(), Math.floor(Date.now() / 60000)].join(); let was = null;
    for (const t of msgSide.rows.values()) {
      if (groupNow() && t.group !== was) { was = t.group; const g = msgSide.groups.find(y => y.key === was) || { key: was, count: 0 };
        out.push(['group ' + was, '<li class="ingroup" data-ing="' + esc(was) + '">' + (chatState.pick ? '<label class="inpick"><input type="checkbox" data-ingpick="' + esc(was) + '" aria-label="' + Hx('SaySelectEveryConversationIn255j', "Select every {conversation} in {}", esc(inGroupName(groupNow(), g))) + '"></label>' : '') + '<span>' + esc(inGroupName(groupNow(), g)) + '</span><b>' + n(g.count) + '</b></li>']); }
      out.push([t.tag, madeOnce(t, how + chatState.picked.has(t.tag) + writesWho(t), () => inRow(t, srcOf.get(t.source)))]);
    }
    writesOver(); return out;
  }
  // the end of the list: read on as it comes into sight, or said to be the end
  const sideEnd = () => msgSide.more ? '<p class="chatolder" data-inmore="' + esc(msgSide.more) + '"><span class="pagespin" aria-hidden="true"></span><button type="button" class="btn line small">' + Hx('SayOlderConversations', "Older {conversations}") + '</button></p>' : '';
  // the list itself: its rows and its end, or what to do when it is empty
  function sideList() {
    const v = openView(); if (msgSide.rows.size || msgSide.more) return '<ul class="chats">' + (msgSide.drawn = sideRows()).map(x => x[1]).join('') + '</ul>' + sideEnd();
    return v && v.gone ? empty(Tx('SayWhatThisViewShowsIsNotThereAnyMore', "What this view shows is not there any more"), Tx('SayChangeTheViewOrRemoveIt1257', "Change the view, or remove it."))
      : chatState.source === '~requests' ? fitBox({ on: [[W('MessageRequests'), 'data-chatasks']], all: 'data-chatasks' })
      : seeks() || inFilters() ? fitBox({ words: seeks(), off: 'data-inoff="q"', on: inUse().filter(k => k !== 'group').map(k => [inSaid(k), 'data-inoff="' + k + '"']), all: 'data-inclear' })
      : v ? empty(chatState.state === 'pending' ? Tx('SayNothingIsPendingIn8tii', "Nothing is pending in {}", v.name) : Tx('SayNoConversationMatches', "No {conversation} matches"), Tx('SayWhatBelongsToThisViewComesHereByItself63tb', "What belongs to this view comes here by itself."))
      : chatState.state === 'done' ? empty(Tx('SayNothingDoneYet', "Nothing done yet"), Tx('SayAConversationYouMarkAsDoneIsKeptHere5fzq', "{A conversation} you mark as done is kept here."))
      : chatState.state === 'snoozed' ? empty(Tx('SayNothingIsSnoozed', "Nothing is snoozed"), Tx('SayAConversationYouSnoozeWaitsHereUntilItsTimeC0ioe', "{A conversation} you snooze waits here until its time comes, or until something new happens in it."))
      : empty(Tx('SayNothingIsPending', "Nothing is pending"), Tx('SayEveryConversationIsAnsweredOrDoneANewMessage1r8b', "Every {conversation} is answered or done. A new {message}, or an action that asks for you, brings its {conversation} back here."));
  }
  /* Every filter there is, in the order they are offered: [{ key, name, list: its choices as [value, name, how many it would show], or null where there is nothing to choose }].
     `has`: what there is to choose from, as the list came with it, or all there is, where a view is made (/api/inbox/choices) */
  function inChoices(has) {
    const menu = k => menuChoices(k).map(e => [e.key, e.name]), some = (k, list, of) => (list && list.length ? [['', menuSay('MessagesEvery', k)], ...list.map(of)] : null);
    const of = { state: () => menu('MessagesStatus'), space: () => some('space', has.spaces, t => [t.handle, '\u2003'.repeat(t.depth) + t.name, t.count]), source: () => some('source', has.sources, x => [x.handle, x.handle[0] === '~' ? menuSay('MessagesWith', x.handle.slice(1)) : x.name, x.count]),
      who: () => some('who', has.whom, u => [u.handle, u.name, u.count]), mark: () => menu('MessagesShow').map(([v, name]) => [v, name, v ? (has.marks || {})[v] : undefined]), listing: () => some('listing', has.listings, l => [l.handle, l.handle === 'none' ? Tx('SayAboutNoListing', "About no {listing}") : l.name, l.count]),
      kind: () => some('kind', has.kinds, k => [k.kind, k.name, k.count]), assignee: () => some('assignee', has.assignees, a => [a.handle, a.name, a.count]), date: () => menu('MessagesDates'), group: () => menu('MessagesGroupBy') };
    const listOf = k => { const x = (has.lists || []).find(l => l.key === k); return x ? [['', Tx('SayAny', "Any")], ...x.choices.map(c => [c.handle, c.name, c.count])] : null; };
    return filters().map(e => (e.key === 'words' ? { key: 'words', name: e.name, typed: true } : { key: e.key, name: e.name, list: of[e.key] ? of[e.key]() : listOf(e.key) }));
  }
  // the filters as they are chosen from, over the list and in the window of a view. `now`: what is chosen
  const inDay = (d, says, now) => '<input class="field" type="date" name="' + d + '" data-infilter="' + d + '" value="' + esc(now[d]) + '" aria-label="' + says + '">';
  const inFields = (choices, now) => choices.filter(x => x.list || x.typed).map(({ key: k, name, list }) => !list ? '<label><span>' + esc(name) + '</span><input class="field" type="search" name="words" maxlength="' + longest('CharactersInASearchOfMessages') + '" placeholder="' + Hx('SayWhateverSomebodyWrote', "Whatever somebody wrote") + '" value="' + esc(now.words) + '" autocomplete="off"></label>' : '<label><span>' + esc(name) + '</span><select class="field" name="' + k + '" data-infilter="' + k + '">'
      + list.map(([v, says, count]) => '<option value="' + esc(v) + '"' + (v === (now[k] || '') ? ' selected' : '') + '>' + esc(says) + (count === undefined ? '' : ' (' + n(count) + ')') + '</option>').join('') + '</select></label>'
      + (k !== 'date' ? '' : '<span class="inbetween"' + (now.date === 'between' ? '' : ' hidden') + '>' + inDay('from', Hx('SayFrom', "From"), now) + inDay('to', Hx('SayTo', "To"), now) + '</span>')).join('');
  // What the list can be narrowed by as it is open: whom they are with, the kinds of the member's own, then each connection, with how many there are of what is open; the one chosen stays. (How they stand is what the open tab says; a view may be opened on another)
  function inOffers() {
    const box = msgSide.box || {}, sources = box.sources || [], many = x => (chatState.state === 'all' ? x.pending + x.done + x.snoozed + x.bare : x[chatState.state]) || 0, kin = menuChoices('MessagesWith').map(e => sources.find(x => x.handle === '~' + e.key)).filter(Boolean);
    return inChoices({ ...box, sources: [...kin, ...sources.filter(x => !x.kin)].filter(x => many(x) > 0 || x.handle === chatState.source).map(x => ({ ...x, count: many(x) })) }).filter(x => x.key !== 'state' || chatState.view);
  }
  // a filter that is on, as its chip says it, and as the red box does where no conversation is left
  function inSaid(k, choices = inOffers()) {
    const day = d => (d ? new Date(d + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '…');
    return k === 'date' && chatState.date === 'between' ? day(chatState.from) + ' – ' + day(chatState.to) : (k === 'group' ? W('MessagesGroupBy') + ': ' : '') + String((((choices.find(x => x.key === k) || {}).list || []).find(([v]) => v === chatState[k]) || ['', chatState[k]])[1]).trim();
  }
  // Above the list: the filters, picking many at once, and what is chosen, each a chip that is pressed to let it go
  function sideTools() {
    const box = msgSide.box || {}, asks = chatState.source === '~requests';
    const asksBar = (!box.requests || chatState.view || inFilters() || seeks()) && !asks ? '' : '<button type="button" class="chatasks" data-chatasks aria-pressed="' + asks + '">' + pic('MessageRequests', 'comment') + '<span>' + (asks ? Hx('SayBackToYourMessages', "Back to your {messages}") : esc(W('MessageRequests'))) + '</span>' + (asks ? '' : '<b>' + box.requests + '</b>') + '</button>';
    if (asks) return asksBar;
    const choices = inOffers(), used = inUse(), f = used.length, said = k => inSaid(k, choices), looks = seeks(), keeps = '<button type="button" class="btn line small" data-viewnew="now">' + icon('plus') + '<span>' + Hx('SayKeepAsAView', "Keep as a view") + '</span></button>';
    const chips = !f && !looks ? '' : '<div class="inchips">' + used.map(k => '<button type="button" class="pfchip on" data-inoff="' + k + '" aria-label="' + esc(Tx('SayLetGoOf7tta', "Let go of {}", said(k))) + '"><span>' + esc(said(k)) + '</span>' + icon('times') + '</button>').join('') + (f > 1 ? '<button type="button" class="pfchip clear" data-inclear>' + icon('times') + Hx('SayClearFilters', "Clear filters") + '</button>' : '')
      + '<span class="hint">' + (box.matching === 1 ? Hx('Say1Conversation755y', "1 {conversation}") : Hx('SayConversations5hwy', "{} {conversations}", n(box.matching || 0))) + '</span>' + (looks && box.matching ? keeps : '') + '</div>';
    const panel = !chatState.panel ? '' : '<div class="inpanel">' + inFields(choices.filter(x => x.list), chatState) + (f && !looks ? keeps : '') + '</div>';
    const picked = chatState.picked.size, pickBar = !chatState.pick ? '' : '<div class="inpickbar" role="toolbar" aria-label="' + esc(W('MessagesPicked')) + '"><b>' + (picked === 1 ? Hx('Say1Selected32kp', "1 selected") : Hx('SaySelected4dip', "{} selected", n(picked))) + '</b>'
      + (box.matching > picked ? '<button type="button" class="btn line small" data-inpickall>' + Hx('SaySelectAll2rbq', "Select all {}", n(box.matching)) + '</button>' : '')
      + (picked ? menuChoices('MessagesPicked').filter(e => (e.key !== 'done' || chatState.state !== 'done') && (e.key !== 'pending' || chatState.state !== 'pending')).map(e => e.key === 'snooze'
          ? '<label class="inmanysnooze">' + coverIcon(e.cover, 'clock') + '<select class="field" data-inmanysnooze aria-label="' + esc(e.name) + '"><option value="">' + esc(e.name) + '</option>' + menuPairs('MessagesSnooze').filter(([hours]) => Number(hours) > 0).map(([hours, name]) => '<option value="' + hours + '">' + name + '</option>').join('') + '</select></label>'
          : '<button type="button" class="btn small' + (e.key === 'done' ? '' : ' line') + '" ' + (e.key === 'done' ? 'data-inmark="1"' : e.key === 'pending' ? 'data-inmark="0"' : 'data-inmany="' + e.key + '"') + '>' + coverIcon(e.cover, 'check') + '<span>' + esc(e.name) + '</span></button>').join('')
        + '<button type="button" class="btn line small" data-inunpick>' + Hx('SayClear', "Clear") + '</button>' : '') + '</div>';
    return '<div class="intools"><button type="button" class="btn line small" data-inpanel aria-expanded="' + !!chatState.panel + '" aria-label="' + Hx('SayFilters', "Filters") + '" title="' + Hx('SayFilters', "Filters") + '">' + icon('filter') + '<span>' + Hx('SayFilters', "Filters") + '</span>' + (f ? '<b class="inbadge">' + f + '</b>' : '') + '</button>'
      + '<button type="button" class="btn line small" data-inpickmode aria-pressed="' + !!chatState.pick + '" title="' + Hx('SaySelect', "Select") + '" aria-label="' + Hx('SaySelect', "Select") + '">' + icon('square-check') + '</button>'
      + (!filters().some(e => e.key === 'words') ? '' : '<div class="tfind">' + icon('search') + '<input type="search" id="infind" class="field" maxlength="' + longest('CharactersInASearchOfMessages') + '" placeholder="' + esc(W('Search')) + '" aria-label="' + Hx('SaySearchYourMessages', "Search your {messages}") + '" value="' + esc(chatState.q) + '" autocomplete="off"></div>') + '</div>'
      + (box.waiting ? '<p class="hint inwait">' + icon('clock-rotate-left') + ' ' + Hx('SayReadingWhichListingsGenieIsOnForTheirConvers05uu', "Reading which {listings} {Genie} is on for: their {conversations} show here once it is read.") + '</p>' : '')
      + panel + chips + pickBar + asksBar;
  }
  // a text to a number nobody wrote from yet, for whoever has one of their own here: beside New message, and on a phone under the field that one opens (apps/3541686.css)
  const textNew = box => (((box && box.sources) || []).some(x => x.lines === 'twilio') ? '<button type="button" class="btn small line" title="' + esc(W('PMSNewThread')) + '" data-innewtext>' + pic('PMSNewThread', 'comment') + '<span>' + esc(W('PMSNewThread')) + '</span></button>' : '');
  // the whole left column's content: the form to start a chat, the tools, and the list
  function chatList(box) {
    const start = '<form class="chatnew" data-chatto hidden><label for="chatto">' + Hx('SayTo', "To") + '</label><input id="chatto" name="to" list="chattolist" autocomplete="off" placeholder="' + Hx('SayHandleAnotherForAGroup9rpu', "@{handle}, @another for a group") + '" aria-describedby="chattosay"><datalist id="chattolist"></datalist>'
      + '<button class="btn small">' + Hx('SayOpenTheConversation', "Open the {conversation}") + '</button>' + textNew(box) + '<p class="dim" id="chattosay" aria-live="polite"></p><ul class="nlist" id="chatnear"></ul></form>';
    if (!box || !box.threads) return start + empty(Tx('SayYourMessagesCouldNotBeRead', "Your {messages} could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    return start + '<div class="intop">' + sideTools() + '</div><div class="inlist">' + sideList() + '</div>';
  }
  /* The rows as they read now ([key, html] of each), put among the ones that stand there. A row that reads the same stays the element it is, so a list that is drawn again while a conversation is opened or answered
     beside it shows what changed and nothing else: no row flashes or moves, and no picture is loaded again. `said`: what a row was drawn from, whatever became of it on the page since (a
     picture that is gone left its letter) */
  const rowsSaid = (list, rows) => { for (const [i, li] of [...list].entries()) if (rows[i]) li.said = rows[i][1]; };
  function rowsInto(into, rows) {
    const was = into.querySelector('ul.chats'), had = new Map([...was.children].map(li => [li.dataset.intag === undefined ? 'group ' + li.dataset.ing : li.dataset.intag, li])), fresh = rows.filter(([key, html]) => !had.has(key) || had.get(key).said !== html);
    if (fresh.length) { const next = document.createElement('ul'); next.innerHTML = fresh.map(x => x[1]).join(''); const made = [...next.children]; rowsSaid(made, fresh); fresh.forEach(([key], i) => had.set(key, made[i])); }
    const now = rows.map(([key]) => had.get(key)), stay = new Set(now); for (const li of [...was.children]) if (!stay.has(li)) li.remove();
    now.forEach((li, i) => { if (was.children[i] !== li) was.insertBefore(li, was.children[i] || null); });
    const end = into.querySelector('[data-inmore]'); if (end && end.dataset.inmore === msgSide.more) return;      // (it may be reading on already)
    if (end) end.remove(); if (msgSide.more) into.insertAdjacentHTML('beforeend', sideEnd());
  }
  // the row of the open conversation is marked: said beside the rows and not in them, so that opening another draws neither of the two again
  const rowMark = () => { for (const a of document.querySelectorAll('#main .mside .inlist li > a[href]')) if (a.getAttribute('href') === msgSide.at) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); };
  // the tools above it, and the tabs over them both, where they say something else now
  function toolsInto(top) { const html = sideTools(); if (top.said !== html) { top.said = html; drawIn(top, html); } tabsInto(); }      // (drawn where it differs: whoever types what they look for goes on typing)
  // The list drawn again where it stands, from what it holds. Scrolled down, the row at the top of the column stays there, whatever came or went above it
  function sideDraw(tools, force) {      // force: the tools too, even where a box among them is being used (a choice was just made in it)
    const side = document.querySelector('#main .mside'), into = side && side.querySelector('.inlist'); if (!into) return;
    if (tools) { const top = side.querySelector('.intop'); if (top && (force || !top.contains(document.activeElement) || document.activeElement.id === 'infind')) toolsInto(top); else tabsInto(); }
    let key = '', at = 0; const box = side.getBoundingClientRect();
    if (side.scrollTop > 8) for (const li of into.querySelectorAll('li[data-intag]')) { const r = li.getBoundingClientRect(); if (r.bottom > box.top + 4) { key = li.dataset.intag; at = r.top; break; } }
    if ((msgSide.rows.size || msgSide.more) && into.querySelector('ul.chats')) rowsInto(into, sideRows()); else { const html = sideList(); if (into.said !== html || msgSide.rows.size) { into.innerHTML = into.said = html; rowsSaid(into.querySelectorAll('ul.chats > li'), msgSide.drawn || []); } } rowMark();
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
    const sig = msgSide.sig, asked = Date.now(), r = await ask(inboxUrl(msgSide.more)), b = msgSide.base;
    if (sig !== msgSide.sig || !end.isConnected) return;                                // the list was changed meanwhile
    if (!r || !r.ok) { delete end.dataset.busy; end.classList.remove('busy'); return; }   // left as a button to press; the next scroll does not hammer a server that is not answering
    for (const t of r.threads) b.rows.set(t.tag, Object.assign(asBefore(t, b.rows.get(t.tag)), { asked }));
    b.more = r.more || ''; if (r.groups) b.groups = r.groups;
    sideLay(); sideDraw(false);
  }
  // what stands beside the list while no conversation is open
  const msgNone = () => '<div class="mnone">' + icon('comment') + '<b>' + Hx('SayYourConversations', "Your {conversations}") + '</b><span class="dim">' + Hx('SayOpenOneToSeeAllThatPassedBetweenYouWhatWasSa7kg3', "Open one to see all that passed between you: what was said, and what was done. A lock beside {a message} or an action says who can read it, and an eye who looked at it and when.") + '</span></div>';
  // The filters stand in its address (page/narrow.js), beside the tab or the view it says: each beyond what the open tab says by itself. One that is a list of entities goes by its number
  const inNarrows = () => NARROWS.has('messages') || narrows('messages', { in: chatState, redraw: msgRedraw, keys: { q: {}, ...Object.fromEntries(['state', ...Object.keys(NARROW), ...listsIn()].map(k => [k, { typed: false, base: () => (chatState.view && !openView() ? undefined : plainList()[k] || ''), ...(k === 'state' ? { when: () => !!chatState.view } : {}) }])) } });
  // Messages: every conversation in one list, the open one beside it. /messages lists what is pending, ?tab= what is done or snoozed and ?view= a view the member made; /messages/@Ana+@Bo is the
  // conversation with @Ana and @Bo, and /messages/Hashtag one a connection brought in.
  views.messages = async arg => {
    document.title = W('Messages') + ' | ' + SITE.name;
    if (!ME) return signInFirst(); inNarrows();
    // two columns, as Tasks: every conversation on the left, the open one beside it (on a phone, one or the other). Opening
    // another conversation draws only the right column again (msgOpen): the list stays as it is, where it is.
    const key = chatKey(arg), at = key ? chatHref(key) : '', asked = Date.now(), came = !String(drawnPage || '').startsWith('messages/');
    if (came) { chatAfresh(); msgSide.sig = ''; } else if (!key) tabTo();      // arriving: pending, every conversation, newest first, or the tab the address names
    msgSide.at = at; msgSide.before = beforeAt();
    // arriving at what was read on this page before, it stands there with the press, and is read again behind it
    const had = came && !msgSide.before && (!key || talkKept(key)) && listKept(), [box, t] = had ? [msgSide.base.box, key && talkKept(key)] : await Promise.all([get(inboxUrl()).catch(() => null), key ? talkRead(key, msgSide.before) : null]); if (msgSide.at !== at) return '';
    if (!had) sideTake(box, asked); const list = chatList(box); msgSide.main = t ? talkOpens(t) : msgNone();
    ready = (was => () => { rowsSaid(document.querySelectorAll('#main .mside ul.chats > li'), msgSide.drawn || []); rowMark(); Object.assign(talk, { on: talk.t ? talk.t.key : '', drawn: '' }); if (was) was(); msgSide.shown = msgSide.main; sideWatch(); menuPaint(); if (had) { msgRedraw(); if (key) talkAgain(key, turn); } })(ready);
    return appHead('Messages', '', '<button type="button" class="btn small" data-chatnew>' + icon('plus') + '<span>' + Hx('SayNewMessage', "New {message}") + '</span></button>' + textNew(box))
      + '<div class="mcols' + (key ? ' open' : '') + (fold2('messages') ? ' f2' : '') + '"' + sideStyle('messages') + '>' + sideGrip('messages') + '<nav class="mside" aria-label="' + Hx('SayYourConversations', "Your {conversations}") + '">' + fold2Btn('messages') + list + '</nav><section class="mmain">'
      + msgSide.main + '</section></div>';
  };
  /* A conversation opened beside the list, or the open one again: its column is drawn, and nothing else. The list stays where it is and goes on being scrolled: the row of the open one is marked at once. One that was
     read on this page before stands there with the press, and is read again behind it; of any other stands who it is with and how it is marked, as its row says, and that the rest is loading. The open one stands until it is
     read again, where it was being read. A conversation chosen while another loads takes its place. Another tab changes the list, and closes the conversation. It gives false where the page has to be drawn whole: the
     list is not on it */
  function msgOpen(arg, mine, page) {
    const cols = document.querySelector('#main .mcols'); if (!ME || !cols || !cols.querySelector('.mside .inlist')) return false;
    const key = chatKey(arg), at = key ? chatHref(key) : '', before = beforeAt(), again = msgSide.at === at, same = again && msgSide.before === before, right = cols.querySelector('.mmain');
    msgSide.at = at; msgSide.before = before; drawnPage = page; document.title = W('Messages') + ' | ' + SITE.name;
    rowMark(); cols.classList.toggle('open', !!key);
    const other = !key && tabTo(); if (again || other || msgSide.sig !== inSig()) msgRedraw();      // (another tab, or its address says other filters: by the way back)
    if (!key) {                                                                  // the list alone: on a phone, where it was; asked for once more, or another tab of it, at its top
      talk.t = null; if (msgSide.shown !== msgNone()) talkInto(right, msgSide.main = msgNone());
      if (again || other) { cols.querySelector('.mside').scrollTop = 0; tabsInto(); } else if (!talkBox() && msgSide.y) window.scrollTo(0, msgSide.y);
      return true;
    }
    if (again && !same) chatState.bottom = true;                                 // what was said earlier, or the latest again: from its end too
    const had = !same && !before && talkKept(key);
    if (had) { talkInto(right, msgSide.main = talkOpens(had), had.key); if (ready) ready(); } else if (!same) talkSoon(right, key);
    return talkAgain(key, mine);
  }
  // the open conversation read again, and drawn where it differs. What could not be read leaves what stands there
  function talkAgain(key, mine) {
    return talkRead(key, msgSide.before).then(t => { const right = document.querySelector('#main .mcols .mmain'); if (mine !== turn || !right) return; msgSide.main = talkOpens(t); if (talk.t && talk.on === talk.t.key) talkDraw(); else talkInto(right, msgSide.main, talk.t ? talk.t.key : ''); if (ready) ready(); watchMore(); })
      .catch(e => { const right = document.querySelector('#main .mcols .mmain'); if (mine !== turn || !right) return; const says = [Tx('SayThatDidNotLoad', "That did not load"), Tx('SayTryAgainInAMoment60t2', "{}. Try again in a moment.", e.message)]; if (talk.t && talk.on === talk.t.key) toast(says.join('. ')); else talkInto(right, empty(...says)); });
  }
  // the column of the conversation drawn anew, with another one (`on`) or with none; the open one is drawn where it differs (talkDraw, 3541686.page.atonce.js)
  function talkInto(right, html, on = '') { right.innerHTML = msgSide.shown = html; Object.assign(talk, { on, drawn: '' }); }
  // Messages read again as Mench moves: the list keeps its place and what it has grown to, and the conversation beside
  // it is drawn again only where it now reads differently
  function msgPatch() {
    const cols = document.querySelector('#main .mcols'); if (!ME || !cols || !cols.querySelector('.mside .inlist')) return false;
    sideDraw(true); if (talk.t && talk.on === talk.t.key) talkDraw(); else if (msgSide.main !== msgSide.shown) talkInto(cols.querySelector('.mmain'), msgSide.main, talk.t ? talk.t.key : '');
    return true;
  }
  // (`shows`: the list, and the open conversation by the addresses it was read from)
  Object.assign(views.messages, { beside: msgOpen, patch: msgPatch, lays: true, shows: () => [inboxUrl(), ...((talk.t && talk.t.from) || [])] });      // asked by the page around it as it is drawn, and drawn again (page/inview.js, page/current.js); `lays`: what was changed here is laid over what it reads, and what somebody writes in stays theirs
