  // https://mench.com/@44403 New
  /* ---------- writing in a window over the page ----------
     A new intent, a reply and a change to an intent are all written in a window that opens over the page the reader is on,
     and closes back onto it: the page underneath is not left. The composer has no address of its own. */
  const replyMark = (as = draft.as) => { const mark = ((word(as || 'PublicReply') || {}).cover || '').trim(); return /^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : as ? '!#' : '+#'; };      // as: 'CommunityNotes', an intent that says another is not right
  // What a reply is called: Mench's name for it, Public Reply, where everyone will read it; a reply to a limited intent is kept to
  // that intent's readers (readers.js), so it is not called public
  const replyWord = limited => limited ? Tx('SayReply', "{Reply}") : W('PublicReply');
  const replyIs = () => draft.as ? W(draft.as) : replyWord(!draft.pub && (draft.keep === undefined ? !!draft.lim : !!draft.keep));
  /* Who can read an intent is said by a button of the bar, and its menu is one choice (a reply starts with the readers of the intent
     it answers, and the last choice follows its member to every device).
       Public               no limit on the intent: everyone reads it. What a new intent is
       Public, for a space   @Space on a line of its own, one or more of them: everyone reads it, and it is theirs
       Just me              ;@ and the writer's own handle, which limits the intent to its author
       spaces, one or more   ;@ and the space's handle, a line each: the intent is theirs, and is read by whoever opens one of
                            them, by the people of the spaces under them, and on a site's space by everyone who signed up there
       only those spaces     @OnlyThisSpace beside them: it goes no further than who opens them (spaces.js)
       the intent's readers   in a reply to a limited intent alone: the limits of that intent (readers.js), which the reply starts with
     Choosing one takes out the others; a space's box adds it to the ones chosen. How many people that is stands on the button,
     and who they are in a line under the bar (whoReach). A limit the writer typed themselves (another person named with ;@, an
     intent that limits) is not the button's to take out quietly: the button then names it, or says Limited, and Public asks first.
     What limits an intent is found by the preview of its words, as the server reads them (lockSeen). */
  const privLine = () => ';@' + (ME ? ME.handle : '');
  const privOn = text => !!ME && String(text || '').split('\n').some(l => l.trim().toLowerCase() === privLine().toLowerCase());
  let lockSeen = [];                                        // the limits the last preview found: { mark, type, name }
  const limitIn = (text, mark) => new RegExp('(^|[\\s(\\[{"\'])' + mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])', 'i').test(text);
  const lineIs = (text, line) => String(text || '').split('\n').some(l => l.trim().toLowerCase() === line.toLowerCase());
  const markOfLine = line => (/^\S+/.exec(line) || [''])[0];      // (a limit may carry a value after its name)
  const onlyLine = () => '@' + H('OnlyThisTeam');
  // what a choice of the menu writes in the intent, a line each: 'me'; '+@Space', public, for it; '@Space', kept to it; several of one kind with a blank between; and ' !' where it goes no further than the ones it is kept to
  const whoLinesOf = to => to === 'me' ? [privLine()] : to[0] === '+' ? to.split(' ').map(x => x.slice(1)) : to[0] === '@' ? to.split(' ').map(x => x === '!' ? onlyLine() : ';' + x) : [];
  // the lines the first words will carry (whoDue): for a new intent what its writer chose last, for a reply the readers of the intent it answers
  const whoLines = () => draft.edit ? [] : draft.reply ? (draft.keep && !draft.pub && !draft.kept ? draft.keep.lines : []) : draft.who ? whoLinesOf(draft.who) : [];
  // who reads the intent as its words now stand: { mine, ps: [the member's spaces it is kept to], only: no further than those, pub: [their spaces it is public for], others: [limits typed by hand, or the ones of the intent a reply answers] }
  function whoOf(text) {
    let seen = lockSeen, t = String(text || '');
    if (!t.trim() && whoLines().length) { t = whoLines().join('\n'); seen = draft.keep ? draft.keep.lines.map((l, i) => ({ mark: markOfLine(l), type: '', name: draft.keep.names[i] })) : []; }      // nothing written yet: the first words carry these
    const me = privLine().toLowerCase(), mine = !!ME && limitIn(t, privLine()), list = mySpaces.list || [], ps = list.filter(w => limitIn(t, ';@' + w.handle)), own = new Set([me, ...ps.map(w => (';@' + w.handle).toLowerCase())]);
    return { mine, ps, only: ps.length > 0 && (limitIn(t, onlyLine()) || (!!draft.reply && !!draft.keep && draft.keep.stop === onlyLine())), pub: list.filter(w => lineIs(t, '@' + w.handle)), others: seen.filter(x => !own.has(x.mark.toLowerCase()) && limitIn(t, x.mark)) };
  }
  const whoKeeps = w => { const marks = [...w.ps.map(x => ';@' + x.handle), ...w.others.map(x => x.mark), ...(w.mine ? [privLine()] : [])].map(m => m.toLowerCase()); return !!draft.keep && !draft.pub && draft.keep.lines.every(l => marks.includes(markOfLine(l).toLowerCase())); };      // a reply's readers are, among others, those of the intent it answers
  const whoPub = w => w.others.length || w.ps.length || w.mine ? [] : w.pub;      // the spaces it is for, while everyone can read it
  const whoList = xs => xs.length < 2 ? xs[0] || '' : Tx('SayAnd8uyy', "{} and {}", xs.slice(0, -1).join(', '), xs[xs.length - 1]);
  const whoMarks = w => whoList(w.others.map(x => x.name && x.mark.startsWith(';@') ? x.name : x.mark + (x.type ? ' (' + x.type + ')' : '')));
  const whoNames = w => [...w.ps.map(x => x.name || x.handle), ...w.others.map(x => x.name || x.mark.slice(2))];
  const whoWord = w => w.others.length ? (w.others.every(x => x.mark.startsWith(';@')) ? whoNames(w).join(', ') : Tx('SayLimited', "Limited")) : w.ps.length ? whoNames(w).join(', ') : w.mine ? W('NewNoteJustMe')
    : W('NewNotePublic') + (w.pub.length ? ' · ' + w.pub.map(x => x.name || x.handle).join(', ') : '');
  const whoSays = w => w.others.length ? Tx('SayWhoCanReadThisIntentYouAdministratorsAndWhoe3hgo', "Who can read this {intent}: you, {administrators} and whoever {} names", whoMarks({ others: [...w.ps.map(x => ({ mark: ';@' + x.handle, name: x.name })), ...w.others] }))
    : w.ps.length ? (reachOf(w) ? reachSay(w.ps, reachOf(w)) : Tx('SayWhoCanReadThisIntentTheMembersOf4h13', "Who can read this {intent}: the {members} of {}", whoList(whoNames(w)))) : w.mine ? Tx('SayWhoCanReadThisIntentOnlyYouAndAdministrators5mcn', "Who can read this {intent}: only you and {administrators}")
    : w.pub.length ? Tx('SayWhoCanReadThisIntentEveryoneItBelongsTo4849', "Who can read this {intent}: everyone. It belongs to {}", whoList(w.pub.map(x => x.name || x.handle))) : Tx('SayWhoCanReadThisIntentEveryone2u48', "Who can read this {intent}: everyone");
  /* Who can open an intent kept to these spaces, counted (GET /api/spaces?reads=1 gives it for each space, /api/spaces/reach for several):
     placed in one of them (`in`), in a space above, in a space under, signed up on its site, or administering the whole one. The number is of everyone who can
     read the intent, so it can be higher than the one Spaces shows. The line that says who they are stands out where most of them
     are in none of the spaces that were chosen: that is when an intent reaches further than its writer may think. */
  const reachHeld = new Map();
  // known of one space; asked of the server for several, once, and `then` is called when it is there
  function reachFor(ps, only, then) {
    const one = ps.length === 1 && ps[0].reach, key = ps.map(x => x.handle.toLowerCase()).sort().join(',') + (only ? '!' : '');
    if (one) return only ? { n: one.in + one.above + one.site, in: one.in, above: one.above, under: 0, signed: 0, site: one.site } : one;
    if (ps.length && !reachHeld.has(key)) { reachHeld.set(key, null); ask('/api/spaces/reach?to=' + encodeURIComponent(ps.map(x => x.handle).join(',')) + (only ? '&only=1' : '')).then(a => { if (a && a.ok) reachHeld.set(key, a); else reachHeld.delete(key); then(); }); }
    return reachHeld.get(key) || null; }
  // a reply that says the readers of the intent it answers, each of them and nobody else: the server counted them (readers.js, count)
  const whoAs = w => !!draft.reply && !!draft.keep && !draft.pub && draft.keep.lines.length === w.ps.length + w.others.length + (w.mine ? 1 : 0) && whoKeeps(w);
  const reachOf = w => { const far = !!draft.reply && !!draft.keep && !!draft.keep.stop && draft.keep.stop !== onlyLine();      // (no further than who runs the space)
    return w.ps.length && !w.others.length && !far ? reachFor(w.ps, w.only, () => { const ta = $('ta'); if (ta) lockSync(ta.value); }) : whoAs(w) && draft.keep.n ? { n: draft.keep.n } : null; };
  const reachParts = (r, name) => whoList([r.in && (name ? Tx('SayIn8hig', "{} in {}", n(r.in), name) : Tx('SayInTheseSpaces85qn', "{} in these {spaces}", n(r.in))),
    r.under && (r.under === 1 ? Tx('Say1InASpaceUnder89ti', "1 in {a space} under") : Tx('SayInSpacesUnder3uzr', "{} in {spaces} under", n(r.under))), r.above && (r.above === 1 ? Tx('Say1InASpaceAbove97wh', "1 in {a space} above") : Tx('SayInSpacesAbove2mvy', "{} in {spaces} above", n(r.above))),
    r.signed && Tx('SayWhoSignedUpThere6j7g', "{} who signed up there", n(r.signed)), r.site && (r.site === 1 ? Tx('Say1WhoAdministersTheSite3s5s', "1 who administers the {site}") : Tx('SayWhoAdministerTheSite52n4', "{} who administer the {site}", n(r.site)))].filter(Boolean));
  function reachSay(ps, r) {
    const name = ps.length === 1 ? ps[0].name || ps[0].handle : '';
    if (r.n < 2) return Tx('SayOnlyYouCanReadThis', "Only you can read this");
    if (r.in === undefined) return Tx('SayPeopleCanReadIt5khz', "{} people can read it", n(r.n));
    if (r.n === r.in) return name ? Tx('SayPeopleCanReadItAllIn71kc', "{} people can read it, all in {}", n(r.n), name) : Tx('SayPeopleCanReadItAllInTheseSpaces91su', "{} people can read it, all in these {spaces}", n(r.n));
    return Tx('SayPeopleCanReadIt9sa4', "{} people can read it: {}", n(r.n), reachParts(r, name)); }
  // the number on the button, and the line under the bar with what keeps the intent to the spaces themselves
  function whoReach(w) {
    const num = $('wwhon'), el = $('wreach'); if (!num || !el) return; const r = reachOf(w);
    num.textContent = r ? '· ' + n(r.n) : '';
    const further = r && (r.under || r.signed || w.only) && !(draft.reply && draft.keep && draft.keep.stop), html = !r ? '' : '<span>' + esc(reachSay(w.ps, r)) + '</span>' + (further ? '<button type="button" class="pfchip' + (w.only ? ' on' : '') + '" data-whoonly aria-pressed="' + w.only + '">' + (w.only ? icon('check') : '') + (w.ps.length > 1 ? Hx('SayOnlyTheseSpaces', "Only these {spaces}") : esc(W('OnlyThisTeam'))) + '</button>' : '');
    if (el.wsHtml !== html) { el.wsHtml = html; el.innerHTML = html; } el.hidden = !html; el.classList.toggle('much', !!r && r.n > 2 && r.n - r.in > r.in);
  }
  /* What was chosen for the last new intent is where the next one starts. It is a link of the member's on Mench, so it
     is there on every device (apps/44403.js), and comes with who they are.
       applied    to a new intent only. The button says it as the window opens, and the line is written under the first words
                  they type (whoDue): an empty intent holds no line of its own, so closing it asks nothing
       a space they have left is not applied, and is forgotten */
  const whoKept = () => { if (!ME) return '';
    try { const k = 'mench.who.' + ME.id, was = localStorage.getItem(k); if (was) { localStorage.removeItem(k); if (!ME.writes) whoKeep(was); } } catch (e) { /* a browser that keeps nothing */ }      // what this browser alone still keeps: carried over once
    return /^(me|\+@[A-Za-z0-9_]{1,80}( \+@[A-Za-z0-9_]{1,80})*|@[A-Za-z0-9_]{1,80}( @[A-Za-z0-9_]{1,80})*( !)?)$/.test(ME.writes || '') ? ME.writes : ''; };
  const whoKeep = to => { const v = to === 'public' ? '' : to; if (!ME || (ME.writes || '') === v) return; ME.writes = v; post('/api/new', { who: v }).catch(() => {}); };
  const whoFresh = () => !draft.edit && !draft.reply;
  function whoDue() {
    const ta = $('ta'), lines = whoLines(); if (!ta || !lines.length || !ta.value.trim()) return;
    if (!draft.reply && draft.who !== 'me') {                 // spaces of theirs: once their spaces are read (composer), and only the ones they are still in
      if (!mySpaces.list) return;
      const still = draft.who.split(' ').filter(x => x === '!' || mySpaces.list.some(w => '@' + w.handle.toLowerCase() === x.replace(/^\+/, '').toLowerCase())), to = still.some(x => x !== '!') ? still.join(' ') : '';
      if (to !== draft.who) { draft.who = to; whoKeep(to); return to ? whoDue() : undefined; }
    }
    draft.who = ''; if (draft.reply) draft.kept = true;
    if (lockSeen.some(x => limitIn(ta.value, x.mark)) || limitIn(ta.value, privLine())) return;      // it says who reads it already
    const add = lines.filter(l => !lineIs(ta.value, l) && !limitIn(ta.value, markOfLine(l))); if (!add.length) return;
    const a = ta.selectionStart, b = ta.selectionEnd;
    ta.value = ta.value + '\n' + add.join('\n'); ta.setSelectionRange(a, b);      // under the words, the caret where it was
    draft.text = ta.value; grow(ta); planSoon();
  }
  // the button as the words now stand; true while the intent carries any limit
  function lockSync(text) {
    const w = whoOf(text), on = w.mine || w.ps.length > 0 || w.others.length > 0, l = $('wwhol'), b = l && l.closest('button'), wait = !!draft.reply && draft.keep === undefined;
    if (l) { const word = wait ? '…' : whoWord(w); if (l.textContent !== word) l.textContent = word; b.classList.toggle('has', on || w.pub.length > 0); b.title = whoSays(w); }
    whoReach(wait ? { ...w, ps: [] } : w); whoTicks(w);
    if (draft.reply && !draft.as) {                           // and what the window calls the reply: public, or not
      const word = replyIs(), ta = $('ta'), pub = $('pub'), was = [replyWord(true), replyWord(false)];
      document.querySelectorAll('#wr [data-reword]').forEach(x => { if (x.textContent !== word) x.textContent = word; });
      if (ta && ta.placeholder !== word) ta.placeholder = word;
      if (pub && pub.textContent !== word && was.includes(pub.textContent)) pub.textContent = word;
    }
    return on;
  }
  // A reply to a limited intent is made public only once its writer has said so: true when they have
  const replyOpen = async () => draft.pub || !draft.reply || !draft.keep || (draft.pub = await sure(Tx('SayMakeYourReplyPublic2o8f', "Make your {reply} public?"), Tx('SayMakeItPublic', "Make it public"), Tx('SayTheIntentItAnswersCanBeReadByOnlyEveryoneWil6rtu', "The {intent} it answers can be read by {} only. Everyone will be able to read your {reply}.", whoList(draft.keep.names))));
  // One chosen in the button's menu: 'public', 'me', spaces by their handles ('@Handle', '@Handle @Other !'), spaces a public intent is for ('+@Handle +@Other'), or 'keep', the
  // readers of the intent a reply answers. `stay`: chosen by a box of the menu, which stays open, so the caret is left where it is
  async function whoPick(to, stay) {
    const ta = $('ta'); if (!ta) return;
    const w = whoOf(ta.value), fresh = whoFresh(), keep = to === 'keep' ? (draft.keep ? draft.keep.lines : []) : whoLinesOf(to), open = to === 'public' || to[0] === '+';
    if (open && draft.reply && draft.keep) { if (!(await replyOpen()) || !$('ta')) return; }
    else if (open && w.others.length) {                       // limits the writer typed: asked first, each named
      const ok = await sure(Tx('SayMakeThisPublic95ol', "Make this public?"), Tx('SayRemoveAndMakePublic', "Remove and make public"), Tx('SayToBePublicTheOtherLimitsOnThisIntentHaveToBe9tj7', "To be public, the other limits on this {intent} have to be removed: {}. Everyone will then be able to read it.", whoMarks(w)));
      if (!ok || !$('ta')) return;
    }
    if (!open) draft.pub = false;
    if (fresh) whoKeep(to);                                   // where their next new intent starts
    if (!ta.value.trim() && (fresh || to === 'keep' || to === 'public')) { draft.who = fresh && to !== 'public' ? to : ''; draft.kept = false; lockSync(''); if (!stay) ta.focus(); return; }      // nothing written yet: the first words carry it
    draft.who = ''; draft.kept = true;
    // what leaves the words: the writer's own limit, their spaces', and where everyone or the intent's readers are chosen every other limit too; and a space the intent was public for
    const out = [privLine(), ...(mySpaces.list || []).map(x => ';@' + x.handle), ...(open || to === 'keep' || draft.keep ? w.others.map(x => x.mark) : [])].filter(m => !keep.some(k => markOfLine(k).toLowerCase() === m.toLowerCase()));
    const low = new Set(out.map(m => m.toLowerCase())), spaces = new Set([onlyLine().toLowerCase(), ...(mySpaces.list || []).map(x => '@' + x.handle.toLowerCase())]), inLine = out.map(m => new RegExp('(^|[\\s(\\[{"\'])' + m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])[ \\t]?', 'gi'));
    let text = ta.value.split('\n').filter(l => { const ws = l.trim().toLowerCase().split(/\s+/).filter(Boolean); return !ws.length || !(ws.every(x => low.has(x)) || (ws.length === 1 && spaces.has(ws[0]) && !keep.some(k => k.toLowerCase() === ws[0]))); })      // a line that is only such limits, or only a space of theirs, goes whole
      .map(l => inLine.reduce((a, re) => a.replace(re, '$1'), l)).join('\n').replace(/\n+$/, '');                                                                       // one inside a line leaves the line
    for (const k of keep) if (k[0] === '@' ? !lineIs(text, k) : !limitIn(text, markOfLine(k))) text = text.replace(/\s+$/, '') + (text.trim() ? '\n' : '') + k;
    if (text === ta.value) return lockSync(text);
    ta.value = text;
    draft.text = ta.value; grow(ta); planSoon(); lockSync(ta.value); clearTimeout(sg.timer); closeSug(); if (ta.form.dataset.named === '1') { const f = ta.form, box = $('tag'); f.dataset.named = ''; $('naming').hidden = true; if (box.value === f.dataset.auto) { box.value = ''; draft.hashtag = ''; } const p = $('pub'); p.textContent = pubWord(); p.disabled = false; } if (!stay) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }      // not an input event: no list of names opens over the bar
    aiSync();                                                // what the buttons of the bar say follows, as after any change of the words
  }
  document.addEventListener('input', e => { if (e.target.id === 'ta') { whoDue(); lockSync(e.target.value); } });
  // the spaces chosen, as a word whoPick takes: with one more or one less, and kept to those spaces alone or not; `pub`: the ones a public intent is for
  const whoSaid = (hs, only, pub) => hs.length ? hs.map(h => (pub ? '+@' : '@') + h).join(' ') + (only ? ' !' : '') : pub ? 'public' : 'me';      // (the last one taken out of the ones it is kept to leaves the intent its writer's, never open to everyone)
  document.addEventListener('click', e => {
    const add = e.target.closest && e.target.closest('#wdrop [data-whoadd]'), only = e.target.closest && e.target.closest('[data-whoonly]'), ta = $('ta'); if ((!add && !only) || !ta) return;
    e.preventDefault(); const w = whoOf(ta.value); if (only) return whoPick(whoSaid(w.ps.map(x => x.handle), !w.only), true);
    const pub = add.dataset.whoadd[0] === '+', h = add.dataset.whoadd.replace('+', ''), hs = (pub ? whoPub(w) : w.ps).map(x => x.handle), rest = hs.filter(x => x.toLowerCase() !== h.toLowerCase());
    whoPick(whoSaid(rest.length < hs.length ? rest : [...hs, h], w.only && !pub, pub), true); });
  const fullText = text => draft.reply ? String(text).replace(/\s+$/, '') + '\n' + replyMark() + draft.reply : text;      // a reply is an intent that names the intent it answers
  function composeForm() {
    // (the line break right after <textarea> is dropped by every HTML parser, so the words' own first line, empty where New
    // opens with the title still to write above a reference, comes after it)
    return '<form class="write" data-write novalidate><div class="compose">' + avatar(ME) + '<div>'
      + (draft.reply ? '<p class="reto">' + icon('comment') + ' <span data-reword>' + esc(replyIs()) + '</span> <a class="tag" href="/' + esc(draft.reply) + '">#' + esc(draft.reply) + '</a></p><div class="rewho" id="rewho" hidden></div>' : '')      // (#rewho: which AI answers it, writing.js hearsSync)
      + '<div class="ta"><textarea id="ta" name="text" rows="4" maxlength="' + longest('intent') + '" placeholder="' + (draft.as ? Hx('SayWhatIsRight', "What is right") : draft.reply ? esc(replyIs()) : Hx('SayWhatDoYouWantToShare6ryh', "What do you want to share?")) + '" aria-label="' + Hx('SayText', "Text") + '" aria-autocomplete="list" aria-controls="sug">\n' + esc(draft.text) + '</textarea><ul class="sug" id="sug" role="listbox" aria-label="' + Hx('SaySuggestions', "Suggestions") + '" hidden></ul></div>'
      + (draft.edit ? tagLine() : '')
      + '<div class="pollin" id="pollin">' + pollIn() + '</div>'
      + '<div class="upbar" id="upbar" role="status" aria-live="polite" hidden></div><div class="uppre" id="uppre"></div>'
      // (#wsets: where a form's settings, and how an AI answers, wait until the list of references names it; then they stand inside its line, writing.js setsSync)
      + '<div class="plan" id="plan" aria-live="polite"></div><div class="wshold" id="wsets" hidden></div><p class="err" data-msg role="alert"></p>'
      + '<div class="row">'
      // The bar: a plus that holds what is added to an intent (an upload, the lock, a link to an entity, a link to an intent, an emoji),
      // then the replies the intent asks for, then its space (writing.js, barBtns).
      // The file chooser of an upload stays here, unseen: the Upload line of the plus menu opens it.
      + (SITE.uploads ? '<input type="file" id="upfile" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/webm" multiple hidden>' : '')
      + barBtns()
      + '<button class="btn" id="pub">' + (draft.edit ? Hx('SaySave', "Save") : draft.reply && !draft.as ? esc(replyIs()) : Hx('SayPublish', "Publish")) + '</button></div>'
      + '<div class="wdrop" id="wdrop" role="menu" hidden></div>'      // under the bar: the menu that is open
      + '<p class="wreach" id="wreach" aria-live="polite" hidden></p>'      // and who can read the intent, where it is kept to spaces (whoReach)
      // a new intent is named when it is done: its hashtag comes up under this row at the first press of Publish, and what its writer's AI suggests for it
      + (draft.edit ? '<div class="naming" id="naming" hidden><div class="refs" id="refs"></div></div>' : '<div class="naming" id="naming" hidden>' + tagLine() + '<div class="tagai" id="tagai" aria-live="polite"></div><div class="refs" id="refs"></div></div>')      // an edit is read for the entities it names too (readEdit)
      + '<div class="emo" id="emo" hidden></div><div class="emo" id="gif" hidden></div></div></div></form>';
  }
  // A poll's options, under the question: two to ten, one answer or several
  const pollIn = () => !draft.poll ? '' : '<fieldset class="pollset"><legend>' + coverIcon(choiceForm(draft.poll.multi).cover, 'list-check') + ' ' + esc(choiceForm(draft.poll.multi).name) + '</legend>'
    + '<p class="hint polhint">' + Hx('SayTheAnswersToPickAmongTypeWordsForANewAnswerW3mpw', "The answers to pick among. Type words for a new answer, which becomes {an intent} of its own, or the #{hashtag} of {an intent} that exists.") + '</p>'
    + draft.poll.options.map((o, i) => '<div class="popt"><input data-popt="' + i + '" maxlength="120" value="' + esc(o) + '" placeholder="' + Hx('SayAnswer1jfi', "Answer {}", (i + 1)) + '" aria-label="' + Hx('SayAnswer1jfi', "Answer {}", (i + 1)) + '" autocomplete="off">'
      + (draft.poll.options.length > 1 ? '<button type="button" class="ins" data-pdrop="' + i + '" aria-label="' + Hx('SayRemoveAnswer9jfj', "Remove answer {}", (i + 1)) + '">' + icon('times') + '</button>' : '') + '</div>').join('')
    + '<div class="pollrow">' + (draft.poll.options.length < 20 ? '<button type="button" class="linkish" data-padd>' + icon('plus') + ' ' + Hx('SayAddAnAnswer', "Add an answer") + '</button>' : '<span></span>') + '</div></fieldset>';
  const redrawIns = () => { const b = $('pollin'); if (b) b.innerHTML = pollIn(); };
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset && t.dataset.popt !== undefined && draft.poll) draft.poll.options[Number(t.dataset.popt)] = t.value;
    else if (t.dataset && t.dataset.pmulti !== undefined && draft.poll) draft.poll.multi = t.checked;
  });
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.pmulti !== undefined && draft.poll) draft.poll.multi = e.target.checked; });
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-padd], [data-pdrop]');
    if (!b || !b.closest('[data-write]')) return;
    e.preventDefault();
    if (b.matches('[data-padd]') && draft.poll) { draft.poll.options.push(''); redrawIns(); const all = document.querySelectorAll('[data-popt]'); all[all.length - 1].focus(); }
    else if (b.matches('[data-pdrop]') && draft.poll) { draft.poll.options.splice(Number(b.dataset.pdrop), 1); redrawIns(); }
  });
  // what an empty box for the hashtag says it will be: one with a limit on it is named at random, so that its name tells nothing of it
  const tagNone = shut => shut ? Tx('SayMadeAtRandom0p0c', "made at random") : Tx('SayChosenFromYourFirstLine0o38', "chosen from your first line");
  const tagLine = () => '<label class="tagin"><span>#</span><input id="tag" name="hashtag" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + Hx('SayHashtag', "{Hashtag}") + '" value="' + esc(draft.hashtag) + '" placeholder="' + esc(tagNone(false)) + '"></label><p class="tagsay" id="tagsay" role="status" aria-live="polite"></p>';
  const pubWord = () => draft.edit ? Tx('SaySave', "Save") : draft.reply && !draft.as ? replyIs() : Tx('SayPublish', "Publish");
  // the hashtag in the box, checked against every hashtag on Mench while it is typed
  let tagWait = 0, tagTurn = 0;
  function tagCheck(now) {
    const box = $('tag'), out = $('tagsay'), btn = $('pub'); if (!box || !out) return;
    const v = box.value.trim(), mine = ++tagTurn, named = !draft.edit && (box.form.dataset.named === '1');
    clearTimeout(tagWait); out.className = 'tagsay';
    if (btn && named) btn.textContent = pubWord() + (v ? ' #' + v : '');
    if (!v || (draft.edit && v.toLowerCase() === (draft.tag || '').toLowerCase())) { out.textContent = !v && named && !box.form.dataset.shut ? Tx('SayLeftEmptyTheHashtagIsMadeFromYourWords5mb9', "Left empty, the {hashtag} is made from your words.") : ''; if (btn) btn.disabled = false; return; }
    tagWait = setTimeout(async () => {
      let r = null; try { r = await get('/api/names?kind=intents&q=' + encodeURIComponent(v)); } catch (e) { return; }
      if (mine !== tagTurn || !r || !$('tagsay')) return;
      const bad = !r.valid || !!r.intents.taken;
      out.className = 'tagsay ' + (bad ? 'no' : 'yes');
      out.textContent = !r.valid ? r.why : r.intents.taken ? Tx('SayIsTakenChooseAnother7tuj', "#{} is taken{}. Choose another.", r.intents.taken.hashtag, (r.intents.taken.title ? ': ' + r.intents.taken.title : '')) : Tx('SayIsAvailable5ey0', "#{} is available", r.name);
      if (btn) btn.disabled = bad;
    }, now ? 0 : 140);
  }
  /* What the writer's own AI does as they write, where they turned it on in AI Settings (ME.autos; apps/3895805.js): a hashtag
     that says what the intent is for ('hashtag'), and the things it names ('refs'). It is asked as they leave the words, to choose
     who reads and who answers, or to publish: so what it says is there when Publish is pressed. The same words are asked about
     once, whoever they reference: who is asked changes nothing of what an intent is for. */
  const aiSaid = {}, wait = ms => new Promise(go => setTimeout(go, ms));      // aiSaid: 'hashtag' and 'refs' → { said: the words it was asked about, got: its answer, on the way or here }
  function aiReads(kind, f) {
    if (!ME || !(ME.autos || []).includes(kind) || (kind === 'refs' ? draft.reply : draft.edit)) return null;
    const text = fullText(f.text.value), said = text.replace(/\S*@[A-Za-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim(), had = aiSaid[kind];
    if (said.length < 12) return null;
    if (had && had.said === said) return had.got;
    const got = post(kind === 'refs' ? '/api/ai/read' : '/api/ai/hashtag', { text }).catch(() => null);
    aiSaid[kind] = { said, got }; return got;
  }
  document.addEventListener('focusout', e => { const f = e.target.id === 'ta' && e.target.form; if (!f || (draft.edit && f.text.value.trim() === String(draft.was || '').trim())) return; aiReads('hashtag', f); aiReads('refs', f); });
  // Step one of publishing a new intent: it is named. From its title at once, by fixed rules and no AI; and, where its writer's AI
  // names it for what it is for, by that name: waited for up to a second and a half, and otherwise put there when it comes.
  async function nameIt(f) {
    const btn = $('pub'), msg = f.querySelector('[data-msg]'), naming = aiReads('hashtag', f);
    btn.disabled = true; btn.textContent = Tx('SayReading92hy', "Reading…");
    let r = null; try { [r] = await Promise.all([post('/api/naming', { text: fullText(f.text.value) }), naming && Promise.race([naming, wait(1500)])]); } catch (e) { /* said below */ }
    btn.disabled = false; btn.textContent = pubWord();
    if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotGoThroughYourTextIsStillHereTryAga6oqy', "That did not go through. Your text is still here: try again in a moment."); return; }
    const box = $('tag'), typed = box.value.trim() && box.value.trim() !== f.dataset.auto;
    if (!typed) { box.value = r.hashtag; draft.hashtag = r.hashtag; f.dataset.auto = r.hashtag; }
    f.dataset.titled = r.hashtag || '';                     // the hashtag its title makes: what a suggestion can be given up for
    f.dataset.shut = r.limited ? '1' : ''; box.placeholder = tagNone(r.limited);
    $('tagai').innerHTML = r.limited ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayThisHasALimitOnItItsAuthorAdministratorsAndW191p', "This has a limit on it: its author, {administrators} and whoever its limits let in can read what it says, and nobody else. Its {hashtag} is made at random unless you give one. Who it names stays on {Mench}.") + '</p>' : '';
    f.dataset.named = '1'; $('naming').hidden = false; tagCheck(true);
    msg.textContent = ''; btn.focus(); $('naming').scrollIntoView({ block: 'nearest' });
    if (naming && !r.limited) tagIt(f, naming);
    readIt(f);      // and what the intent names, by the writer's AI too
  }
  // The hashtag the writer's own AI suggests takes the place of the title's, unless they typed one themselves: then it is
  // offered beside it. Either is taken with one press, and the intent can be published while it is on its way.
  let tagAsk = 0;
  async function tagIt(f, naming) {
    const out = $('tagai'), mine = ++tagAsk; if (!out) return;
    out.innerHTML = '<p class="hint refwait"><span class="pagespin" aria-hidden="true"></span><span>' + Hx('SayYourAIModelIsReadingYourIntentToSuggestAHash9o2w', "Your {AI model} is reading your {intent}, to suggest {a hashtag} that says what it is for…") + '</span></p>';
    const r = await naming, box = $('tag');
    if (mine !== tagAsk || !$('tagai') || !box || f.dataset.named !== '1') return;      // the words changed meanwhile: the next press of Publish names them
    draft.tagged = r && r.ok && r.hashtag ? r : null;
    if (!draft.tagged) { out.innerHTML = ''; return; }
    if (!box.value.trim() || box.value.trim() === f.dataset.auto) tagUse(f, r.hashtag);      // nothing typed by hand
    tagSaid(f, r);
  }
  const tagUse = (f, tag) => { const box = $('tag'); box.value = tag; draft.hashtag = tag; f.dataset.auto = tag; tagCheck(true); };
  // the line under the hashtag: who suggested it and what the intent is for, with the other hashtag one press away
  function tagSaid(f, r) {
    const out = $('tagai'), box = $('tag'); if (!out || !box) return;
    const using = box.value.trim().toLowerCase() === r.hashtag.toLowerCase(), titled = f.dataset.titled || '', by = '<b>' + esc(r.by.name) + '</b>', why = r.intent ? ' <span class="tagwhy">' + esc(r.intent) + '</span>' : '';
    out.innerHTML = '<p class="hint tagby">' + icon('wand-magic-sparkles') + '<span>' + (using ? Hx('SaySuggestedBy54m3', "Suggested by {}.", by) : Hx('SaySuggests4l5p', "{} suggests {}.", by, '<b>#' + esc(r.hashtag) + '</b>')) + why + '</span>'
      + (using ? (titled && titled.toLowerCase() !== r.hashtag.toLowerCase() ? '<button type="button" class="linkish" data-taguse="' + esc(titled) + '">' + Hx('SayUseFromYourTitle9xvq', "Use {} from your title", '#' + esc(titled)) + '</button>' : '')
        : '<button type="button" class="linkish" data-taguse="' + esc(r.hashtag) + '">' + Hx('SayUseIt', "Use it") + '</button>') + '</p>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-taguse]'); if (!b) return;
    e.preventDefault();
    const box = $('tag'), f = box && box.form; if (!f) return;
    tagUse(f, b.dataset.taguse);
    if (draft.tagged) tagSaid(f, draft.tagged);
  });
  document.addEventListener('input', e => { if (e.target.id === 'tag' && draft.tagged && e.target.form && e.target.form.dataset.named === '1') tagSaid(e.target.form, draft.tagged); });      // a hashtag typed by hand: the suggestion is offered beside it
  /* The intent read before it is published, where its writer turned that on: their AI reads the draft and its photos, on their
     own key, and names the particular things in it. Each is shown with whether Mench holds it already: one that is there is an
     entity to reference, one that is not can be made. What is ticked is referenced in the intent as it is published, each on a
     line of its own, so the AIs the intent is sent to are handed the same entities from the start. Where the intent references the
     ranking (@AIRanking), all are ticked. Nothing waits on it: the intent can be published while it is still reading. */
  let readTurn = 0;
  async function readIt(f) {
    const box = $('refs'), reading = aiReads('refs', f), mine = ++readTurn; if (!box) return;
    if (!reading) { box.innerHTML = ''; draft.read = null; return; }
    box.innerHTML = '<p class="hint refwait"><span class="pagespin" aria-hidden="true"></span>' + Hx('SayReadingYourWordsForTheEntitiesTheyName72dn', "Reading your words for the {entities} they name…") + '</p>';
    const r = await reading;
    if (mine !== readTurn || !$('refs')) return;
    draft.read = r && r.ok ? r : null; readDraw(r);
  }
  // An edit read before it is saved, as a new intent is (readIt): the reading is waited for, and only where it found entities or
  // intents to reference is it shown, to be ticked and saved with the next press. Otherwise the edit is saved at once.
  async function readEdit(f) {
    const box = $('refs'), btn = $('pub'), reading = box ? aiReads('refs', f) : null; if (!reading) return false;
    btn.disabled = true; btn.textContent = Tx('SayReading92hy', "Reading…");
    const r = await reading; draft.read = r && r.ok ? r : null;
    btn.disabled = false; btn.textContent = pubWord();
    if (!r || !r.ok || r.none || (!r.things.length && !r.intents.length)) return false;
    readDraw(r); f.dataset.named = '1'; $('naming').hidden = false; btn.focus(); $('naming').scrollIntoView({ block: 'nearest' });
    return true;
  }
  function readDraw(r) {
    const box = $('refs'); if (!box) return;
    if (!r || !r.ok || r.none) { box.innerHTML = ''; return; }
    if (!r.things.length && !r.intents.length) { box.innerHTML = '<p class="hint">' + Hx('SayReadYourIntentAndFoundNothingMoreToReference55tr', "{} read your {intent} and found nothing more to reference.", '<b>' + esc(r.by.name) + '</b>') + '</p>'; return; }
    // what the words reference by now, since they were read a moment ago: a thing among it is not offered again; and with the ranking (@AIRanking) among it, every thing named is ticked
    const now = new Set([...($('ta') ? $('ta').value : '').matchAll(/@([A-Za-z0-9]+)/g)].map(m => m[1].toLowerCase())), set = r.things.length > 1 && now.has(String(r.rank || '').toLowerCase());
    const on = t => set || !!(t.found && t.found.thing);      // a thing Mench holds is referenced
    const row = (t, i) => '<label class="refrow"><input type="checkbox" data-refthing="' + i + '"' + (on(t) ? ' checked' : '') + '><span class="refwho"><b>@' + esc(t.handle) + '</b><span>' + esc(t.name) + (t.facts ? ' · ' + esc(t.facts) : '') + '</span></span>'
      + '<i class="' + (t.found ? 'refon' : 'refnew') + '">' + (t.found ? Hx('SayOnMench3uok', "On {Mench}") : Hx('SayNewEntity', "New {entity}")) + '</i></label>';
    const fresh = r.things.filter(t => !t.found).length;
    box.innerHTML = (r.things.length ? '<h3>' + (r.things.length === 1 ? Hx('SayOneThingThisNames', "One thing this names") : Hx('SayThingsThisNames0ik3', "{} things this names", r.things.length)) + '</h3>'
        + '<p class="hint">' + Hx('SayReadByOnYourKeyWhatIsTickedIsReferencedInYou7ok4', "Read by {}, on your key. What is ticked is referenced in your {intent} when it is published{}", '<b>' + esc(r.by.name) + '</b>', fresh ? Hx('SayOneMarkedNewIsMadeAnEntityFirstSoEveryoneWho467w', "; one marked new is made {an entity} first, so everyone who answers names the same one.") : '.') + '</p>'
        + '<div class="reflist">' + r.things.map((t, i) => now.has(t.handle.toLowerCase()) ? '' : row(t, i)).join('') + '</div>' : '')
      + (r.intents.length ? '<p class="hint refintents">' + Hx('SayIntentsOfTheseNames2nnl', "{Intents} of these names:") + ' ' + r.intents.map((x, i) => '<label><input type="checkbox" data-refintent="' + i + '"> <a class="tag" href="/' + esc(x.hashtag) + '" target="_blank" rel="noopener">#' + esc(x.hashtag) + '</a></label>').join(' ') + '</p>' : '');
  }
  // what the writer ticked of the reading, as the lines to add to the intent: entities are made first where they are new
  async function readLines() {
    const box = $('refs'), r = draft.read; if (!box || !r || r.none) return { lines: [] };
    const names = [...box.querySelectorAll('[data-refthing]:checked')].map(c => r.things[Number(c.dataset.refthing)]).filter(Boolean).map(t => t.name);
    const tags = [...box.querySelectorAll('[data-refintent]:checked')].map(c => r.intents[Number(c.dataset.refintent)]).filter(Boolean).map(x => '#' + x.hashtag);
    if (!names.length) return { lines: tags };
    const t = await post('/api/ai/things', { names });
    if (!t || !t.ok) return { error: (t && t.error) || Tx('SayThatDidNotGoThroughYourTextIsStillHereTryAga6oqy', "That did not go through. Your text is still here: try again in a moment.") };
    return { lines: [...t.handles.map(h => '@' + h), ...tags] };
  }
  /* Drafts and scheduling. A new intent can be kept for later or given a time to be published. Both are kept on
     Mench, read by their writer alone; the list opens under the writing bar. */
  composer = windowOnce(composer, o => !!(o && o.edit));    // an intent to change is read before the window opens (page/onewindow.js)
  async function composer(o = {}) {
    if (!ME) return go(loginFor());
    if (o.edit) {
      if (!(draft.edit && draft.tag.toLowerCase() === o.edit.toLowerCase())) {
        const s = await get('/api/source/' + encodeURIComponent(o.edit)).catch(() => null);
        if (!s) return toast(Tx('SayCannotBeChangedHereOnlyItsAuthorCanChangeAnI8pk9', "#{} cannot be changed here: only its author can change {an intent}", o.edit));
        draft = { text: s.text, hashtag: s.hashtag, edit: s.id, tag: s.hashtag, was: s.text };      // was: the words as they stood, so an unchanged edit is not read again
      }
      // opened to add one line to an intent: the line is put at
      // its end unless the intent has it already, and nothing is written until its writer presses Publish
      if (o.addLine) { const line = String(o.addLine).trim(); if (line && !String(draft.text || '').split('\n').some(l => l.trim().toLowerCase() === line.toLowerCase())) draft.text = String(draft.text || '').replace(/\s+$/, '') + '\n' + line; }
    } else if (o.reply) { if (draft.reply !== o.reply || (draft.as || '') !== (o.as || '')) draft = { ...BLANK(), reply: o.reply, as: o.as || '', lim: !!o.limited }; }
    else if (draft.edit || draft.reply) draft = BLANK();
    if (o.text && !draft.edit && !String(draft.text || '').trim()) draft.text = o.text;      // opened with words to start from (an AI app asked about an intent)
    if (!draft.edit && !draft.reply) draft.open = /^\/[a-z0-9]{1,55}\/$/.test(String(o.open || '')) ? o.open : '';      // opened from Drive's plus: the address the intent opens at once it is published (/sheet/), else none
    draft.who = whoFresh() && !/(^|[\s(\[{"'])[;:_]@[A-Za-z0-9_]/.test(draft.text || '') ? whoKept() : '';      // a new intent starts with who read the last one: Just me or a space (whoDue)
    if (draft.reply && draft.keep === undefined) { const to = draft.reply; get('/api/readers/' + encodeURIComponent(to)).then(r => { if (draft.reply === to) { draft.keep = r && r.lines && r.lines.length ? r : null; draft.hears = (!draft.as && r && r.ai) || null; } }, () => { if (draft.reply === to) draft.keep = null; }).then(() => { const t = $('ta'); if (t && draft.reply === to) { whoDue(); lockSync(t.value); aiSync(); } }); }      // a reply starts with the readers of the intent it answers (whoLines). Not read: the server gives them as it is published
    let d = $('wr');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'wr'; d.className = 'dlg wr'; document.body.appendChild(d);
      d.addEventListener('close', () => { spvEnd(); wfree(); if (wanchor.ro) { wanchor.ro.disconnect(); wanchor.ro = null; } d.innerHTML = ''; delete d.dataset.app; d.style.marginTop = ''; d.style.marginBottom = ''; d.style.height = ''; });      // (a window held in place for an open menu is centred again the next time)
      // closed by its X (or Escape), never by a press beside it; with words not yet published or saved, it asks first
      const leave = async () => {
        const ta = $('ta'), now = ta ? ta.value : '', changed = draft.edit ? now !== (d.dataset.was || '') : !!now.trim() || !!draft.poll;
        if (changed && !(await sure(draft.edit ? Tx('SayCloseWithoutSaving2yf9', "Close without saving?") : Tx('SayCloseWithoutPublishing1yzy', "Close without publishing?"), Tx('SayClose', "Close"), draft.edit ? Tx('SayWhatYouChangedHereIsNotSaved0t2n', "What you changed here is not saved.") : Tx('SayWhatYouWroteHereIsLostToKeepItSaveItAsADraft4dpg', "What you wrote here is lost. To keep it, save it as {a draft} first.")))) return;
        if (changed) draft = BLANK();
        d.close();
      };
      d.addEventListener('cancel', e => { if (e.target !== d) return; e.preventDefault(); leave(); });      // Escape on the window itself; a file chooser that is cancelled inside it says 'cancel' too, and is not that
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) leave(); });
    }
    d.dataset.was = draft.text || '';
    // this window is an app: New Intent for an intent or a reply, Intent Editor for an intent being changed. Opening it is a view of that app
    { const app = draft.edit ? 'IdeaEditor' : 'NewIdea', arrives = !(d.open && d.dataset.app === app); d.dataset.app = app; if (arrives) setTimeout(() => appLoaded(app), 0); }
    const title = draft.edit ? W('IdeaEditor') + ' #' + draft.tag : draft.reply ? replyIs() : W('NewIdea');
    d.setAttribute('aria-label', title);
    d.innerHTML = '<div class="wrhead"><h2>' + (draft.reply ? icon('comment') : pic(draft.edit ? 'IdeaEditor' : 'NewIdea', 'feather')) + '<span' + (draft.reply ? ' data-reword' : '') + '>' + esc(title) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>' + composeForm();
    if (!d.open) d.showModal();
    const ta = $('ta'); grow(ta); ta.focus(); const at = o.atStart ? 0 : ta.value.length; ta.setSelectionRange(at, at); plan();
    pickSync(aiRefs(ta.value)); hearsSync(aiRefs(ta.value));      // what Reply and Space say, where the words reference some already (an intent being changed); and who answers a reply
    wwatch();                        // the bar is kept where it is while one of its menus is open, and in view while its writer works from it (writing.js)
    { const t = $('ta'); if (t) { whoDue(); lockSync(t.value); } }
    if (ME && (LEGEND.lists || {}).spaces) spaceData().then(() => { const t = $('ta'); if (t) { whoDue(); lockSync(t.value); } }, () => {});      // the member's spaces: the button that says who reads the intent names one of them
    refData();      // the kinds of link the plus menu lists, read while the member starts to write, so they open at once

  }
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-reply-to]'), nu = e.target.closest('[data-newentity]');
    if (r) { e.preventDefault(); e.stopPropagation(); return composer({ reply: r.dataset.replyTo, limited: r.dataset.limited === '1' }); }
    if (nu) { e.preventDefault(); e.stopPropagation(); return late('newEntity', nu.dataset.of ? { of: nu.dataset.of, side: nu.dataset.side } : null); }
    if (e.target.closest('[data-compose]')) { e.preventDefault(); e.stopPropagation(); composer(); }
  }, true);

