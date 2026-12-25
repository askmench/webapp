  /* ---------- messages ---------- */
  // The list of conversations, and how it is shown: it stays where it is while a conversation opens beside it, grows as it
  // is scrolled, and can be filtered by status, date, connection, property and kind, grouped, and picked from many at a
  // time. Arriving at Messages from anywhere else starts it afresh: pending, every source, newest first.
  const chatDraft = new Map(), chatState = { key: '', bottom: true, files: [], reply: null, requests: false,
    source: '', status: 'pending', date: '', from: '', to: '', kind: '', listing: '', group: '', mark: '', assignee: '', panel: false, pick: false, picked: new Set(), lastPick: '' };
  const chatAfresh = () => { Object.assign(chatState, { requests: false, source: '', status: 'pending', date: '', from: '', to: '', kind: '', listing: '', group: '', mark: '', assignee: '', panel: false, pick: false, lastPick: '' }); chatState.picked.clear(); };
  // each menu of the list: [what it sets, the entity on the ledger that names it], drawn in the order of that menu's followers
  const MSG_STATUS = [['waiting', 'MessagesWaiting'], ['pending', 'MessagesPending'], ['done', 'MessagesDone'], ['all', 'MessagesAll'], ['snoozed', 'MessagesSnoozed']];
  const MSG_SHOW = [['', 'MessagesShowEvery'], ['unread', 'MessagesShowUnread'], ['priority', 'MessagesShowPriority'], ['starred', 'MessagesShowStarred'], ['assigned', 'MessagesShowAssigned']];
  const MSG_DATES = [['', 'MessagesAnyTime'], ['today', 'MessagesToday'], ['yesterday', 'MessagesYesterday'], ['7', 'MessagesLast7Days'], ['30', 'MessagesLast30Days'], ['90', 'MessagesLast90Days'], ['between', 'MessagesBetweenDates']];
  const MSG_GROUPS = [['', 'MessagesNewestFirst'], ['date', 'MessagesByDate'], ['listing', 'MessagesByProperty'], ['source', 'MessagesByConnection'], ['kind', 'MessagesByKind'], ['state', 'MessagesByStatus']];
  const ymdOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // the days the date filter covers, in this reader's clock: [from, to], either one '' for no end
  function inRange() {
    const d = new Date(), back = k => ymdOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - k)), c = chatState.date;
    return c === 'today' ? [back(0), back(0)] : c === 'yesterday' ? [back(1), back(1)] : /^\d+$/.test(c) ? [back(Number(c) - 1), ''] : c === 'between' ? [chatState.from, chatState.to] : ['', ''];
  }
  const inSource = () => chatState.source && chatState.source !== 'dm' ? chatState.source : '';
  function inboxUrl(before, extra) {
    const [from, to] = inRange();
    return '/api/inbox?' + new URLSearchParams({ source: inSource(), state: chatState.status, from, to, kind: chatState.kind, listing: chatState.listing, group: chatState.group, mark: chatState.mark, assignee: chatState.assignee, tz: String(new Date().getTimezoneOffset()), ...(before ? { before } : {}), ...(extra || {}) });
  }
  const inFilters = () => (chatState.date ? 1 : 0) + (chatState.kind ? 1 : 0) + (chatState.listing ? 1 : 0) + (chatState.assignee ? 1 : 0);
  const inSig = () => JSON.stringify([chatState.source, chatState.status, inRange(), chatState.kind, chatState.listing, chatState.group, chatState.requests, chatState.mark, chatState.assignee]);
  // What the list holds, kept while Messages is open so that it can grow, be read again in place, and be drawn again with
  // boxes to pick from: the member's own chats and talk with AI apps (`own`), and the conversations their connections
  // brought in, page by page (`rows`, by hashtag, in the order they came).
  const msgSide = { sig: '', own: [], rows: new Map(), more: '', groups: [], box: null, list: null, main: '' };
  const people = list => list.map(u => esc(u.name || u.handle)).join(', ');
  const chatHref = key => urlOf('messages') + '/' + key.split('+').map(encodeURIComponent).join('+');
  // the page of a conversation, as the right column shows it
  // A conversation shown from its newest message. Beside the list, the page goes down only as far as the conversation's own
  // end, so the list beside it keeps its whole height under the head (a short conversation does not move the page at all);
  // on a phone, where the conversation is the page, to the page's end, above the bar at the bottom.
  const chatToEnd = () => { const right = document.querySelector('#main .mmain'), side = document.querySelector('#main .mside');
    if (!right || !side || getComputedStyle(side).display === 'none') return window.scrollTo(0, document.documentElement.scrollHeight);
    const over = right.getBoundingClientRect().bottom - window.innerHeight; if (over > 1) window.scrollBy(0, over); };
  const threadOf = key => /^ai:/i.test(key) ? aiThreadPage(key.slice(3)) : /^in:/i.test(key) ? inThreadPage(key.slice(3)) : chatPage(key);
  const msgNone = () => '<div class="mnone">' + icon('comment') + '<b>' + Hx('SayYourConversations', "Your {conversations}") + '</b><span class="dim">' + icon('lock') + ' ' + Hx('SayAMessageIsAnIntentLimitedWithToThePeopleInIt3ku7', "{A message} is {an intent} limited with {} to the people in its chat: only they can read it. {A conversation} with {an AI model} holds everything you asked it and everything it answered you.", '<code>;@</code>') + '</span></div>';
  // The left column: every conversation, the latest first. A chat is a set of members; a conversation with an AI app is
  // everything the member asked it and everything it answered them, private or public.
  // What a connection brought in sits in the same list: a conversation with a guest, an email thread, a review. Each is a
  // row with its source, its newest message, the property it is about and a button that says it is done.
  const inRow = (t, at, src) => { const href = chatHref('in:' + t.tag), last = t.last || {}, pick = chatState.pick, on = chatState.picked.has(t.tag);
    // what it is marked with: unread in bold with a dot, a flag for a priority, a star, when a snooze ends, who it is assigned to
    const marks = (t.priority ? '<i class="inm pri" title="' + esc(W('MessagesPriority')) + '">' + icon('flag') + '</i>' : '') + (t.starred ? '<i class="inm star" title="' + esc(W('MessagesStar')) + '">' + icon('star') + '</i>' : '')
      + (t.gone ? '<i class="inm" title="' + Hx('SayDeletedInItsApp', "Deleted in its {app}") + '">' + icon('trash') + '</i>' : '') + (t.snoozed ? '<i class="inm" title="' + esc(Tx('SaySnoozedUntil3mhs', "Snoozed until {}", whenSaid(t.snoozed))) + '">' + icon('clock') + '<small>' + esc(whenSaid(t.snoozed)) + '</small></i>' : '')
      + (t.assigned && t.assigned.name ? '<i class="inm who" title="' + esc(Tx('SayAssignedTo0ikz', "Assigned to {}", t.assigned.name)) + '">' + icon('user') + '<small>' + esc(t.assigned.name.split(' ')[0]) + '</small></i>' : '');
    return '<li class="inrow' + (pick ? ' picking' : '') + (on ? ' picked' : '') + (t.read === false ? ' unread' : '') + '" data-intag="' + esc(t.tag) + '">' + (pick ? '<label class="inpick"><input type="checkbox" data-inpick="' + esc(t.tag) + '"' + (on ? ' checked' : '') + ' aria-label="' + Hx('SayPick4m0c', "Pick {}", esc(t.title)) + '"></label>' : '')
      + '<a href="' + esc(href) + '"' + (at === href ? ' aria-current="page"' : '') + '><span class="chatav insrc" title="' + esc([t.title, src ? src.name : ''].filter(Boolean).join(' · ')) + '">' + coverIcon(src ? src.cover : '', t.kind === 'GuestReviews' ? 'heart' : 'comment') + '</span><span class="chatmid"><b>' + esc(t.title) + '</b><small>'
      + (last.way === 'out' ? icon('arrow-right') + ' ' : '') + esc((last.who ? last.who + ': ' : '') + (last.text || '')) + '</small>' + (t.listing && chatState.group !== 'listing' ? '<i class="inprop">' + esc(t.listing.name) + '</i>' : '') + (marks ? '<span class="inms">' + marks + '</span>' : '') + '</span><span class="dim chatwhen">' + (t.read === false ? '<i class="indot" aria-label="' + esc(Tx('SayUnread', "Unread")) + '"></i>' : '') + (t.time ? ago(t.time) : '') + '</span></a>'
      + (pick ? '' : t.done ? '<button type="button" class="indone on" data-indone="' + esc(t.tag) + '" data-on="0" title="' + Hx('SayMarkAsPending', "Mark as pending") + '" aria-label="' + Hx('SayMarkAsPending', "Mark as pending") + '">' + icon('clock-rotate-left') + '</button>'
        : '<button type="button" class="indone" data-indone="' + esc(t.tag) + '" data-on="1" title="' + Hx('SayMarkAsDone', "Mark as done") + '" aria-label="' + Hx('SayMarkAsDone', "Mark as done") + '">' + icon('check') + '</button>') + '</li>'; };
  // the button over a thread that says it is done, or pending again
  const inDoneBtn = (tag, isDone) => isDone ? '<button type="button" class="btn small line indoneb" data-indone="' + esc(tag) + '" data-on="0">' + icon('check') + '<span>' + Hx('SayDone', "Done") + '</span><small>' + Hx('SayMarkAsPending', "Mark as pending") + '</small></button>'
    : '<button type="button" class="btn small indoneb" data-indone="' + esc(tag) + '" data-on="1">' + icon('check') + '<span>' + Hx('SayMarkAsDone', "Mark as done") + '</span></button>';
  // what a group of the list is called
  function inGroupName(g, x) {
    if (g === 'date') { const k = x.key, w = { today: 'MessagesToday', yesterday: 'MessagesYesterday', week: 'MessagesLast7Days', month: 'MessagesLast30Days' }[k];
      if (w) return W(w); const m = /^(\d{4})-(\d\d)$/.exec(k); return m ? new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : k; }
    if (g === 'state') return W(x.key === 'done' ? 'MessagesDone' : x.key === 'snoozed' ? 'MessagesSnoozed' : 'MessagesPending');
    if (g === 'listing' && x.key === 'none') return Tx('SayAboutNoListing', "About no {listing}");
    return x.name || x.key;
  }
  // Read what the list holds afresh from the first page (a new list), or merge that page into what it holds (the same list
  // read again: the pages below it are kept, and what the first page covers is as the first page now says)
  function sideTake(list, box) {
    const sig = inSig(), same = msgSide.sig === sig;
    msgSide.list = list; msgSide.box = box;
    msgSide.own = list && list.chats ? [...list.chats.map(c => ({ c, time: c.last ? c.last.time : '' })), ...(list.ai || []).map(a => ({ a, time: a.last ? a.last.time : '' }))] : [];
    const page = box && box.threads ? box.threads : [];
    if (!same || !box || !box.more || !msgSide.rows.size) { msgSide.rows = new Map(page.map(t => [t.tag, t])); msgSide.more = box ? box.more || '' : ''; }
    else {
      // grouped lists are paged by place, so the pages below are only kept while nothing above them moved
      const floor = page.length ? Date.parse(page[page.length - 1].time) || 0 : 0, keep = [...msgSide.rows.values()].filter(t => !chatState.group && (Date.parse(t.time) || 0) < floor && !page.some(x => x.tag === t.tag));
      if (chatState.group && [...msgSide.rows.keys()].slice(0, page.length).join() !== page.map(t => t.tag).join()) { msgSide.rows = new Map(page.map(t => [t.tag, t])); msgSide.more = box.more; }
      else if (!chatState.group) { msgSide.rows = new Map([...page, ...keep].map(t => [t.tag, t])); if (!keep.length) msgSide.more = box.more; }
    }
    msgSide.groups = box && box.groups ? box.groups : [];
    if (!same) chatState.picked.clear();                                                  // what was picked was picked from another list
    msgSide.sig = sig;
  }
  // the rows of the list as it stands, in order, each group of a grouped list after its heading
  function sideRows(at) {
    const box = msgSide.box, r = msgSide.list, sources = (box && box.sources) || [], inbox = sources.length > 0, src = !inbox ? 'dm' : chatState.source === 'dm' || sources.some(x => x.handle === chatState.source) ? chatState.source : '', srcOf = new Map(sources.map(x => [x.handle, x]));
    const when = x => Date.parse(x.time) || 0, [from, to] = inRange(), lo = from ? new Date(from + 'T00:00').getTime() : -Infinity, hi = to ? new Date(to + 'T00:00').getTime() + 86400000 : Infinity, inDays = x => when(x) >= lo && when(x) < hi;
    // requests wait apart: chats begun by people the member does not follow, until accepted or answered
    const asks = msgSide.own.filter(x => x.c && x.c.request), showAsks = chatState.requests && asks.length > 0 && (src === 'dm' || src === '');
    const own = msgSide.own.filter(x => !(x.c && x.c.request)), theirs = src === 'dm' ? [] : [...msgSide.rows.values()].map(t => ({ t, time: t.time || '' }));
    // the member's own chats stand among the rest by time, down to where the pages read so far end, while the list is every
    // source, pending, with no filter and no group: the other choices are of conversations a connection brought in
    const plain = src === '' && chatState.status === 'pending' && !chatState.kind && !chatState.listing && !chatState.group;
    const floor = msgSide.more && theirs.length ? Math.min(...theirs.map(when)) : 0;
    let rows = showAsks ? asks : src === 'dm' ? own.filter(inDays) : plain ? [...theirs, ...own.filter(x => when(x) >= floor && inDays(x))] : theirs;
    if (chatState.group && !showAsks && src !== 'dm') { const rank = new Map(msgSide.groups.map((g, i) => [g.key, i])), gr = x => rank.has(x.t.group) ? rank.get(x.t.group) : 1e6; rows = rows.sort((x, y) => gr(x) - gr(y) || when(y) - when(x)); }
    else rows = rows.sort((x, y) => when(y) - when(x));
    const line = (href, av, many, name, last, group, ai) => '<li data-t="' + esc(String(last ? Date.parse(last.time) || 0 : 0)) + '"><a href="' + esc(href) + '"' + (at === href ? ' aria-current="page"' : '') + '><span class="chatav' + (many ? ' many' : '') + '">' + av + '</span><span class="chatmid"><b>' + name + (ai ? ' <i class="aitag">' + Hx('SayAI7ibg', "AI") + '</i>' : '') + '</b><small>'
      + (last ? (last.by === ME.handle ? Hx('SayYou0yqt', "You:") + ' ' : group ? '@' + esc(last.by) + ': ' : '') + esc((last.text || (last.files ? Tx('SayAPhotoOrAVideo', "A photo or a video") : '')).replace(/\s+/g, ' ').slice(0, 90)) : '') + '</small></span><span class="dim chatwhen">' + (last ? ago(last.time) : '') + '</span></a></li>';
    let was = null;
    const html = rows.map(x => {
      let head = '';
      if (chatState.group && x.t && x.t.group !== was) { was = x.t.group; const g = msgSide.groups.find(y => y.key === was) || { key: was, count: 0 };
        head = '<li class="ingroup" data-ing="' + esc(was) + '">' + (chatState.pick ? '<label class="inpick"><input type="checkbox" data-ingpick="' + esc(was) + '" aria-label="' + Hx('SayPickEveryConversationIn5oht', "Pick every {conversation} in {}", esc(inGroupName(chatState.group, g))) + '"></label>' : '') + '<span>' + esc(inGroupName(chatState.group, g)) + '</span><b>' + n(g.count) + '</b></li>'; }
      return head + (x.t ? inRow(x.t, at, srcOf.get(x.t.source))
        : x.a ? line(chatHref('ai:' + x.a.app.handle), avatar(x.a.app), false, esc(x.a.app.name), x.a.last, false, true)
        : (() => { const c = x.c, who = c.with.length ? c.with : [{ handle: ME.handle, name: ME.name }]; return line(chatHref(c.key), who.slice(0, 2).map(u => avatar(u)).join(''), who.length > 1, people(who), c.last, who.length > 1); })());
    }).join('');
    return { html, count: rows.length, src, inbox, showAsks, asks };
  }
  // the end of the list: read on as it comes into sight, or said to be the end
  const sideEnd = (src, showAsks) => msgSide.more && src !== 'dm' && !showAsks ? '<p class="chatolder" data-inmore="' + esc(msgSide.more) + '"><span class="pagespin" aria-hidden="true"></span><button type="button" class="btn line small">' + Hx('SayOlderConversations', "Older {conversations}") + '</button></p>' : '';
  // the list itself: its rows and its end, or what to do when it is empty
  function sideList(at) {
    const s = sideRows(at);
    return s.count ? '<ul class="chats">' + s.html + '</ul>' + sideEnd(s.src, s.showAsks)
      : s.src === 'dm' || !s.inbox ? empty(Tx('SayNoMessagesYet', "No {messages} yet"), Tx('SayPressNewMessageNameOnePersonOrSeveralAndWrit374e', "Press New {message}, name one person or several, and write. Only the people you name will read it."))
      : inFilters() ? empty(Tx('SayNoConversationMatches', "No {conversation} matches"), Tx('SayChangeOrClearTheFiltersAbove0njo', "Change or clear the filters above."))
      : msgSide.box && !msgSide.box.waiting && !(msgSide.box.pending || 0) && !(msgSide.box.done || 0) ? '<div class="empty"><b>' + Hx('SayNoConversationAboutAListingGenieIsOnFor1vxs', "No {conversation} about {a listing} {Genie} is on for") + '</b>' + Hx('SayOnlyTheConversationsAboutListingsGenieIsOnFo4le2', "Only the {conversations} about {listings} {Genie} is on for are listed here. Turn {Genie} on for {a listing} in {}.", '<a class="at" href="' + urlOf('listings') + '">' + esc(W('Listings')) + '</a>') + '</div>'
      : chatState.status === 'waiting' ? empty(Tx('SayNobodyWaitsForAReply', "Nobody waits for a reply"), Tx('SayAConversationIsHereWhileTheGuestHadTheLastWo3b7t', "{A conversation} is here while the {guest} had the last word in the last 7 days and nobody has answered it or marked it done."))
      : chatState.status === 'done' ? empty(Tx('SayNothingDoneYet', "Nothing done yet"), Tx('SayAConversationYouMarkAsDoneIsKeptHere5fzq', "{A conversation} you mark as done is kept here."))
      : empty(Tx('SayNothingIsPending', "Nothing is pending"), Tx('SayEveryConversationHereHasBeenMarkedAsDoneANew4f2f', "Every {conversation} here has been marked as done. A new {message} brings its {conversation} back."));
  }
  // Above the list: which source, which status, the filters and the grouping, and picking many at once
  function sideTools() {
    const box = msgSide.box, sources = (box && box.sources) || [], inbox = sources.length > 0, src = !inbox ? 'dm' : chatState.source === 'dm' || sources.some(x => x.handle === chatState.source) ? chatState.source : '';
    const asks = msgSide.own.filter(x => x.c && x.c.request), showAsks = chatState.requests && asks.length > 0 && (src === 'dm' || src === '');
    const asksBar = !asks.length || (src !== 'dm' && src !== '') ? '' : '<button type="button" class="chatasks" data-chatasks aria-pressed="' + !!showAsks + '">' + pic('MessageRequests', 'comment') + '<span>' + (showAsks ? Hx('SayBackToYourMessages', "Back to your {messages}") : esc(W('MessageRequests') || Tx('SayRequests', "Requests"))) + '</span>' + (showAsks ? '' : '<b>' + asks.length + '</b>') + '</button>';
    if (!inbox) return asksBar;
    const old = sources.filter(x => x.old > 0 && (src === '' || src === x.handle));
    const opt = (v, now, label) => '<option value="' + esc(v) + '"' + (v === now ? ' selected' : '') + '>' + label + '</option>';
    const count = { waiting: box.waits || 0, pending: box.pending || 0, done: box.done || 0, all: (box.pending || 0) + (box.done || 0), snoozed: box.snoozed || 0 }, f = inFilters(), mk = box.marks || {};
    const status = src === 'dm' ? '' : '<span class="inst" role="group" aria-label="' + esc(W('MessagesStatus')) + '">' + inOrder('MessagesStatus', MSG_STATUS, x => x[1]).map(([v, h]) => '<button type="button" data-instate="' + v + '" aria-pressed="' + (chatState.status === v) + '">' + esc(W(h)) + ' <b' + (count[v] >= 1e4 ? ' title="' + n(count[v]) + '">' + shortNum(count[v]) : '>' + n(count[v])) + '</b></button>').join('') + '</span>';
    const tools = src === 'dm' ? '' : '<div class="intools"><button type="button" class="btn line small" data-inpanel aria-expanded="' + !!chatState.panel + '">' + icon('filter') + '<span>' + Hx('SayFilters', "Filters") + '</span>' + (f ? '<b class="inbadge">' + f + '</b>' : '') + '</button>'
      // only unread, priority, starred or assigned
      + '<label class="ingroupby inshow">' + pic('MessagesShow', 'eye') + '<select class="field" data-inshow aria-label="' + esc(W('MessagesShow')) + '">' + inOrder('MessagesShow', MSG_SHOW, x => x[1]).map(([v, h]) => opt(v, chatState.mark, esc(W(h)) + (v && mk[v] !== undefined ? ' (' + n(mk[v]) + ')' : ''))).join('') + '</select></label>'
      + '<label class="ingroupby">' + pic('MessagesGroupBy', 'list-ul') + '<select class="field" data-ingroup aria-label="' + esc(W('MessagesGroupBy')) + '">' + inOrder('MessagesGroupBy', MSG_GROUPS, x => x[1]).map(([v, h]) => opt(v, chatState.group, esc(W(h)))).join('') + '</select></label>'
      + '<button type="button" class="btn line small" data-inpickmode aria-pressed="' + !!chatState.pick + '">' + icon('square-check') + '<span>' + Hx('SaySelect', "Select") + '</span></button></div>';
    const [from, to] = [chatState.from, chatState.to], lists = box.listings || [], kinds = box.kinds || [];
    const panel = src === 'dm' || !chatState.panel ? '' : '<div class="inpanel">'
      + '<label><span>' + esc(W('MessagesDates')) + '</span><select class="field" data-indate>' + inOrder('MessagesDates', MSG_DATES, x => x[1]).map(([v, h]) => opt(v, chatState.date, esc(W(h)))).join('') + '</select></label>'
      + (chatState.date === 'between' ? '<span class="inbetween"><input class="field" type="date" data-infrom value="' + esc(from) + '" aria-label="' + Hx('SayFrom', "From") + '"><input class="field" type="date" data-into value="' + esc(to) + '" aria-label="' + Hx('SayTo', "To") + '"></span>' : '')
      + '<label><span>' + esc(W('MessagesByProperty')) + '</span><select class="field" data-inlisting>' + opt('', chatState.listing, esc(menuSay('MessagesEvery', 'listing')))
        + lists.map(l => opt(l.handle, chatState.listing, (l.handle === 'none' ? Hx('SayAboutNoListing', "About no {listing}") : esc(l.name)) + ' (' + n(l.count) + ')')).join('') + '</select></label>'
      + '<label><span>' + esc(W('MessagesByKind')) + '</span><select class="field" data-inkind>' + opt('', chatState.kind, esc(menuSay('MessagesEvery', 'kind'))) + kinds.map(k => opt(k.kind, chatState.kind, esc(k.name) + ' (' + n(k.count) + ')')).join('') + '</select></label>'
      + ((box.assignees || []).length ? '<label><span>' + esc(W('MessagesAssignTo')) + '</span><select class="field" data-inassignee>' + opt('', chatState.assignee, esc(menuSay('MessagesEvery', 'assignee'))) + box.assignees.map(a => opt(a.handle, chatState.assignee, esc(a.name) + ' (' + n(a.count) + ')')).join('') + '</select></label>' : '')
      + (f ? '<button type="button" class="btn line small" data-inclear>' + Hx('SayClearTheFilters', "Clear the filters") + '</button>' : '') + '</div>';
    const said = f || chatState.group ? '<p class="hint inmatch">' + (box.matching === 1 ? Hx('Say1Conversation755y', "1 {conversation}") : Hx('SayConversations5hwy', "{} {conversations}", n(box.matching || 0))) + '</p>' : '';
    const picked = chatState.picked.size, pickBar = !chatState.pick || src === 'dm' ? '' : '<div class="inpickbar" role="toolbar" aria-label="' + esc(W('MessagesPicked')) + '"><b>' + (picked === 1 ? Hx('Say1Picked4kns', "1 picked") : Hx('SayPicked1c8t', "{} picked", n(picked))) + '</b>'
      + (box.matching > picked ? '<button type="button" class="btn line small" data-inpickall>' + Hx('SayPickAll55ma', "Pick all {}", n(box.matching)) + '</button>' : '')
      + (picked ? menuChoices('MessagesPicked').filter(e => (e.key !== 'done' || chatState.status !== 'done') && (e.key !== 'pending' || chatState.status !== 'pending')).map(e => e.key === 'snooze'
          ? '<label class="inmanysnooze">' + coverIcon(e.cover, 'clock') + '<select class="field" data-inmanysnooze aria-label="' + esc(e.name) + '"><option value="">' + esc(e.name) + '</option>' + inOrder('MessagesSnooze', IN_SNOOZE, x => x[0]).filter(x => x[1]).map(([h, hours]) => '<option value="' + hours + '">' + esc(W(h)) + '</option>').join('') + '</select></label>'
          : '<button type="button" class="btn small' + (e.key === 'done' ? '' : ' line') + '" ' + (e.key === 'done' ? 'data-inmark="1"' : e.key === 'pending' ? 'data-inmark="0"' : 'data-inmany="' + e.key + '"') + '>' + coverIcon(e.cover, 'check') + '<span>' + esc(e.name) + '</span></button>').join('')
        + '<button type="button" class="btn line small" data-inunpick>' + Hx('SayClear', "Clear") + '</button>' : '') + '</div>';
    return '<div class="inbar"><select class="field" data-insrc aria-label="' + Hx('SayShowTheConversationsOf', "Show the {conversations} of") + '">' + opt('', src, esc(menuSay('MessagesEvery', 'source')))
      // only the sources that brought in a conversation of this status, each with how many; the one chosen stays
      + sources.map(x => [x, chatState.status === 'done' || chatState.status === 'snoozed' ? x.done || 0 : chatState.status === 'all' ? (x.pending || 0) + (x.done || 0) : x.pending || 0]).filter(([x, k]) => k > 0 || x.handle === src)
        .map(([x, k]) => opt(x.handle, src, esc(x.name) + ' (' + n(k) + ')')).join('') + opt('dm', src, Hx('SayDirectMessages', "Direct {messages}")) + '</select>' + status + '</div>'
      + (box.waiting ? '<p class="hint inwait">' + icon('clock-rotate-left') + ' ' + Hx('SayReadingWhichListingsGenieIsOnForTheirConvers05uu', "Reading which {listings} {Genie} is on for: their {conversations} show here once it is read.") + '</p>' : '')
      + tools + panel + said + pickBar + asksBar
      + (old.length && chatState.status !== 'done' ? '<p class="hint inold">' + icon('clock-rotate-left') + ' ' + Hx('SayAreStillOneIntentEachAsTheyWereFirstBroughtI39tx', "{} are still one {intent} each, as they were first brought in. Press {[Update]} on the {connection} in {} and each becomes a thread here.", (old.map(x => Hx('SayOf0d97', "{} of {}", '<b>' + n(x.old) + '</b>', esc(x.name))).join(', ')), '<a class="u" href="' + urlOf('pms') + '">' + (esc(W('PMSImporter'))) + '</a>') + '</p>' : '');
  }
  // the whole left column's content: the form to start a chat, the tools, and the list
  function chatList(list, at, box) {
    const start = '<form class="chatnew" data-chatto hidden><label for="chatto">' + Hx('SayTo', "To") + '</label><input id="chatto" name="to" list="chattolist" autocomplete="off" placeholder="' + Hx('SayHandleAnotherForAGroup9rpu', "@{handle}, @another for a group") + '" aria-describedby="chattosay"><datalist id="chattolist"></datalist>'
      + '<button class="btn small">' + Hx('SayOpenTheChat', "Open the chat") + '</button><p class="dim" id="chattosay" aria-live="polite"></p></form>';
    if (!list || !list.chats) return start + empty(Tx('SayYourMessagesCouldNotBeRead', "Your {messages} could not be read"), Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    sideTake(list, box);
    return start + '<div class="intop">' + sideTools() + '</div><div class="inlist">' + sideList(at) + '</div>';
  }
  // The list drawn again where it stands, from what it holds: the row being read stays where it was in the column
  function sideDraw(tools, force) {      // force: the tools too, even where a box among them is being used (a choice was just made in it)
    const side = document.querySelector('#main .mside'), into = side && side.querySelector('.inlist'); if (!into) return;
    if (tools) { const h = side.querySelector('.intop'); if (h && (force || !h.contains(document.activeElement))) h.innerHTML = sideTools(); }
    let key = '', top = 0; const box = side.getBoundingClientRect();
    for (const li of into.querySelectorAll('li[data-intag], li[data-t]')) { const r = li.getBoundingClientRect(); if (r.bottom > box.top + 4) { key = li.dataset.intag || (li.querySelector('a') || {}).getAttribute && li.querySelector('a').getAttribute('href'); top = r.top; break; } }
    into.innerHTML = sideList(msgSide.at);
    if (key) { const now = [...into.querySelectorAll('li[data-intag], li[data-t]')].find(li => (li.dataset.intag || li.querySelector('a').getAttribute('href')) === key); if (now) side.scrollTop += now.getBoundingClientRect().top - top; }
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
  // A thread a connection brought in: what it is about, then every message in the order they were sent. What came from the
  // other side stands on the left, what our side sent on the right, a note of the team's between them. The words are shown
  // as they were written and name nobody: an @ a guest typed is not a reference.
  // Messages: direct and group chats. A chat is the intents limited with ;@ to the same members; a message is one of them,
  // read by its members alone. /messages lists the chats; /messages/Ana+Bo is the chat with @Ana and @Bo.
  views.messages = async arg => {
    document.title = W('Messages') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    // two columns, as Tasks: every conversation on the left, the open one beside it (on a phone, one or the other). Opening
    // another conversation draws only the right column again (msgOpen): the list stays as it is, where it is.
    const key = arg ? decodeURIComponent(arg) : '', at = key ? chatHref(key) : '';
    if (!String(drawnPage || '').startsWith('messages/')) { chatAfresh(); msgSide.sig = ''; const want = new URLSearchParams(location.search).get('status'); if (MSG_STATUS.some(x => x[0] === want)) chatState.status = want; }      // arriving: pending, every source, newest first; or as the address asks (Today: ?status=waiting)
    // what the member's connections brought in is asked for too: one inbox for every source
    const [list, box, main] = await Promise.all([get('/api/messages'), get(inboxUrl()).catch(() => null), key ? threadOf(key) : Promise.resolve('')]);
    msgSide.at = at; msgSide.main = main || msgNone();
    ready = (was => () => { if (was) was(); msgSide.shown = msgSide.main; sideWatch(); })(ready);
    return appHead('Messages', (box && (box.sources || []).some(x => x.lines === 'twilio') ? '<button type="button" class="btn small line" data-innewtext>' + pic('PMSNewThread', 'comment') + '<span>' + esc(W('PMSNewThread')) + '</span></button>' : '') + '<button type="button" class="btn small" data-chatnew>' + Hx('SayNewMessage', "New {message}") + '</button>')
      + '<div class="mcols' + (key ? ' open' : '') + (fold2('messages') ? ' f2' : '') + '"' + sideStyle('messages') + '>' + sideGrip('messages') + '<nav class="mside" aria-label="' + Hx('SayYourConversations', "Your {conversations}") + '">' + fold2Btn('messages') + chatList(list, at, box) + '</nav><section class="mmain">'
      + msgSide.main + '</section></div>';
  };
