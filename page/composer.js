  /* ---------- writing in a window over the page ----------
     A new post, a reply and a change to a post are all written in a window that opens over the page the reader is on,
     and closes back onto it: the page underneath is not left. The composer has no address of its own. */
  const replyMark = () => { const mark = ((word('PublicReply') || {}).cover || '').trim(); return /^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : '+#'; };
  // Who can read a post is said by a button of the bar (Shervin, 18 December 2026, 4:32 am: "I want to add a third one that
  // says 'public,' which posts by default public, and that drop-down would make it more clear. We remove it from the plus
  // drop-down ... They can say 'just me,' or they can select a project"). Until then it was a lock: a button of the row
  // from 8 December, and from 17 December a line of the plus menu, Locked to you.
  //   Public        no limit on the post: everyone reads it. What a new post is.
  //   Just me       ;@ and the writer's own handle on a line of its own, which limits the post to its author
  //   a project     ;@ and the project's handle: the post belongs to the project and is kept to its members
  // One of them at a time: choosing one takes out the others. A limit the writer typed themselves (another user named
  // with ;@, a post that limits) is not the button's to take out quietly: the button then says Limited, and Public asks
  // first, naming what it has to remove ("it's going to give them a warning"). What limits a post is found by the
  // preview of the post, as the server reads it (lockSeen).
  const privLine = () => ';@' + (ME ? ME.handle : '');
  const privOn = text => !!ME && String(text || '').split('\n').some(l => l.trim().toLowerCase() === privLine().toLowerCase());
  let lockSeen = [];                                        // the limits the last preview found: { mark, type }
  const limitIn = (text, mark) => new RegExp('(^|[\\s(\\[{"\'])' + mark.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])', 'i').test(text);
  // who reads the post as its words now stand: { mine, ps: [the member's projects it is limited to], others: [limits typed by hand] }
  function whoOf(text) {
    if (!String(text || '').trim() && whoWaits()) { const to = draft.who;      // nothing written yet: what was chosen last time, which the first words will carry (whoDue)
      return { mine: to === 'me', ps: to[0] === '@' ? (proj.list || []).filter(x => x.handle.toLowerCase() === to.slice(1).toLowerCase()) : [], others: [] }; }
    const t = String(text || ''), me = privLine().toLowerCase(), mine = !!ME && limitIn(t, privLine()), ps = (proj.list || []).filter(w => limitIn(t, ';@' + w.handle));
    const own = new Set([me, ...ps.map(w => (';@' + w.handle).toLowerCase())]);
    return { mine, ps, others: lockSeen.filter(x => !own.has(x.mark.toLowerCase()) && limitIn(t, x.mark)) };
  }
  const whoList = xs => xs.length < 2 ? xs[0] || '' : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
  const whoMarks = w => whoList(w.others.map(x => x.mark + (x.type ? ' (' + x.type + ')' : '')));
  const whoWord = w => w.others.length ? Tx('SayLimited', "Limited") : w.ps.length ? w.ps.map(x => x.name || x.handle).join(', ') : w.mine ? Tx('SayJustMe', "Just me") : Tx('SayPublic', "Public");
  const whoSays = w => w.others.length ? Tx('SayWhoCanReadThisPostYouAndWhoever51rn', "Who can read this post: you and whoever {} {}", whoMarks(w), w.others.length === 1 ? Tx('SayNames5w1t', "names") : Tx('SayName2dvu', "name"))
    : w.ps.length ? Tx('SayWhoCanReadThisPostTheMembersOf61r4', "Who can read this post: the members of {}", whoList(w.ps.map(x => x.name || x.handle))) : w.mine ? Tx('SayWhoCanReadThisPostOnlyYou8ft3', "Who can read this post: only you") : Tx('SayWhoCanReadThisPostEveryone8bs7', "Who can read this post: everyone");
  /* What was chosen is remembered for the next new note (Shervin, 18 December 2026, 5:20 am: "whatever they choose from this
     list, you should remember for the future post. For example, if restricted to a certain team, then the next time that
     user clicks on 'new post,' that restriction should also apply ... It should not be the case for the reply").
       kept       in this browser, for this member (mench.who.<their id>): 'me', a team by its handle, or nothing for Public.
                  Written when they choose in a new note; never from a reply or from a change to a note
       applied    to a new note only. The button says it as the window opens, and the limit is written under the first
                  words they type (whoDue): an empty note holds no line of its own, so closing it asks nothing
       a team they have left is not applied, and is forgotten */
  const whoKey = () => 'mench.who.' + (ME ? ME.id : 0);
  const whoKept = () => { try { const v = localStorage.getItem(whoKey()) || ''; return v === 'me' || /^@[A-Za-z0-9_]{1,80}$/.test(v) ? v : ''; } catch (e) { return ''; } };
  const whoKeep = to => { try { if (to && to !== 'public') localStorage.setItem(whoKey(), to); else localStorage.removeItem(whoKey()); } catch (e) { /* a browser that keeps nothing starts each note Public */ } };
  const whoFresh = () => !draft.edit && !draft.reply;
  const whoWaits = () => !!draft.who && whoFresh();
  function whoDue() {
    const ta = $('ta'); if (!ta || !whoWaits() || !ta.value.trim()) return;
    const to = draft.who; if (to[0] === '@' && !proj.list) return;      // their teams are not read yet: once they are (composer)
    draft.who = '';
    const team = to[0] === '@' ? proj.list.find(x => x.handle.toLowerCase() === to.slice(1).toLowerCase()) : null;
    if (to[0] === '@' && !team) return whoKeep('');
    const line = to === 'me' ? privLine() : ';@' + team.handle;
    if (lockSeen.some(x => limitIn(ta.value, x.mark)) || limitIn(ta.value, line) || limitIn(ta.value, privLine())) return;      // it says who reads it already
    const a = ta.selectionStart, b = ta.selectionEnd;
    ta.value = ta.value + '\n' + line; ta.setSelectionRange(a, b);      // under the words, the caret where it was
    draft.text = ta.value; grow(ta); planSoon();
  }
  // the button as the words now stand; true while the post carries any limit
  function lockSync(text) {
    const w = whoOf(text), on = w.mine || w.ps.length > 0 || w.others.length > 0, l = $('wwhol'), b = l && l.closest('button');
    if (l) { const word = whoWord(w); if (l.textContent !== word) l.textContent = word; b.classList.toggle('has', on); b.title = whoSays(w); }
    return on;
  }
  // One chosen in the button's menu: 'public', 'me', or a project by its handle ('@Handle')
  async function whoPick(to) {
    const ta = $('ta'); if (!ta) return;
    const w = whoOf(ta.value), keep = to === 'me' ? privLine() : to[0] === '@' ? ';@' + to.slice(1) : '';
    const fresh = whoFresh();
    if (to === 'public' && w.others.length) {                 // limits the writer typed: asked first, each named
      const ok = await sure(Tx('SayMakeThisPostPublic7au0', "Make this post public?"), Tx('SayRemoveAndMakePublic', "Remove and make public"), Tx('SayToBePublicTheOtherLimitsOnThisPostHaveToBeRe79m6', "To be public, the other limits on this post have to be removed: {}. Everyone will then be able to read it.", whoMarks(w)));
      if (!ok || !$('ta')) return;
    }
    if (fresh) whoKeep(to);                                   // remembered for their next new note
    if (fresh && !ta.value.trim()) { draft.who = to === 'public' ? '' : to; lockSync(''); ta.focus(); return; }      // nothing written yet: the first words carry it
    draft.who = '';
    // what leaves the words: the writer's own limit and their projects', and for Public every other limit too
    const out = [privLine(), ...(proj.list || []).map(x => ';@' + x.handle), ...(to === 'public' ? w.others.map(x => x.mark) : [])].filter(m => m.toLowerCase() !== keep.toLowerCase());
    const low = new Set(out.map(m => m.toLowerCase())), inLine = out.map(m => new RegExp('(^|[\\s(\\[{"\'])' + m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])[ \\t]?', 'gi'));
    let text = ta.value.split('\n').filter(l => { const ws = l.trim().toLowerCase().split(/\s+/).filter(Boolean); return !ws.length || !ws.every(x => low.has(x)); })      // a line that is only such limits goes whole
      .map(l => inLine.reduce((a, re) => a.replace(re, '$1'), l)).join('\n').replace(/\n+$/, '');                                                                       // one inside a line leaves the line
    if (keep && !limitIn(text, keep)) text = text.replace(/\s+$/, '') + (text.trim() ? '\n' : '') + keep;
    if (text === ta.value) return lockSync(text);
    ta.value = text;
    draft.text = ta.value; grow(ta); planSoon(); lockSync(ta.value); clearTimeout(sg.timer); closeSug(); if (ta.form.dataset.named === '1') { const f = ta.form, box = $('tag'); f.dataset.named = ''; $('naming').hidden = true; if (box.value === f.dataset.auto) { box.value = ''; draft.hashtag = ''; } const p = $('pub'); p.textContent = pubWord(); p.disabled = false; } ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);      // not an input event: no list of names opens over the bar
    aiSync();                                                // what the buttons of the bar say follows, as after any change of the words
  }
  document.addEventListener('input', e => { if (e.target.id === 'ta') { whoDue(); lockSync(e.target.value); } });
  const fullText = text => draft.reply ? String(text).replace(/\s+$/, '') + '\n' + replyMark() + draft.reply : text;      // a reply is a post that names the post it answers
  function composeForm() {
    // (the line break right after <textarea> is dropped by every HTML parser, so the words' own first line, empty where New Post
    // opens with the title still to write above a reference, comes after it: 18 December 2026)
    return '<form class="write" data-write novalidate><div class="compose">' + avatar(ME) + '<div>'
      + (draft.reply ? '<p class="reto">' + icon('comment') + ' ' + esc(W('PublicReply')) + ' <a class="tag" href="/' + esc(draft.reply) + '">' + esc(draft.reply) + '</a></p>' : '')
      + '<div class="ta"><textarea id="ta" name="text" rows="4" maxlength="20000" placeholder="' + (draft.reply ? esc(W('PublicReply')) : Hx('SayWhatDoYouWantToShare6ryh', "What do you want to share?")) + '" aria-label="' + Hx('SayPostText', "Post text") + '" aria-autocomplete="list" aria-controls="sug">\n' + esc(draft.text) + '</textarea><ul class="sug" id="sug" role="listbox" aria-label="' + Hx('SaySuggestions', "Suggestions") + '" hidden></ul></div>'
      + (draft.edit ? tagLine() : '')
      + '<div class="pollin" id="pollin">' + pollIn() + '</div>'
      + '<div class="upbar" id="upbar" role="status" aria-live="polite" hidden></div><div class="uppre" id="uppre"></div>'
      // (#wsets: where a form's settings wait until the list of references names their form; then they stand inside its line, writing.js setsSync)
      + '<div class="plan" id="plan" aria-live="polite"></div><div class="wshold" id="wsets" hidden></div><p class="err" data-msg role="alert"></p>'
      // above the bar: the options of an AI reply the post asks for. They open as an AI is chosen in the bar's Reply menu,
      // which stays where it is under the bar (writing.js, wkeep)
      + '<div class="wsets" id="wsai" hidden></div>'
      + '<div class="row">'
      // The bar (Shervin, 17 December 2026, 1:51 pm): a plus that holds what is added to a post (an upload, the lock, a link to
      // a user, a link to a post, an emoji), then the replies the post asks for, then its project (writing.js, barBtns).
      // The file chooser of an upload stays here, unseen: the Upload line of the plus menu opens it.
      + (SITE.uploads ? '<input type="file" id="upfile" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,video/webm" multiple hidden>' : '')
      + barBtns()
      + '<button class="btn" id="pub">' + (draft.edit ? Hx('SaySave', "Save") : draft.reply ? esc(W('PublicReply')) : Hx('SayPublish', "Publish")) + '</button></div>'
      + '<div class="wdrop" id="wdrop" role="menu" hidden></div>'      // under the bar: the menu that is open
      // a new post is named when it is done: its hashtag comes up under this row at the first press of Publish, and what its writer's AI suggests for it
      + (draft.edit ? '<div class="naming" id="naming" hidden><div class="refs" id="refs"></div></div>' : '<div class="naming" id="naming" hidden>' + tagLine() + '<div class="tagai" id="tagai" aria-live="polite"></div><div class="refs" id="refs"></div></div>')      // an edit is read for the users it names too (readEdit)
      + '<div class="emo" id="emo" hidden></div></div></div></form>';
  }
  // A poll's options, under the question: two to ten, one answer or several
  const pollIn = () => !draft.poll ? '' : '<fieldset class="pollset"><legend>' + coverIcon(choiceForm(draft.poll.multi).cover, 'list-check') + ' ' + esc(choiceForm(draft.poll.multi).name) + '</legend>'
    + '<p class="hint polhint">' + Hx('SayTheAnswersToPickAmongTypeWordsForANewAnswerW50gz', "The answers to pick among. Type words for a new answer, which becomes a post of its own, or the #hashtag of a post that exists.") + '</p>'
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
  const tagLine = () => '<label class="tagin"><span>#</span><input id="tag" name="hashtag" maxlength="55" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + Hx('SayHashtag', "Hashtag") + '" value="' + esc(draft.hashtag) + '" placeholder="' + Hx('SayChosenFromYourFirstLine0o38', "chosen from your first line") + '"></label><p class="tagsay" id="tagsay" role="status" aria-live="polite"></p>';
  const pubWord = () => draft.edit ? 'Save' : draft.reply ? W('PublicReply') : Tx('SayPublish', "Publish");
  // the hashtag in the box, checked against every hashtag on the ledger while it is typed
  let tagWait = 0, tagTurn = 0;
  function tagCheck(now) {
    const box = $('tag'), out = $('tagsay'), btn = $('pub'); if (!box || !out) return;
    const v = box.value.trim(), mine = ++tagTurn, named = !draft.edit && (box.form.dataset.named === '1');
    clearTimeout(tagWait); out.className = 'tagsay';
    if (btn && named) btn.textContent = pubWord() + (v ? ' #' + v : '');
    if (!v || (draft.edit && v.toLowerCase() === (draft.tag || '').toLowerCase())) { out.textContent = !v && named ? Tx('SayLeftEmptyTheHashtagIsMadeFromThePost2b7j', "Left empty, the hashtag is made from the post.") : ''; if (btn) btn.disabled = false; return; }
    tagWait = setTimeout(async () => {
      let r = null; try { r = await get('/api/names?kind=posts&q=' + encodeURIComponent(v)); } catch (e) { return; }
      if (mine !== tagTurn || !r || !$('tagsay')) return;
      const bad = !r.valid || !!r.posts.taken;
      out.className = 'tagsay ' + (bad ? 'no' : 'yes');
      out.textContent = !r.valid ? r.why : r.posts.taken ? Tx('SayIsTakenChooseAnother7tuj', "#{} is taken{}. Choose another.", r.posts.taken.hashtag, (r.posts.taken.title ? ': ' + r.posts.taken.title : '')) : Tx('SayIsAvailable5ey0', "#{} is available", r.name);
      if (btn) btn.disabled = bad;
    }, now ? 0 : 140);
  }
  // Step one of publishing a new post: it is named. From its title at once, by fixed rules and no AI; then, where its
  // writer's AI feature for it is on, an AI app they connected reads the post for what it is for and suggests a hashtag
  // that says so (tagIt). Until 15 December 2026 the posts that may say the same were listed here too (Shervin, that day:
  // "we no longer want to search for similar posts ... we just need to go ahead and finalize the hashtag").
  async function nameIt(f) {
    const btn = $('pub'), msg = f.querySelector('[data-msg]');
    btn.disabled = true; btn.textContent = Tx('SayReadingYourPost80yk', "Reading your post…");
    let r = null; try { r = await post('/api/naming', { text: fullText(f.text.value) }); } catch (e) { /* said below */ }
    btn.disabled = false; btn.textContent = pubWord();
    if (!r || !r.ok) { msg.textContent = (r && r.error) || Tx('SayThatDidNotGoThroughYourTextIsStillHereTryAga6oqy', "That did not go through. Your text is still here: try again in a moment."); return; }
    const box = $('tag'), typed = box.value.trim() && box.value.trim() !== f.dataset.auto;
    if (!typed) { box.value = r.hashtag; draft.hashtag = r.hashtag; f.dataset.auto = r.hashtag; }
    f.dataset.titled = r.hashtag || '';                     // the hashtag its title makes: what a suggestion can be given up for
    $('tagai').innerHTML = r.limited ? '<p class="hint">' + icon('lock') + ' ' + Hx('SayThisPostHasALimitOnItOnlyItsAuthorAndThePeop5161', "This post has a limit on it: only its author and the people its limits name can read what it says, and its hashtag is made at random unless you give one. Who it names stays on the ledger.") + '</p>' : '';
    f.dataset.named = '1'; $('naming').hidden = false; tagCheck(true);
    msg.textContent = ''; btn.focus(); $('naming').scrollIntoView({ block: 'nearest' });
    if (r.by && !r.limited) tagIt(f, r.by.name);            // a hashtag that says what the post is for, by the writer's own AI
    readIt(f);      // and, meanwhile, an AI app the writer connected reads it for the users it names
  }
  /* A hashtag suggested by the writer's own AI (Shervin, 15 December 2026, 11:18 am: "instead of just giving them the short
     hashtag title of the first words of their post title ... use one of their AI connections to process the post and
     extract its core intent. Based on that intent, it then identifies and suggests a hashtag that's more relevant").
     Asked once the post is named from its title, where the writer's AI feature for it is on (AI Settings): the one
     that came from the title stands until the suggestion arrives, and the post can be published meanwhile. A hashtag the
     writer typed themselves stays, and the suggestion is offered beside it. Either can be taken with one press. A draft
     that was read is not read again until its words change. */
  let tagAsk = 0;
  async function tagIt(f, who) {
    const out = $('tagai'); if (!out || draft.edit) return;
    const text = fullText(f.text.value), mine = ++tagAsk;
    let r = draft.tagged && draft.tagged.text === text ? draft.tagged.r : null;
    if (!r) {
      out.innerHTML = '<p class="hint refwait"><span class="pagespin" aria-hidden="true"></span><span>' + Hx('SayIsReadingYourPostToSuggestAHashtagThatSaysWh9lhm', "{} is reading your post to suggest a hashtag that says what it is for…", '<b>' + esc(who) + '</b>') + '</span></p>';
      try { r = await post('/api/ai/hashtag', { text }); } catch (e) { r = null; }
      if (r && r.ok && r.hashtag) draft.tagged = { text, r };
      if (mine !== tagAsk || !$('tagai') || f.dataset.named !== '1') return;      // the words changed meanwhile: the next press of Publish names them
    }
    if (!r || !r.ok || !r.hashtag) { out.innerHTML = ''; return; }
    const box = $('tag');
    if (!box.value.trim() || box.value.trim() === f.dataset.auto) tagUse(f, r.hashtag);      // nothing typed by hand: the suggestion takes the place of the title's
    tagSaid(f, r);
  }
  const tagUse = (f, tag) => { const box = $('tag'); box.value = tag; draft.hashtag = tag; f.dataset.auto = tag; tagCheck(true); };
  // the line under the hashtag: who suggested it and what the post is for, with the other hashtag one press away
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
    if (draft.tagged) tagSaid(f, draft.tagged.r);
  });
  document.addEventListener('input', e => { if (e.target.id === 'tag' && draft.tagged && e.target.form && e.target.form.dataset.named === '1') tagSaid(e.target.form, draft.tagged.r); });      // a hashtag typed by hand: the suggestion is offered beside it
  /* The post read before it is published (Shervin, 11 December, 3:17 pm). While the post is named, one AI app its writer
     connected reads the draft and its photos, on their own key, and names the particular things in it. Each is shown
     with whether Mench holds it already: one that is there is a user to reference, one that is not can be made. What
     is ticked is referenced in the post as it is published, each on a line of its own, so the AIs the post is sent to
     are handed the same users from the start. Where the post references the ranking (@AIRanking), all are ticked. Nothing
     waits on it: the post can be published while it is still reading. A draft that was read is not read again until
     its words change. */
  let readTurn = 0;
  async function readIt(f) {
    const box = $('refs'); if (!box || draft.reply || draft.edit) return;
    const text = fullText(f.text.value), mine = ++readTurn;
    if (draft.read && draft.read.text === text) return readDraw(draft.read.r);
    box.innerHTML = '<p class="hint refwait"><span class="pagespin" aria-hidden="true"></span>' + Hx('SayReadingYourPostForTheUsersItNames3ghc', "Reading your post for the users it names…") + '</p>';
    let r = null; try { r = await post('/api/ai/read', { text }); } catch (e) { r = null; }
    if (r && r.ok) draft.read = { text, r };
    if (mine !== readTurn || !$('refs')) return;
    readDraw(r);
  }
  // An edit read before it is saved, as a new post is (readIt): the reading is waited for, and only where it found users or
  // posts to reference is it shown, to be ticked and saved with the next press. Otherwise the edit is saved at once.
  async function readEdit(f) {
    const box = $('refs'), btn = $('pub'); if (!box || draft.reply) return false;
    const text = fullText(f.text.value);
    let r = draft.read && draft.read.text === text ? draft.read.r : null;
    if (!r) {
      btn.disabled = true; btn.textContent = Tx('SayReadingYourPost80yk', "Reading your post…");
      try { r = await post('/api/ai/read', { text }); } catch (e) { r = null; }
      btn.disabled = false; btn.textContent = pubWord();
      if (r && r.ok) draft.read = { text, r };
    }
    if (!r || !r.ok || r.none || (!r.things.length && !r.posts.length)) return false;
    readDraw(r); f.dataset.named = '1'; $('naming').hidden = false; btn.focus(); $('naming').scrollIntoView({ block: 'nearest' });
    return true;
  }
  function readDraw(r) {
    const box = $('refs'); if (!box) return;
    if (!r || !r.ok || r.none) { box.innerHTML = ''; return; }
    if (!r.things.length && !r.posts.length) { box.innerHTML = '<p class="hint">' + Hx('SayReadYourPostAndFoundNothingMoreToReference7bqc', "{} read your post and found nothing more to reference.", '<b>' + esc(r.by.name) + '</b>') + '</p>'; return; }
    const on = t => t.found ? (t.found.thing || r.set) : r.set;      // a thing Mench holds is referenced; where the post references the ranking (@AIRanking), every one is
    const row = (t, i) => '<label class="refrow"><input type="checkbox" data-refthing="' + i + '"' + (on(t) ? ' checked' : '') + '><span class="refwho"><b>@' + esc(t.handle) + '</b><span>' + esc(t.name) + (t.facts ? ' · ' + esc(t.facts) : '') + '</span></span>'
      + '<i class="' + (t.found ? 'refon' : 'refnew') + '">' + (t.found ? Hx('SayOnMench3uok', "On Mench") : Hx('SayNewUser', "New user")) + '</i></label>';
    const fresh = r.things.filter(t => !t.found).length;
    box.innerHTML = (r.things.length ? '<h3>' + (r.things.length === 1 ? Hx('SayOneThingThisPostNames', "One thing this post names") : Hx('SayThingsThisPostNames2lq9', "{} things this post names", r.things.length)) + '</h3>'
        + '<p class="hint">' + Hx('SayReadByOnYourKeyWhatIsTickedIsReferencedInYou3gww', "Read by {}, on your key. What is ticked is referenced in your post when it is published{}", '<b>' + esc(r.by.name) + '</b>', fresh ? Hx('SayOneMarkedNewIsMadeAUserFirstSoEveryoneWhoAns64pi', "; one marked new is made a user first, so everyone who answers names the same one.") : '.') + '</p>'
        + '<div class="reflist">' + r.things.map(row).join('') + '</div>' : '')
      + (r.posts.length ? '<p class="hint refposts">' + Hx('SayPostsOfTheseNames8m5w', "Posts of these names:") + ' ' + r.posts.map((x, i) => '<label><input type="checkbox" data-refpost="' + i + '"> <a class="tag" href="/' + esc(x.hashtag) + '" target="_blank" rel="noopener">#' + esc(x.hashtag) + '</a></label>').join(' ') + '</p>' : '');
  }
  // what the writer ticked of the reading, as the lines to add to the post: users are made first where they are new
  async function readLines() {
    const box = $('refs'), r = draft.read && draft.read.r; if (!box || !r || !r.ok || r.none) return { lines: [] };
    const names = [...box.querySelectorAll('[data-refthing]:checked')].map(c => r.things[Number(c.dataset.refthing)]).filter(Boolean).map(t => t.name);
    const tags = [...box.querySelectorAll('[data-refpost]:checked')].map(c => r.posts[Number(c.dataset.refpost)]).filter(Boolean).map(x => '#' + x.hashtag);
    if (!names.length) return { lines: tags };
    const t = await post('/api/ai/things', { names });
    if (!t || !t.ok) return { error: (t && t.error) || Tx('SayThatDidNotGoThroughYourTextIsStillHereTryAga6oqy', "That did not go through. Your text is still here: try again in a moment.") };
    return { lines: [...t.handles.map(h => '@' + h), ...tags] };
  }
  /* Drafts and scheduling (Shervin, 8 December). A new post can be kept for later or given a time to be published. Both
     are kept on the ledger, read by their writer alone; the list opens under the writing bar. */
  // (Drafts were taken out of the New Post window on 9 December, at Shervin's word: a post is written and published.)
  composer = windowOnce(composer, o => !!(o && o.edit));    // a post to change is read before the window opens (page/onewindow.js)
  async function composer(o = {}) {
    if (!ME) return go(loginFor());
    if (o.edit) {
      if (!(draft.edit && draft.tag.toLowerCase() === o.edit.toLowerCase())) {
        const s = await get('/api/source/' + encodeURIComponent(o.edit)).catch(() => null);
        if (!s) return toast(Tx('SayCannotBeChangedHereOnlyItsAuthorCanChangeAPo8grg', "#{} cannot be changed here: only its author can change a post", o.edit));
        draft = { text: s.text, hashtag: s.hashtag, edit: s.id, tag: s.hashtag, was: s.text };      // was: the words as they stood, so an unchanged edit is not read again
      }
      // opened to add one line to a post (Context Hub: share an item with a project, apps/7694814.page.js): the line is put at
      // its end unless the post has it already, and nothing is written until its writer presses Publish
      if (o.addLine) { const line = String(o.addLine).trim(); if (line && !String(draft.text || '').split('\n').some(l => l.trim().toLowerCase() === line.toLowerCase())) draft.text = String(draft.text || '').replace(/\s+$/, '') + '\n' + line; }
    } else if (o.reply) { if (draft.reply !== o.reply) draft = { ...BLANK(), reply: o.reply }; }
    else if (draft.edit || draft.reply) draft = BLANK();
    if (o.text && !draft.edit && !String(draft.text || '').trim()) draft.text = o.text;      // opened with words to start from (an AI app asked about a post)
    if (!draft.edit && !draft.reply) draft.open = /^\/[a-z0-9]{1,55}\/$/.test(String(o.open || '')) ? o.open : '';      // opened from Drive's plus: the address the post opens at once it is published (/sheet/), else none
    draft.who = whoFresh() && !/(^|[\s(\[{"'])[;:_]@[A-Za-z0-9_]/.test(draft.text || '') ? whoKept() : '';      // a new note starts with who read the last one: Just me or a team (whoDue)
    let d = $('wr');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'wr'; d.className = 'dlg wr'; document.body.appendChild(d);
      d.addEventListener('close', () => { wfree(); if (wanchor.ro) { wanchor.ro.disconnect(); wanchor.ro = null; } d.innerHTML = ''; delete d.dataset.app; d.style.marginTop = ''; d.style.marginBottom = ''; d.style.height = ''; });      // (a window held in place for an open menu is centred again the next time)
      // closed by its X (or Escape), never by a press beside it; with words not yet published or saved, it asks first (Shervin, 9 December)
      const leave = async () => {
        const ta = $('ta'), now = ta ? ta.value : '', changed = draft.edit ? now !== (d.dataset.was || '') : !!now.trim() || !!draft.poll;
        if (changed && !(await sure(draft.edit ? Tx('SayCloseWithoutSaving2yf9', "Close without saving?") : Tx('SayCloseWithoutPublishing1yzy', "Close without publishing?"), Tx('SayClose', "Close"), draft.edit ? Tx('SayWhatYouChangedHereIsNotSaved0t2n', "What you changed here is not saved.") : Tx('SayWhatYouWroteHereIsLostToKeepItSaveItAsADraft4dpg', "What you wrote here is lost. To keep it, save it as a draft first.")))) return;
        if (changed) draft = BLANK();
        d.close();
      };
      d.addEventListener('cancel', e => { if (e.target !== d) return; e.preventDefault(); leave(); });      // Escape on the window itself; a file chooser that is cancelled inside it says 'cancel' too, and is not that
      d.addEventListener('click', e => { if (e.target.closest('[data-close]')) leave(); });
    }
    d.dataset.was = draft.text || '';
    // this window is an app: New Post for a post or a reply, Post Editor for a post being changed. Opening it is a view of that app
    { const app = draft.edit ? 'IdeaEditor' : 'NewIdea', arrives = !(d.open && d.dataset.app === app); d.dataset.app = app; if (arrives) setTimeout(() => appLoaded(app), 0); }
    const title = draft.edit ? W('IdeaEditor') + ' #' + draft.tag : draft.reply ? W('PublicReply') : W('NewIdea');
    d.setAttribute('aria-label', title);
    d.innerHTML = '<div class="wrhead"><h2>' + (draft.reply ? icon('comment') : pic(draft.edit ? 'IdeaEditor' : 'NewIdea', 'feather')) + '<span>' + esc(title) + '</span></h2><button type="button" class="wrx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button></div>' + composeForm();
    if (!d.open) d.showModal();
    const ta = $('ta'); grow(ta); ta.focus(); const at = o.atStart ? 0 : ta.value.length; ta.setSelectionRange(at, at); plan();
    pickSync(aiRefs(ta.value));      // what Reply and Project say, where the words reference some already (a post being changed)
    wwatch();                        // the bar is kept where it is while one of its menus is open, and in view while its writer works from it (writing.js)
    { const t = $('ta'); if (t) { whoDue(); lockSync(t.value); } }
    if (ME && (LEDGER.lists || {}).projects) projData().then(() => { const t = $('ta'); if (t) { whoDue(); lockSync(t.value); } }, () => {});      // the member's teams: the button that says who reads the note names one of them
    refData();      // the kinds of link the plus menu lists, read while the member starts to write, so they open at once

  }
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-reply-to]'), nu = e.target.closest('[data-newuser]');
    if (r) { e.preventDefault(); e.stopPropagation(); return composer({ reply: r.dataset.replyTo }); }
    if (nu) { e.preventDefault(); e.stopPropagation(); return newUser(nu.dataset.of ? { of: nu.dataset.of, side: nu.dataset.side } : null); }
    if (e.target.closest('[data-compose]')) { e.preventDefault(); e.stopPropagation(); composer(); }
  }, true);

