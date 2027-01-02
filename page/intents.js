  // https://mench.com/@5736771 Intent
  // What each limiting mark asks of a reader, in words, for the reference it stands before: by what Mench says the type of that mark does (limits.js). An intent's author always reads it, and so do whoever runs it (_@) and administrators.
  function limitSay(mark, ref) {
    const you = !!ME && ref.toLowerCase() === '@' + ME.handle.toLowerCase(), who = you ? Tx('SayYou3oc4', "you ({})", ref) : ref;
    const say = { entity: Tx('SayLockedToOnlyAnyonePlacedUnderItsAuthorAndAdm1qvy', "Locked to {}: only {}, anyone placed under {}, its author and {administrators} can read this.", who, (you ? Tx('SayYou8pmq', "you") : ref), (you ? Tx('SayYou8pmq', "you") : ref)),
      'entity all': Tx('SayLockedOnlyPeoplePlacedUnderEveryEntityThisIn8e4w', "Locked: only people placed under every {entity} this {intent} names with :@, {} among them, its author and {administrators} can read it.", ref),
      'entity out': Tx('SayLockedAgainstNobodyPlacedUnderCanReadThis0098', "Locked against {}: nobody placed under {} can read this.", who, ref),
      'entity out all': Tx('SayLockedNobodyPlacedUnderAllTheEntitiesThisInt57pu', "Locked: nobody placed under all the {entities} this {intent} names with .@, {} among them, can read it.", ref),
      intent: Tx('SayLockedToReadersOfOnlyPeopleWhoHaveViewedOrAn1r78', "Locked to readers of {}: only people who have viewed {}, or another {intent} named with ;#, its author and {administrators} can read this.", ref, ref),
      'intent all': Tx('SayLockedOnlyPeopleWhoHaveViewedEveryIntentName7666', "Locked: only people who have viewed every {intent} named with :#, {} among them, its author and {administrators} can read this.", ref),
      'intent out': Tx('SayLockedAgainstReadersOfNobodyWhoHasViewedCanR6grm', "Locked against readers of {}: nobody who has viewed {} can read this.", ref, ref),
      'intent out all': Tx('SayLockedNobodyWhoHasViewedAllTheIntentsNamedWi57tt', "Locked: nobody who has viewed all the {intents} named with .#, {} among them, can read this.", ref) };
    return say[(LEGEND.limits || {})[mark]] || '';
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
  document.addEventListener('scroll', () => { const o = document.querySelector('.rlockbub'); if (o) o.remove(); }, { capture: true, passive: true });      // the page's own scrolling, and that of a column in it
  // Every reference to an entity or an intent, in a line already escaped, drawn as a link in the colour of references: in an
  // intent's words and in its title alike. `real`: the references Mench resolved; without it every name is drawn.
  const REF_AT = /(^|[\s(\[{]|&quot;|&#39;)(?:(\*{2,3}|_{2,3}|~~|\*(?=[@#][^\n]{0,400}?[^\s*]\*(?![\p{L}\p{N}*]))|_(?=[@#][^\n]{0,400}?[^\s_]_(?![\p{L}\p{N}_])))|([+\-!?:;.,|=_~^*]))?([@#])([A-Za-z0-9][A-Za-z0-9._]{0,80})(?!_*[\p{sc=Latin}\p{sc=Greek}\p{sc=Cyrillic}\p{M}0-9])/gu;      // as the grammar reads one (engine/mench.js): what makes words bold or italic stands outside the name, and the words come escaped
  // at: the intent these words are of. Beside a plain reference to an app stands a second link, which loads the app: with this
  // intent in it, where the app opens on one (appsOnIntent in apps/6287.js). The reference itself leads to the entity, as every
  // other does. An app that needs a superpower is offered to whoever holds it.
  const appLoad = (name, at) => { const a = at && (LEGEND.appsOnIntent || {})[String(name).toLowerCase()]; if (!a || !opensTo(a)) return '';
    return ' <a class="appref" href="' + esc(a.to.replace('{intent}', plainly(at))) + '" title="' + esc(a.app) + '">' + Hx('SayLoadApp', "Load {app}") + '</a>'; };
  // The references an intent resolved, as the server says them: each name that exists and, after the name of a page of the web, its address,
  // after a field what it holds (page/fieldvalues.js), and after the code of an intent that has no hashtag of its own what it says first, which is what it is called in the words of another.
  // Beside a reference to such a page stands a link to the page itself, named by its site: what an answer cites is one press away
  const refsOf = known => { const out = new Set(), at = new Map(); for (const k of known || []) { const [name] = String(k).split(' ', 1), says = String(k).slice(name.length + 1); out.add(name).add(name.toLowerCase()); if (says) at.set(name.toLowerCase(), says); } out.at = at; return out; };
  const pageLink = (name, real) => { const at = real && real.at && real.at.get('@' + name.toLowerCase()); let host = ''; try { host = at ? new URL(at).hostname.replace(/^www\./, '') : ''; } catch (e) { /* no address */ }
    return host ? ' <a class="appref" href="' + esc(at) + '" rel="noopener nofollow" target="_blank">' + esc(host) + '</a>' : ''; };
  const refsIn = (escaped, real, at) => escaped.replace(REF_AT, (all, lead, open = '', prefix = '', sign, typed) => {
    const name = typed.replace(/[._]+$/, ''), tail = typed.slice(name.length);     // a full stop after a name belongs to the sentence
    if (real && !real.has(sign + name) && !real.has((sign + name).toLowerCase())) return all;
    const why = limitSay(prefix + sign, sign + name);       // a reference that limits who reads the intent: a lock beside it says how
    const load = sign === '@' && !prefix ? appLoad(name, at) + pageLink(name, real) : '', says = sign === '#' && real && real.at && real.at.get('#' + name.toLowerCase());
    return lead + open + '<a class="' + (sign === '#' ? 'tag' : 'at') + ' ref" href="/' + (sign === '@' ? '@' : '') + name + '"' + (says ? ' title="#' + name + '">' + esc(shortOf(says, 60).text.replace(/[\s,;:.]+…$/, '…')) : '>' + prefix + sign + name) + '</a>'
      + (why ? '<button type="button" class="rlock" data-rlock="' + esc(why) + '" aria-label="' + esc(why) + '" title="' + esc(why) + '">' + icon('lock') + '</button>' : '') + tail + load;
  });
  // An intent's title as it is shown: its references drawn as they are in its words. `loads`: with the link that loads an app it names
  const titleOf = (p, loads) => { if (!p.title && MEDIA.test(String(p.text || '').split('\n')[0].trim())) return '';      // it begins with a picture, which stands where a title would
    const t = p.title || '#' + p.hashtag; return p.title ? markWords(markless(meantSaid(p.head || t, p.text, p.known ? refsOf(p.known) : null)[0]), x => refsIn(x, p.known ? refsOf(p.known) : null, loads ? p.hashtag : '')) : esc(t); };
  // Where a long intent is cut for its preview: never inside a reference to an entity or an intent, nor inside an address or what a pair of marks stands around. The cut moves
  // to just before the reference, or just after it when before would leave too little, and then back to the end of a line or a
  // word where one is near. { text, cut }: the words shown and whether any were left out.
  function shortOf(text, most) {
    const t = String(text || '');
    if (t.length <= most) return { text: t, cut: false };
    let at = most;
    const spans = [];
    for (const m of t.matchAll(/(^|[\s(\[{"'])((?:\*{2,3}|_{2,3}|~~|[+\-!?:;.,|=_~^*])?[@#][A-Za-z0-9][A-Za-z0-9._]{0,80})/g)) spans.push([m.index + m[1].length, m.index + m[0].length]);
    for (const m of t.matchAll(/https?:\/\/\S+/g)) spans.push([m.index, m.index + m[0].length]);
    for (const m of t.matchAll(MARK_WHOLE)) spans.push([m.index, m.index + m[0].length]);
    for (const [from, to] of spans) if (at > from && at < to) { at = from >= most * 0.6 ? from : to; break; }
    if (at >= t.length) return { text: t, cut: false };
    const line = t.lastIndexOf('\n', at), space = Math.max(t.lastIndexOf(' ', at), t.lastIndexOf('\t', at));
    if (line > at * 0.75) at = line; else if (space > at * 0.85) at = space;      // end on a line or a word, where one is near
    for (const [from, to] of spans) if (at > from && at < to) at = from;          // (never back inside one)
    const says = t.slice(0, at).trimEnd() + '…'; return { text: says + ((says.match(/^[ \t]*(?:```|~~~)/gm) || []).length % 2 ? '\n```' : ''), cut: true };      // (a block of code that is cut ends there)
  }
  /* The words of an intent as a page shows them: whole, or a preview cut cleanly with Show more under it, which puts the whole of
     it in place of the preview without going into the intent. The intents inside it stand where its words name them; a line that
     is one of them alone does not count in the length of its words, and shows under a preview all the same.
       p       the intent                              most    how much of its words, in characters
       keep    no line is left out to be shown otherwise (a reply above an intent shows no quotes and no polls)
       each    how much of an intent inside it that is open is shown before Show more, and of the ones inside those
       trail   the intents this one stands in, so none is ever shown inside itself
       said    the lines the intent it stands in says of itself (@ToDo, who asked an AI): not said again in each intent inside it
       pick    what a press on Choose does, where the intents inside are what a question offers (apps/5736771.page.js) */
  /* Of which kind an intent is, and the one entity it speaks of, before its title (apps/7880038.js on the server): "Against Anthropic". The lines of its words
     that say so are not said again among them, and what it names stands there as a list, numbered where the first is the best. */
  const isFace = (x, cls) => x.handle ? '<a class="' + cls + '" href="/@' + esc(x.handle) + '" data-glance="@' + esc(x.handle) + '">' : '<span class="' + cls + '">', isEnd = x => x.handle ? '</a>' : '</span>';
  const isSay = p => { const k = p && p.is, a = k && k.about; return !k ? '' : '<span class="ik">' + isFace(k, 'ikk') + coverIcon(k.cover, 'hashtag') + esc(k.name) + isEnd(k) + (a ? isFace(a, 'ika') + esc(a.name) + isEnd(a) : '') + '</span> '; };
  const isLine = x => (x.handle ? '@' + x.handle + (x.says ? ' ' + x.says : '') : '- ' + x.name + (x.says ? ': ' + x.says : '')).toLowerCase();
  const isList = k => '<ol class="ents' + (k.ranked ? ' ranked' : '') + '">' + k.named.map(x => '<li>' + avatar(x, 's') + '<span>' + (x.handle ? isFace(x, 'at ref') + '@' + esc(x.handle) + '</a>' : '<b>' + esc(x.name) + '</b>') + (x.says ? ' ' + esc(x.says) : '') + '</span></li>').join('') + '</ol>';
  const isDrop = (p, d) => { const k = p.is; if (!k) return d.size ? d : null; d.at = '@' + k.handle.toLowerCase(); d.add(d.at); for (const x of k.about ? [k.about] : k.named || []) d.add(isLine(x)); if (k.named) d.list = isList(k); return d; };
  const EMB = { get card() { return Number(longest('CharactersShownInAList')); }, get page() { return Number(longest('CharactersShownOfAnIntent')); } }, bodies = new Map(); let bodyNo = 0;
  const kept = (map, key, v, most) => { if (map.size >= most && !map.has(key)) map.delete(map.keys().next().value); map.set(key, v); return v; };      // remembered while the page is open, the oldest forgotten first
  const moreBtn = () => '<button type="button" class="linkish pmore" data-pmore>' + Hx('SayShowMore', "Show more") + '</button>';
  function bodyDraw(b) {
    const { p, keep, said } = b, E = embedsOf(b), drop = keep ? isDrop(p, new Set(said || [])) : dropOf(p), text = meantText(p), own = E && E.how !== 'steps' ? embLines(text, E) : null, words = own ? own.words : text, short = b.whole ? { text, cut: false } : shortOf(words, b.most);
    if (!short.cut) { const all = rich(text, p.known, p.files, undefined, drop, E, p.hashtag, undefined, editsOf(p)); return { html: all.html, media: mediaOf(p, all.media) }; }
    const shown = new Set(), top = rich(short.text, p.known, p.files, undefined, drop, E && { ...E, part: true }, p.hashtag, shown, editsOf(p)), rest = own && own.lines ? rich(own.lines, p.known, [], undefined, drop, E, p.hashtag, shown).html : '';
    return { html: top.html + moreBtn() + rest, media: mediaOf(p, top.media) };
  }
  function bodyOf(p, o) {
    const b = { p, each: EMB.card, trail: [], ...o }, key = String(++bodyNo), d = bodyDraw(b); kept(bodies, key, b, 6000);
    return { html: '<div class="pbody" data-body="' + key + '">' + d.html + '</div>', media: '<div class="pmedia">' + d.media + '</div>' };
  }
  const cardBody = (p, most, keep) => bodyOf(p, { most, keep });
  const bodyAt = el => { const box = el.closest('.pbody'); return box ? bodies.get(box.dataset.body) : null; };
  function bodyAgain(el) {                                 // drawn again where it stands: what was pressed changed what is shown of it
    const box = el.closest('.pbody'), b = box && bodies.get(box.dataset.body); if (!b) return null;
    const d = bodyDraw(b), over = box.closest('.text'), media = over && over.parentNode.querySelector(':scope > .pmedia'); box.innerHTML = d.html; if (media) media.innerHTML = d.media;
    return box;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pmore]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const of = bodyAt(b); if (of) { of.whole = true; bodyAgain(b); }
  }, true);
  /* The intents inside an intent. Which of them show, and how open, comes with the intent (apps/7766231.js on the server): p.opens is
     'open', 'closed' or 'steps'.
       open      under the line that references it, indented: its title, its words, its photos, and what it leads on to
       closed    one line, its title. A press opens it where it stands, and reads it then; the intents inside it are lines in
                 turn, so a reader goes as deep as they like and never leaves the page
       steps     a walk that is not begun says how many steps it has. Its writer can open them
     What a reader opened or closed stays so while the page is open, in that view of it; nothing is written. */
  const embGot = new Map(), embNow = new Map(), embAll = new Map(), embTouched = new Set();      // the words of the intents read so far; whether each stands open in the view it is in; the intents whose reader asked for the rest of theirs, and those whose reader opened or closed one
  const embKeep = (tag, c) => kept(embGot, String(tag).toLowerCase(), { c, at: Date.now() }, 800);
  const embKey = (at, tag) => location.pathname + ' ' + at + '>' + String(tag).toLowerCase();
  const embStands = (key, first) => embNow.has(key) ? embNow.get(key) : kept(embNow, key, first, 6000);
  const embSay = (shut, tag) => shut ? Tx('SayShowWhatSays7n09', "Show what #{} says", tag) : Tx('SayHideWhatSays0agc', "Hide what #{} says", tag);
  const embedsOf = b => { const all = b.p && b.p.more && embAll.get(location.pathname + ' ' + String(b.p.hashtag).toLowerCase()); if (all) { b.p.embeds = all; b.p.more = 0; }
    return b.p && b.p.opens && ((b.p.embeds || []).length || b.p.steps) ? { p: b.p, how: b.p.opens, each: b.each, pick: b.pick, at: String(b.p.hashtag || '').toLowerCase(), by: b.p.author ? b.p.author.id : 0,
    says: new Set(String(b.p.text || '').split('\n').map(l => l.trim().toLowerCase()).filter(l => /^@[a-z0-9]/.test(l))), trail: [...b.trail, String(b.p.hashtag || '').toLowerCase()], map: new Map((b.p.embeds || []).map(e => [String(e.hashtag).toLowerCase(), e])) } : null; };
  // the lines of an intent's words that are one intent inside it alone, and the words without them. One that is not among those
  // sent (past the first few of a card) is only counted, under them
  const embName = line => { const m = /^#([A-Za-z0-9][A-Za-z0-9._]{0,130}?)[._]*(?:\s|$)/.exec(line.trim()); return m ? m[1].toLowerCase() : ''; };
  const embAlone = (line, E) => { const k = embName(line); return !!k && (E.map.has(k) || E.p.more > 0); };
  const embLines = (text, E) => { const all = String(text || '').split('\n'); return { words: all.filter(l => !embAlone(l, E)).join('\n').replace(/\n{3,}/g, '\n\n').trimEnd(), lines: all.filter(l => embAlone(l, E)).join('\n') }; };
  // the intents a line references that are shown inside: each once in an intent, where it is first referenced, and only a plain #
  // (no mark): the reference that leads on to it. One this intent itself stands in stays a link
  const embedsIn = (line, real, E, shown) => { const out = [];
    for (const m of line.matchAll(/(^|[\s(\[{"'])#([A-Za-z0-9][A-Za-z0-9._]{0,80})/g)) {
      const name = m[2].replace(/[._]+$/, ''), k = name.toLowerCase(), e = E.map.get(k);
      if (!e || shown.has(k) || E.trail.includes(k) || (real && !real.has('#' + name) && !real.has('#' + k))) continue;
      shown.add(k); out.push(e);
    }
    return out; };
  const embTurn = (tag, shut, say = embSay(shut, tag)) => '<button type="button" class="embt" data-embt="' + esc(tag) + '" aria-expanded="' + (shut ? 'false' : 'true') + '" aria-label="' + esc(say) + '" title="' + esc(say) + '">' + icon('chevron-down') + '</button>';
  // One of them. line: the line that references it, drawn, when it is that reference alone (with what it says of it). Its own
  // line is the same open and closed, its title and its reference, and a press on it turns it; with nothing under its title
  // there is nothing to open, and the press goes to it
  function embedBlock(e, line, E) {
    const tag = String(e.hashtag).toLowerCase(), key = embKey(E.at, tag);
    if (e.closed) return '<p class="embl lock">' + icon('lock') + ' ' + Hx('SayIsOpenToSomeMembersOnly8bor', "#{} is open to some {members} only.", esc(e.hashtag)) + '</p>';
    if (e.time) embKeep(tag, e);
    const got = embGot.get(tag), full = e.time ? e : got && got.c.title === e.title ? got.c : null, open = embStands(key, E.how === 'open') && !!full, who = (full || e).author, bare = (full || e).is ? !!(full || e).is.bare : full ? !String(meantText(full) || '').trim() && !(full.files || []).length : !!e.bare;
    const head = (bare ? '<span class="embt" aria-hidden="true"></span>' : embTurn(e.hashtag, !open)) + '<p class="embl"><span class="embn">' + isSay(full || e) + (open && full.title ? titleOf(full) : esc((full || e).title || '#' + e.hashtag)) + '</span>'
      + (who && E.by && who.id !== E.by ? '<span class="embby">' + avatar(who, 's') + '<span>' + esc(who.name || who.handle) + '</span></span>' : '') + '<span class="embr">' + (line || '<a class="tag ref" href="/' + esc(e.hashtag) + '">#' + esc(e.hashtag) + '</a>') + '</span></p>' + (E.pick ? E.pick(e) : '');
    const at = '" data-emb="' + esc(key) + '" data-of="' + esc(e.hashtag) + '"><div class="embh">' + head + '</div>';
    const mine = leaveBar(full || e);      // (a step or a question left to its reader: page/left.js)
    if (bare) return '<div class="emb shut bare" data-go="/' + esc(e.hashtag) + at + mine + '</div>';
    if (!open) return '<div class="emb shut' + at + mine + '</div>';
    const b = bodyOf(full, { most: e.time ? E.each : EMB.page, keep: true, trail: E.trail, said: E.says });      // (one its reader opened says as much as on a page)
    return '<div class="emb" data-go="/' + esc(e.hashtag) + at + '<div class="embb"><button type="button" class="embs" data-embs tabindex="-1" aria-hidden="true"></button><div class="text">' + b.html + '</div>' + b.media + '</div>' + mine + '</div>';
  }
  // A walk that is not begun: how many steps it has, and for its writer, who alone is sent them, a press that shows them
  function embSteps(E) {
    const n0 = E.p.steps, say = n0 === 1 ? Hx('Say1Step0div', "1 {step}") : Hx('SayStepsOneAtATime52zo', "{} {steps}, one at a time", n(n0)), key = embKey(E.at, '');
    if (!E.map.size) return '<p class="embst">' + pic('Start', 'play') + ' ' + say + '</p>';
    const open = embStands(key, false);
    return '<div class="emb steps' + (open ? '' : ' shut') + '" data-emb="' + esc(key) + '"><div class="embh">' + embTurn(E.p.hashtag, !open, open ? Tx('SayHideItsSteps', "Hide its {steps}") : Tx('SayShowItsSteps', "Show its {steps}")) + '<p class="embl"><span class="embn">' + say + '</span></p></div>' + (open ? '<div class="embb">' + [...E.map.values()].map(e => embedBlock(e, '', { ...E, how: 'closed' })).join('') + '</div>' : '') + '</div>';
  }
  /* Expand all and Minimize all: one light gray line above the first intent inside an intent that holds two or more, there once its
     reader has opened or closed one of them. The one that would change nothing is dimmed. */
  const embAllBar = (E, tags) => { if (E.trail.length > 1 || !embTouched.has(location.pathname + ' ' + E.at)) return '';      // (for the intent itself: one inside it has none of its own)
    const open = [...tags].filter(t => embStands(embKey(E.at, t), E.how === 'open')).length, all = open === tags.size && !E.p.more;
    return '<div class="emball"><button type="button" data-emball="open"' + (all ? ' disabled' : '') + '>' + icon('chevron-down') + '<span>' + Hx('SayExpandAll', "Expand all") + '</span></button>'
      + '<button type="button" data-emball="shut"' + (open ? '' : ' disabled') + '>' + icon('chevron-up') + '<span>' + Hx('SayMinimizeAll', "Minimize all") + '</span></button></div>'; };
  // One intent read, to be opened where it stands; with `all`, every intent inside it with its words
  const embRead = async (tag, all) => { const r = await get('/api/intent/' + encodeURIComponent(tag) + '?inside=' + (all ? 'all' : 'lines')).catch(() => null); return r && r.card ? r.card : null; };
  document.addEventListener('click', async e => {
    const at = e.target.closest('[data-embt], [data-embs], [data-embmore], [data-emball], .emb:not(.bare) > .embh'); if (!at || (at.matches('.embh') && e.target.closest('a, button'))) return;
    e.preventDefault(); e.stopPropagation();                // a press here is not a press on the intent around it
    const of = bodyAt(at); if (!of) return; const p = of.p, tag = String(p.hashtag).toLowerCase(), view = location.pathname;
    const missed = () => toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")), here = () => location.pathname === view && document.contains(at);
    if (at.matches('[data-embmore], [data-emball]')) {
      const all = at.dataset.emball; if (at.classList.contains('busy')) return; at.classList.add('busy');
      if (all === 'open' ? p.more || (p.embeds || []).some(x => !x.closed && !x.time && !embGot.has(String(x.hashtag).toLowerCase())) : !all) { const c = await embRead(p.hashtag, all === 'open'); at.classList.remove('busy'); if (!c) return missed(); p.embeds = kept(embAll, view + ' ' + tag, c.embeds || [], 400); p.more = 0; if (!here()) return; }
      if (all) for (const x of p.embeds || []) kept(embNow, embKey(tag, x.hashtag), all === 'open', 6000);
      const box = bodyAgain(at), next = all && !e.detail && box && box.querySelector('.emball button:not([disabled])'); if (next) next.focus({ preventScroll: true });      // (pressed with the keyboard, the focus stays where the press was)
      return;
    }
    const box = at.closest('.emb'), shut = box.classList.contains('shut'), of1 = box.dataset.of, up = box.getBoundingClientRect().top;
    const had = of1 && embGot.get(of1.toLowerCase());
    if (shut && of1 && !(had && Date.now() - had.at < 60000)) { if (box.classList.contains('busy')) return; box.classList.add('busy'); const c = await embRead(of1); box.classList.remove('busy'); if (c) embKeep(of1, c); else if (!had) return missed(); if (!here()) return; }
    kept(embNow, box.dataset.emb, shut, 6000); if (of1) embTouched.add(view + ' ' + tag);
    const again = bodyAgain(at), now = again && [...again.querySelectorAll('.emb')].find(x => x.dataset.emb === box.dataset.emb); if (!now) return;
    const head = document.querySelector('.head'), least = head ? head.offsetHeight + 8 : 8, to = up < least && !shut ? least : up;      // what was pressed stays where it was; closed from far below its top, its line comes into view
    window.scrollBy(0, now.getBoundingClientRect().top - to); if (!e.detail) now.querySelector('[data-embt]').focus({ preventScroll: true });
  }, true);
  // The web addresses in a line that was made safe for HTML, each a link that opens in a new tab. What ends a sentence, and a bracket that closes one opened before the address, is not of it
  function webIn(html) {
    return html.replace(/(^|[\s([{“‘]|&quot;|&#39;)((?:https?:\/\/|www\.(?=[a-z0-9-]+\.[a-z]))[^\s<]+)/gi, (all, lead, said) => {
      let url = said, more = ''; const cut = k => { more = url.slice(-k) + more; url = url.slice(0, -k); };
      for (let m; (m = /(?:&quot;|&#39;|[.,;:!?”’…])$/.exec(url)) || ((m = /[)\]}]$/.exec(url)) && url.split(m[0]).length > url.split({ ')': '(', ']': '[', '}': '{' }[m[0]]).length);) cut(m[0].length);
      const shown = url.replace(/^https?:\/\//i, ''); return lead + '<a class="web" href="' + (/^www\./i.test(url) ? 'https://' : '') + url + '" rel="noopener nofollow" target="_blank">' + (shown.length > 48 ? shown.slice(0, 47) + '…' : shown) + '</a>' + more;
    });
  }
  // An intent's text, with every reference shown exactly as it is written: its mark, its @ or #, and its name, as one link
  // (a pointer resting on it shows that entity or intent). A line that references a photo or video is that photo or video,
  // in its place, with its caption; lines of them one after another (blank lines aside) stand together as one group.
  // minimal (a walk, one intent at a time): only what the reader reads. A line that only wires the intent (one that begins with a
  // reference with a mark in front of it, such as +@Name, or one of nothing but references) is left out; its photos and videos still show.
  // A line that gives a field its value says it as a person does (page/fieldvalues.js); edits: the hashtag of the intent, where its reader may change it there.
  function rich(text, known, files, minimal, drop, E, at, shown, edits) {    // known: the references Mench resolved; without it every name is linked. files: the intent's photos and videos. E: the intents inside it (embedsOf); shown: those shown already
    const real = known ? refsOf(known) : null, nths = new Map(), byHandle = new Map((files || []).map(f => [String(f.handle || '').toLowerCase(), f])), placed = new Set(), out = [], embedded = shown || new Set();
    const ONLY_NAMES = /^(?:[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9._]+[ \t]*)+$/;      // a line with no words of its own around what it names
    let group = [], firstIn = -1, lastIn = -1, open = null;      // open: the Markdown that goes on from line to line: { is: 'item' | 'quote', its: the entries of a list, the lines of a quote }
    const hides = ME && Array.isArray(ME.hides) && ME.hides.length ? new Set(ME.hides) : null;
    const shut = () => { if (open) { out.push(open.is === 'item' ? markList(open.its) : '<blockquote class="mkq">' + open.its.join('') + '</blockquote>'); open = null; } };
    const flush = () => { shut(); if (group.length) { out.push(mediaBlock(group)); group = []; } };
    const rows = String(meantSaid('', text, real)[1] || '').split('\n'); if (edits && real) turnedIn(edits, rows, real);      // (the words an entity stands for, each as its link: page/meant.js)
    const few = minimal === 'chat', blocks = markBlocks(rows, few), words = s => markWords(s, x => webIn(refsIn(x, real, minimal ? '' : at)));
    for (const [row, line] of rows.entries()) {
      const b = blocks.get(row); if (b) { if (b.from === row) { flush(); const its = rows.slice(b.from, b.to + 1); out.push(b.is === 'code' ? markCode(its, words) : markTable(its, words)); } continue; }
      const t = line.trim(), m = /^@([A-Za-z0-9]{1,80})(?:\s|$)/.exec(t), f = m && byHandle.get(m[1].toLowerCase());
      if (hides && m && hides.has(m[1].toLowerCase())) continue;      // what an answer took, for a member who chose not to be shown it (AI Settings, @AIShowCost): the line stays on Mench
      if (f && f.handle && !placed.has(f.handle)) { shut(); placed.add(f.handle); group.push(few ? { ...f, handle: '' } : f); continue; }      // in a chat a photo is shown without the entity that stands for it
      if (MEDIA.test(t)) { if (picOurs(t)) { shut(); group.push({ url: t, kind: isVideo(t) ? 'video' : 'photo', handle: '', says: '' }); } else { flush(); out.push(picWaits(t)); } continue; }      // (a picture kept elsewhere waits for a press)
      if (!t && group.length) continue;                      // a blank line between two of them keeps them together
      if (drop && drop.has(t.toLowerCase())) { if (drop.list && t.toLowerCase() === drop.at) { flush(); out.push(drop.list); drop.list = ''; } continue; }     // shown otherwise: a quoted intent beneath the words, a poll's options as the poll, what it names as a list
      // a home page leaves out every line that is only references, with no words of its own around them
      if (minimal === 'home') { if (ONLY_NAMES.test(t) || MEANT.test(t)) continue; if (!t && (!out.length || /^<p>\s*<\/p>$/.test(out[out.length - 1]))) continue; }
      else if (minimal === 'chat' ? /^;@[A-Za-z0-9_]+$/.test(t) : minimal && (/^[+\-!?:;.,|=_~^*][@#][A-Za-z0-9]/.test(t) || ONLY_NAMES.test(t) || MEANT.test(t) || (minimal === 'task' && dueLine().test(t)))) continue;      // a chat leaves out only the lines that say who it is for; a task, the lines its fields show as well
      const k = t ? markOf(line, few) : null, on = open && (k ? k.is === open.is : open.is === 'item' && t && /^[ \t]{2,}/.test(line)); if (!on) flush();      // on: one more entry, one more line of the quote, or a line that stands in under its entry
      if (E && !minimal && E.how === 'steps' && /^#[A-Za-z0-9]/.test(t)) { if (firstIn < 0) { firstIn = out.length; out.push(embSteps(E)); } continue; }      // (a plain # that begins a line leads on to a step)
      if (E && !minimal && E.p.more && embAlone(t, E) && !E.map.has(embName(t))) continue;
      const fm = real && /^@([A-Za-z0-9]{1,80})(?:[ \t]+(\S.*))?$/.exec(t), F = fm && fieldOf(real, fm[1]);
      if (F) { const k = low(fm[1]), nth = nths.get(k) || 0; nths.set(k, nth + 1); const said = fieldLine(refsIn('@' + esc(fm[1]), real), F, fm[1], fm[2] || '', nth, edits, row); if (said) { out.push(said); continue; } }
      const says = k ? k.says : line, drawn = words(on && !k ? t : says);
      const inside = E && !minimal ? embedsIn(says, real, E, embedded) : [];      // the intents it references, each under it; a line that is one of them alone is that intent's top line
      const alone = inside.length === 1 && new RegExp('^#' + inside[0].hashtag + '(?![A-Za-z0-9])', 'i').test(says.trim()), under = inside.map(e => embedBlock(e, alone ? drawn : '', E));
      if (k && k.is === 'item' || on && !k) {
        if (inside.length) { if (firstIn < 0) firstIn = out.length; lastIn = out.length + 1; }
        const html = (alone ? '' : drawn) + under.join(''); if (!open) open = { is: 'item', its: [] }; if (k) open.its.push({ ...k, html }); else open.its[open.its.length - 1].html += (alone ? '' : '<br>') + html;
        continue;
      }
      const line1 = k && k.is === 'rule' ? '<hr class="mkr">' : alone ? '' : k && k.is === 'head' ? markHead(k.deep, drawn) : '<p>' + drawn + '</p>';
      if (k && k.is === 'quote') { if (!open) open = { is: 'quote', its: [] }; open.its.push(line1 + under.join('')); continue; }
      if (line1) out.push(line1);
      if (inside.length) { if (firstIn < 0) firstIn = out.length; out.push(...under); lastIn = out.length; }
    }
    flush();
    if (minimal === 'home') while (out.length && /^<p>\s*<\/p>$/.test(out[out.length - 1])) out.pop();      // and no empty lines left after them
    if (lastIn >= 0 && !E.part) { if (E.p.more) out.splice(lastIn, 0, '<p class="embm"><button type="button" class="linkish" data-embmore>' + Hx('SayMore4ihj', "{} more", n(E.p.more)) + '</button></p>'); if (embedded.size > 1 || E.p.more) out.splice(firstIn, 0, embAllBar(E, embedded)); }
    return { html: out.join(''), media: (files || []).filter(f => !placed.has(f.handle)), embedded };      // media: the photos and videos it did not place; embedded: the intents shown inside it
  }
  const via = v => v && v.name ? '<span class="via">' + (v.mark ? '<code>' + esc(v.mark) + '</code>' : '') + esc(v.name) + '</span>' : '';
  // The lines of an intent shown otherwise than as text: the intents it quotes, and a poll's options and marks
  const quoted = p => (p.opens ? [] : p.quoting || []);      // a view that shows the intents inside an intent shows a quoted one there, and not beneath
  const dropOf = p => { const d = new Set(quoted(p).map(x => '#' + x.hashtag.toLowerCase()));
    if (p.poll) { for (const o of p.poll.options) d.add('#' + o.hashtag.toLowerCase()); for (const h of [H('Poll'), 'SingleChoice', 'MultipleChoice']) if (h) d.add('@' + h.toLowerCase()); }
    return isDrop(p, d); };
  // A quoted intent, beneath the words that quote it
  const quotesOf = p => quoted(p).map(x => '<a class="qintent" href="/' + esc(x.hashtag) + '"><span class="qwho">' + avatar(x.author, 's') + '<b>' + esc(x.author.name || x.author.handle) + '</b><span>@' + esc(x.author.handle) + '</span></span><span class="qt">' + esc(x.title) + '</span></a>').join('');
  // A poll: its options, voted on where it is read. How many chose each is shown once the reader has voted, and to its
  // author; a vote can be changed by pressing another option.
  const pollOf = p => { const P = p.poll; if (!P) return '';
    const own = !!ME && !!p.author && ME.id === p.author.id;
    return '<div class="poll' + (own ? ' shown' : '') + '" data-poll="' + esc(p.hashtag) + '" data-pid="' + p.id + '"' + (P.multi ? ' data-multi="1"' : '') + ' data-voters="' + (P.voters || 0) + '" data-was="[]">'
      + '<p class="pq">' + pic('Poll', 'square-poll-horizontal') + '<span>' + (P.multi ? Hx('SayChooseAnyThatApply', "Choose any that apply") : Hx('SayChooseOne', "Choose one")) + '</span></p>'
      + P.options.map(o => '<button type="button" class="pch" data-pick="' + esc(o.hashtag) + '" data-votes="' + (o.votes || 0) + '" aria-pressed="false"><span class="pbar"></span><span class="pt">' + esc(o.title) + '</span><b class="pp"></b></button>').join('')
      + '<div class="pfoot"><span class="pvoters"></span>' + (P.multi ? '<button type="button" class="btn small" data-pvote hidden>' + Hx('SayVote', "Vote") + '</button>' : '') + '</div></div>'; };
  // What an AI app proposed through one of the reader's connections, on the answer that carries it (apps/5699954.js): what would be done, the lines that would go and come (of a file as its lines, of anything else as words), who proposed it through what, and where it stands.
  // Nothing of it has been done: the member who asked approves or declines it here, and an approved one is carried out at once. One whose time has passed (over) is done by whoever says so once more. Whoever declined one can say
  // why, which becomes a rule (apps/5699954.page.js).
  // what came of it: what was said, and the way to what was made
  const askedSaid = said => { const m = /^([^]*?)\s*((?:https:\/\/|\/)[^\s]+)$/.exec(String(said || '')); return !m ? esc(said || '') : (m[1] ? esc(m[1]) + ' ' : '') + '<a href="' + esc(m[2]) + '">' + Hx('SayOpenIt', "Open it") + '</a>'; };
  const askedWhy = () => '<p class="am"><button type="button" class="linkbtn" data-askwhy>' + Hx('SaySayWhy', "Say why") + '</button></p>';
  const askedRow = a => '<div class="ask ' + esc(a.state) + '" data-n="' + Number(a.n) + '">'
    + '<p class="aq">' + pic('PMSActions', 'list-check') + '<b>' + esc(a.says) + '</b></p>'
    + '<p class="am">' + (a.by ? Hx('SayProposedThisThrough81ib', "{} proposed this through {}", '<a href="/@' + esc(a.by.handle) + '">@' + esc(a.by.handle) + '</a>', '<a href="/@' + esc(a.connection) + '">@' + esc(a.connection) + '</a>') : Hx('SayProposedThrough0j0t', "Proposed through {}", '<a href="/@' + esc(a.connection) + '">@' + esc(a.connection) + '</a>'))
      + ' · <span class="ast">' + (a.stands ? esc(a.stands) : Hx('SayWaitsForYou', "Waits for you")) + '</span></p>'
    + (a.shows && a.shows.length ? '<details class="adiff"' + (a.state === 'waiting' ? ' open' : '') + '><summary>' + (a.shows.every(f => f.what === 'given') ? Hx('SayWhatItIsGiven', "What it is given") : a.shows.every(f => f.what === 'change') ? (a.state === 'done' ? Hx('SayWhatChanged', "What changed") : Hx('SayWhatWouldChange', "What would change")) : a.shows.length === 1 ? Hx('Say1File2zy8', "1 file") : Hx('SayFiles6jo0', "{} files", a.shows.length)) + '</summary>'
      + a.shows.map(f => '<div class="af"><p><b>' + esc(f.path) + '</b> <span class="dim">' + esc(f.is || '') + '</span></p>' + (f.lines && f.lines.length ? (f.what === 'change' ? '<ul class="awl">' + f.lines.map(l => '<li' + (l[0] === '-' ? ' class="del"' : '') + '>' + esc(l.replace(/^[+-]/, '')) + '</li>').join('') + '</ul>' : '<pre>' + f.lines.map(l => '<span class="' + (l[0] === '+' ? 'add' : l[0] === '-' ? 'del' : '') + '">' + esc(l) + '</span>').join('\n') + '</pre>') : '') + '</div>').join('') + '</details>' : '')
    + '<p class="as"' + (a.said ? '' : ' hidden') + '>' + askedSaid(a.said) + '</p>' + (a.rule ? '<p class="am"><a class="u" href="/' + esc(a.rule) + '">' + Hx('SayItIsARuleNow', "It is {a rule} now") + '</a></p>' : a.state === 'declined' && !a.said ? askedWhy() : '')
    + (a.can || a.state === 'over' ? '<div class="abtn"><button type="button" class="btn small" data-askdo="1">' + icon('check') + ' ' + Hx('SayApproveAndRun', "Approve and run") + '</button><button type="button" class="btn small line" data-askdo="0">' + Hx('SayDecline', "Decline") + '</button></div>' : '')
    + '</div>';
  /* What stands at an intent its writer asked an AI with (apps/3467924.js, standingAt): the answers on their way, and the AIs that did not
     answer, each with why and a press that asks it once more. Its writer alone is shown it, on the intent's own page. */
  /* An answer read while its model writes it (apps/3467924.js, writingOf): whole sentences, each looked at by the server before it is shown, to whoever asked and nobody else. It is asked for once
     a second, while one is on its way and the page is looked at. As soon as one is done the page reads itself again, and the answer stands there as anybody reads it. */
  const aiSoFar = new Map();                                 // what each answer on its way has said so far, as the server last told it
  const aiWriting = (x, w) => { const who = '<b>' + esc(x.name) + '</b>', on = !!w && !!(w.title || w.text || (w.ideas || []).length);
    return '<p class="aion"><span class="pagespin" aria-hidden="true"></span><span>' + (w && w.held ? Hx('SayWroteAWordYouNeverWantInAnAnswerWhatItSaysIs6ode', "{} wrote “{}”, a word you never want in an answer. What it says is held back.", who, esc(w.held))
        : on ? (x.check ? Hx('SayIsCheckingThisAnswerOnlyYouSeeThisUntilItIsD0e7a', "{} is checking this answer. Only you see this until it is done.", who) : Hx('SayIsWritingOnlyYouSeeThisUntilItIsDone84p4', "{} is writing. Only you see this until it is done.", who)) : x.check ? Hx('SayIsCheckingThisAnswer3ulz', "{} is checking this answer…", who) : Hx('SayIsAnswering5qcj', "{} is answering…", who))
      + (w && w.secs > 2 ? ' <span class="dim" aria-hidden="true">' + Hx('SayS4n1c', "{} s", n(w.secs)) + '</span>' : '') + '</span></p>'
      + (on ? '<div class="aiw">' + (w.title ? '<p class="aiwt">' + esc(w.title) + '</p>' : '') + (w.text ? '<p>' + esc(w.text) + '</p>' : '') + (w.ideas.length ? '<ul>' + w.ideas.map(i => '<li>' + (i.title ? '<b>' + esc(i.title) + '</b>' : '') + (i.text ? '<span>' + esc(i.text) + '</span>' : '') + '</li>').join('') + '</ul>' : '') + '</div>' : ''); };
  let aiFollows = 0;
  async function aiFollow(id) {
    if (aiFollows === id) return; aiFollows = id; let had = null, job = false; const read = new Set();
    while (aiFollows === id) {
      await new Promise(r => setTimeout(r, 1000)); if (document.hidden) continue;
      if (!document.querySelector('[data-aiof="' + id + '"]')) break;      // another page is shown by now
      const r = await ask('/api/ai/writing?intent=' + id); if (!r || !r.now) continue;
      for (const w of r.now) { aiSoFar.set(w.key, w); for (const el of document.querySelectorAll('[data-aiw]')) if (el.dataset.aiw === w.key) { const html = aiWriting({ name: el.dataset.name, check: el.dataset.check }, w); if (el.innerHTML !== html) el.innerHTML = html; } }
      const now = r.now.map(w => w.key), drawn = [...document.querySelectorAll('[data-aiw]')].map(el => el.dataset.aiw), done = (had || drawn).filter(k => !now.includes(k)), more = now.filter(k => !drawn.includes(k) && !read.has(k)), over = job && !r.job; had = now; job = !!r.job; more.forEach(k => read.add(k));
      if (done.length || more.length || over) { stale = true; await sync(); }      // one is done, or one more has begun: the page as it stands now
      if (!now.length && !job) break;
    }
    if (aiFollows === id) aiFollows = 0;
  }
  // An answer that broke off: published as far as it goes, or dropped, which is asked once more
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aihalf]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); const publish = !!b.dataset.publish;
    if (!publish && !(await sure(Tx('SayDropWhatCameOfThisAnswer2rpb', "Drop what came of this answer?"), Tx('SayDropIt', "Drop it"), Tx('SayItIsTakenOffMenchWithEveryIdeaInItWhatItCost79yr', "It is taken off {Mench} with every idea in it. What it cost stays counted.")))) return;
    b.disabled = true; const r = await post('/api/ai/half', { intent: b.dataset.aihalf, publish }).catch(() => null); b.disabled = false;
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (r.to && route()[0] === 'intent' && String(route()[1] || '').toLowerCase() === b.dataset.aihalf.toLowerCase()) return go('/' + r.to);
    render();
  });
  // what to do about it, as Mench has it: the description of that kind of trouble
  const aiTodo = why => (menuChoices('AIAnswerTroubles').find(e => e.key === why) || menuChoices('AIAnswerTroubles').find(e => e.key === 'error') || { about: '' }).about;
  const aiSays = (l, all) => esc(l.error) + (l.told ? ': ' + esc(menuSay('AIAnswerTroubles', l.told)) + (all ? '. ' + esc(aiTodo(l.told)) : '') : '');      // how a model's last answer went wrong: the words of its refusal, or which kind of trouble Mench has (apps/3900164.aimodels.js, state)
  // a missed answer in words: which model, why, and what to do. A rule of the member's own that stopped it is said by the rule's name
  const AI_RULES = { agentprice: 'AgentPrice', aiagentbudget: 'AIAgentBudget', aineversend: 'AINeverSend', aibudgetanswer: 'AIBudgetAnswer', aibudgetspent: 'AIBudgetSpent', aiappbudget: 'AIAppBudget', aimodelbudget: 'AIModelBudget', aiaskedby: 'AIAskedBy', aiquiethours: 'AIQuietHours' };
  const aiWhy = why => { const rule = AI_RULES[why], kind = why === 'againloop' ? 'again' : ['credit', 'busy', 'key', 'empty', 'gone', 'batch', 'restart', 'again', 'stopped', 'short'].includes(why) ? why : 'error'; return { rule, why: esc(rule ? W(rule) : menuSay('AIAnswerTroubles', kind)), todo: rule ? '' : aiTodo(kind) }; };
  const aiMissed = x => { const { rule, why, todo } = aiWhy(x.why), who = '<b>' + esc(x.name) + '</b>';
    return (rule || x.why === 'stopped' ? Hx('SayWasNotAsked3vou', "{} was not asked: {}.", who, why) : Hx('SayDidNotAnswer1x4t', "{} did not answer: {}.", who, why)) + (todo ? ' <span class="dim">' + esc(todo) + '</span>' : ''); };
  // what a member can say to an answer that broke off, and to a question that waits for a yes to its price
  const halfBtns = tag => '<button type="button" class="btn small" data-aihalf="' + esc(tag) + '" data-publish="1">' + Hx('SayPublishItAsItIs', "Publish it as it is") + '</button> <button type="button" class="btn small line" data-aihalf="' + esc(tag) + '">' + Hx('SayDropIt', "Drop it") + '</button>';
  const sureBtns = tag => '<button type="button" class="btn small" data-aiagain="' + esc(tag) + '" data-sure="1">' + Hx('SayAskThemAll', "Ask them all") + '</button> <button type="button" class="btn small line" data-aiagain="' + esc(tag) + '" data-sure="0">' + Hx('SayDoNotAsk', "Do not ask") + '</button>';
  const aiMany = (models, cost) => cost ? Hx('SayThisAsksAIModelsAboutInAllWithYourOwnKeys3ard', "This asks {} {AI models}, about {} in all with your own keys.", n(models), esc(cxCost(cost))) : Hx('SayThisAsksAIModelsWithYourOwnKeys86rr', "This asks {} {AI models} with your own keys.", n(models));
  function aisOf(p) {
    const a = p.ais; if (!a) return '';
    const who = x => '<b>' + esc(x.name) + '</b>';
    const on = a.coming.length || (a.jobs || []).some(j => j.state === 'now') || (a.flows || []).some(f => f.state === 'now' && !f.rests); if (on) ready = (was => () => { if (was) was(); aiFollow(p.id); })(ready);
    return '<div class="aist" aria-live="polite"' + (on ? ' data-aiof="' + p.id + '"' : '') + '>' + (a.jobs || []).map(jobBar).join('') + (a.flows || []).map(f => flowRunBar(f)).join('') + a.coming.map(x => '<div data-aiw="' + esc(x.key) + '" data-name="' + esc(x.name) + '"' + (x.check ? ' data-check="1"' : '') + '>' + aiWriting(x, aiSoFar.get(x.key)) + '</div>').join('')
      + (a.halves || []).map(x => '<p class="ailost">' + icon('triangle-exclamation') + '<span>' + Hx('SayBrokeOffBeforeItsEndOnlyYouReadWhatCameOfIt0goa', "{} broke off before its end. Only you read what came of it.", x.here ? '<b>' + esc(x.name) + '</b>' : '<a href="/' + esc(x.hashtag) + '"><b>' + esc(x.name) + '</b></a>') + '</span></p>'
        + '<p>' + halfBtns(x.hashtag) + '</p>').join('')
      + a.lost.map(x => '<p class="ailost">' + icon('triangle-exclamation') + '<span>' + aiMissed(x) + (x.why === 'gone' ? ' <button type="button" class="btn small line" data-aiopen="' + esc(x.handle) + '">' + Hx('SayChooseAnotherModel', "Choose another {model}") + '</button>' : '') + '</span></p>').join('')
      // so many that its writer sees the price first, and says yes
      + (a.waits ? '<p class="aion"><span>' + aiMany(a.waits.models, a.waits.cost) + '</span></p><p>' + sureBtns(p.hashtag) + '</p>' : '')
      + (a.lost.some(x => x.again) && ME && ME.id === p.author.id ? '<p><button type="button" class="btn small line" data-aiagain="' + esc(p.hashtag) + '">' + Hx('SayAskAgain', "Ask again") + '</button></p>' : '') + '</div>';
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-aiagain]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); b.disabled = true;
    const r = await post('/api/ai/again', { intent: b.dataset.aiagain, ...(b.dataset.sure ? { sure: b.dataset.sure === '1' } : {}) }).catch(() => null);
    if (!r || !r.ok) { b.disabled = false; return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    if (r.stopped) toast(Tx('SayNotSentToAnAIModelItHolds6l5o', ". Not sent to {an AI model}: it holds “{}” ({})", r.stopped.word, r.stopped.field).replace(/^\. /, ''));
    else if ((r.held || []).length) toast(r.held.map(h => '@' + h.handle + ': ' + h.why).join('. '));
    render();
  });
  /* An answer an AI model wrote for this reader is checked by one of another maker with one press (apps/3467924.js, checkAnswer). What it finds is an intent of its own under
     the answer. Here it is said in a line, and the words it is about are marked where they stand in the answer, each the way to what is said of them. */
  function checkBar(p) {
    const done = p.checks || [], under = ((p.ais || {}).coming || []).some(x => x.check); if (done.length) ready = (was => () => { if (was) was(); markWrong(done); })(ready);
    return (done.length ? '<div class="chk">' + done.map(c => '<p>' + pic('CheckAnswer', 'list-check') + '<span>' + Hx('SayCheckedBy9mxf', "Checked by {}: {}", '<a href="/@' + esc(c.by.handle) + '" data-glance="@' + esc(c.by.handle) + '">' + esc(c.by.name) + '</a>', '<a href="/' + esc(c.hashtag) + '"><b>' + esc(c.title) + '</b></a>') + '</span></p>').join('') + '</div>'
      : p.answered && ME && ME.aiApps && !ME.viaKey && !under ? '<div class="chk"><button type="button" class="btn small line" data-aicheck="' + esc(p.hashtag) + '">' + pic('CheckAnswer', 'list-check') + ' ' + esc(W('CheckAnswer')) + '</button></div>' : '');
  }
  // the words of an answer, found again on its page however its links cut them, and marked: the first place that says them
  function markWrong(checks) {
    const box = document.querySelector('#main .now > .text'), flat = t => t.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s/g, ' ').toLowerCase(); if (!box) return;
    for (const w of checks.flatMap(c => c.wrong)) { if (!w.says) continue;
      const nodes = [], walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let all = ''; for (let t = walk.nextNode(); t; t = walk.nextNode()) { nodes.push([t, all.length]); all += flat(t.data); }
      const from = all.indexOf(flat(w.says)), to = from + w.says.length; if (from < 0) continue;
      for (const [t, at] of nodes.reverse()) { const a = Math.max(0, from - at), b = Math.min(t.data.length, to - at); if (a >= b || !t.data.slice(a, b).trim()) continue;
        const r = document.createRange(), m = document.createElement('mark'); r.setStart(t, a); r.setEnd(t, b); m.className = 'wrongq'; m.title = w.title; m.dataset.go = '/' + w.hashtag; r.surroundContents(m); } }
  }
  async function checkAsk(tag) {
    const r = await post('/api/ai/check', { intent: tag }).catch(() => null);
    if (!r || !r.ok) { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return false; }
    toast(r.cost ? Tx('SayIsCheckingItAbout79y7', "{} is checking it, about {}", r.by.name, cxCost(r.cost)) : Tx('SayIsCheckingIt883x', "{} is checking it", r.by.name));
    if (route()[0] === 'intent') render(); return true;
  }
  document.addEventListener('click', async e => { const b = e.target.closest('[data-aicheck]'); if (!b) return; e.preventDefault(); e.stopPropagation(); b.disabled = true; if (!(await checkAsk(b.dataset.aicheck))) b.disabled = false; });
  // whom an answer to its reader found: they wait on Leads until whoever asked brings them in (apps/5699101.found.js). Or what it found that changed in the law, which waits for a yes (apps/9347229.found.js)
  const foundOf = p => !p.found ? '' : p.found.law ? '<p class="foundl">' + pic('GenieLaw', 'scale-balanced') + '<span>' + (p.found.n === 1 ? Hx('Say1ChangeOfTheLawWaitsForYourYesOnlyYouSeeThis5mi7', "1 change of the law waits for your yes. Only you see this.") : Hx('SayChangesOfTheLawWaitForYourYesOnlyYouSeeThis2reg', "{} changes of the law wait for your yes. Only you see this.", n(p.found.n))) + '</span><a class="btn small" href="/' + esc(low(H('GenieLaw'))) + '?show=updates">' + Hx('SayLookAtThem', "Look at them") + '</a></p>' : '<p class="foundl">' + pic('Leads', 'bullseye') + (p.found.n ? '<span>' + (p.found.n === 1 ? Hx('SayItFound1LeadOnlyYouSeeThis77l5', "It found 1 {lead}. Only you see this.") : Hx('SayItFoundLeadsOnlyYouSeeThis7oxh', "It found {} {leads}. Only you see this.", n(p.found.n))) + '</span><a class="btn small" href="' + urlOf('people') + '?tab=' + encodeURIComponent(low(H('Leads'))) + '&found=' + encodeURIComponent(p.hashtag) + '">' + Hx('SayLookAtThem', "Look at them") + '</a>'
    : '<span>' + (p.found.many === 1 ? Hx('Say1LeadCameInFromHereOnlyYouSeeThis91ur', "1 {lead} came in from here. Only you see this.") : Hx('SayLeadsCameInFromHereOnlyYouSeeThis5kvz', "{} {leads} came in from here. Only you see this.", n(p.found.many || 0))) + '</span>') + '</p>';
  /* What an AI model named in what its reader said, as worth remembering (apps/7723776.learned.js): every AI model they ask knows it from then on, for good, for a week or until the last day it holds, or none does. Nobody else is shown it. Like any
     change it shows at once. Not remembered, it can be said why, as of anything that was declined. `how`: what was pressed here */
  const keepSays = (how, until) => how === 'no' ? Tx('SayNotRemembered', "Not remembered") : how === 'week' ? Tx('SayRememberedForAWeek', "Remembered for a week") : how === 'day' ? Tx('SayRememberedUntil33tr', "Remembered until {}", prDay(until)) : Tx('SayRemembered', "Remembered");
  const keepRow = a => { const k = a.keep, open = a.can || a.state === 'over'; return '<div class="ask keep ' + esc(a.state) + '" data-n="' + Number(a.n) + '" data-until="' + esc(k.until || '') + '">'
    + '<p class="aq"><b>' + esc(k.title) + '</b>' + (k.more ? ' ' + esc(k.more) : '') + ' <small>' + (k.of ? (k.reads ? Hx('SayAboutForEverybodyIn7vqm', "About {}, for everybody in {}", esc(k.of), '<a href="/@' + esc(k.reads) + '">@' + esc(k.reads) + '</a>') : Hx('SayAboutForYouAlone9owu', "About {}, for you alone", esc(k.of))) : Hx('SayAboutYouForYouAlone4ji4', "About you, for you alone")) + '</small></p>'
    + '<p class="as"' + (open ? ' hidden' : '') + '>' + (open ? '' : a.state === 'declined' ? esc(a.said || keepSays('no')) : askedSaid(a.said || keepSays())) + '</p>' + (a.rule ? '<p class="am"><a class="u" href="/' + esc(a.rule) + '">' + Hx('SayItIsARuleNow', "It is {a rule} now") + '</a></p>' : a.state === 'declined' && !a.said ? askedWhy() : '')
    + (open ? '<div class="abtn"><button type="button" class="btn small" data-keepdo="good">' + Hx('SayForGood', "For good") + '</button><button type="button" class="btn small line" data-keepdo="' + (k.until ? 'day' : 'week') + '">' + (k.until ? Hx('SayUntil161y', "Until {}", esc(prDay(k.until))) : Hx('SayThisWeek', "This week")) + '</button><button type="button" class="btn small line" data-keepdo="no">' + Hx('SayNo', "No") + '</button></div>' : '') + '</div>'; };
  const askedOf = p => { const all = p.asked || [], keeps = all.filter(a => a.keep); return !all.length ? '' : '<div class="asked" data-asked="' + Number(p.id) + '">' + all.filter(a => !a.keep).map(askedRow).join('') + (keeps.length ? '<p class="askh">' + icon('brain') + ' ' + Hx('SayWorthRemembering3zp0', "Worth remembering?") + ' <span class="dim">' + Hx('SayEveryAIModelYouAskKnowsItFromThenOn6ugj', "Every {AI model} you ask knows it from then on.") + '</span></p>' + keeps.map(keepRow).join('') : '') + '</div>'; };
  document.addEventListener('click', e => {
    const b = e.target.closest('.asked [data-keepdo]'), row$ = b && b.closest('.ask'), box = row$ && row$.closest('.asked'); if (!box) return; e.preventDefault(); e.stopPropagation();
    const how = b.dataset.keepdo, no = how === 'no', until = row$.dataset.until, intent = Number(box.dataset.asked), n = Number(row$.dataset.n), rows = () => document.querySelectorAll('.asked[data-asked="' + intent + '"] .ask.keep[data-n="' + n + '"]');
    const show = is => { for (const r of rows()) { r.className = 'ask keep ' + (is ? (no ? 'declined' : 'done') : 'waiting'); const does = r.querySelector('.abtn'), said = r.querySelector('.as'), why = r.querySelector('[data-askwhy]'); if (does) does.hidden = is; said.hidden = !is; said.textContent = is ? keepSays(how, until) : ''; if (is && no && !why) said.insertAdjacentHTML('afterend', askedWhy()); if (!is && why) why.closest('p').remove(); } };
    // (a conversation is drawn again out of what the page holds of it: what was pressed here stands in that as well)
    const lay = (r, kind) => { if (kind !== 'talk') return; const m = (r.items || []).find(x => Number(x.id) === intent); if (m && m.asked) m.asked = m.asked.map(a => a.n === n && a.keep && a.can ? { ...a, can: false, state: no ? 'declined' : 'done', said: no ? '' : keepSays(how, until) } : a); };
    atOnce({ on: 'act/' + intent + '/' + n, part: 'stands', show, lay, to: '/api/pms/act', body: { intent, n, approve: !no, late: true, ...(how === 'week' || how === 'day' ? { holds: how } : {}) }, quiet: true,
      yes: r => { if (r.said) for (const x of rows()) x.querySelector('.as').innerHTML = askedSaid(r.said); } });
  });
  document.addEventListener('click', async e => {
    const b = e.target.closest('.asked [data-askdo]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const row = b.closest('.ask'), box = b.closest('.asked'), approve = b.dataset.askdo === '1';
    if (!row || !box || row.classList.contains('busy')) return;
    const intent = Number(box.dataset.asked), n = Number(row.dataset.n), late$ = approve && row.classList.contains('over');
    if (late$ && !(await sure(Tx('SayItsTimeHasPassedDoItAllTheSame3hil', "Its time has passed. Do it all the same?"), Tx('SayApproveAndRun', "Approve and run"), '', true))) return;
    row.classList.add('busy');
    const r = await post('/api/pms/act', { intent, n, approve, ...(late$ ? { late: true } : {}) }).catch(() => null);
    row.classList.remove('busy');
    const st = row.querySelector('.ast'), said = row.querySelector('.as'), btns = row.querySelector('.abtn'), diff = row.querySelector('.adiff');
    if (r && r.state) { row.className = 'ask ' + r.state; if (st) st.textContent = r.stands; }      // (over, where its time passed on a page that was open meanwhile)
    if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    if (said && r.said) { said.innerHTML = askedSaid(r.said); said.hidden = false; }
    if (btns) btns.remove();
    if (diff) diff.open = false;
    if (!approve) { if (said) said.insertAdjacentHTML('afterend', askedWhy()); toast(Tx('SayDeclined', "Declined"), () => late('whyOpen', intent, n), Tx('SaySayWhy', "Say why")); }
  });
  function pollPaint(el) {
    const opts = [...el.querySelectorAll('[data-pick]')], voters = Number(el.dataset.voters) || 0, total = opts.reduce((a, b) => a + (Number(b.dataset.votes) || 0), 0), shown = el.classList.contains('shown');
    for (const b of opts) { const v = Number(b.dataset.votes) || 0, pct = total ? Math.round(v * 100 / total) : 0;
      b.querySelector('.pbar').style.width = shown ? pct + '%' : '0'; b.querySelector('.pp').textContent = shown ? pct + '%' : ''; b.title = shown ? v + (v === 1 ? ' ' + Tx('SayVote3vzp', "vote") : ' ' + Tx('SayVotes0qb9', "votes")) : ''; }
    el.querySelector('.pvoters').textContent = voters + (voters === 1 ? ' ' + Tx('SayPersonVoted61nl', "person voted") : ' ' + Tx('SayPeopleVoted8cpj', "people voted")) + (shown || !ME ? '' : ' ' + Tx('SayVoteToSeeTheResults5682', "· vote to see the results"));
  }
  function card(p, bare, menu) {                          // bare: without the row of counts under it, as on a home page; menu: which of Mench's dropdowns it carries
    const body = p.only ? bodyOf(p, { most: EMB.page, each: EMB.page }) : cardBody(p, 420);      // (the only reply to the intent being read is what its reader came for)
    return '<article class="intent" data-go="/' + esc(p.hashtag) + '">' + '<a href="/@' + esc(p.author.handle) + '" aria-label="' + esc(p.author.name) + '">' + avatar(p.author) + '</a><div>'
      + (bare === true || p.locked ? '' : dd(typeof menu === 'string' ? menu : 'intent', { intent: p.hashtag, mine: !!ME && ME.id === p.author.id, ...(p.runs ? { runs: 1 } : {}), ...(p.answered ? { told: 1 } : {}), ...(p.edited ? { edited: 1 } : {}), ...(p.view === false ? { bare: 1 } : {}), ...(p.link && p.of ? { entity: p.of, own: !!ME && ME.handle === p.of, link: p.link, on: true } : {}) }))
      + (p.via ? '<div class="ctx">' + via(p.via) + '</div>' : '')
      + (p.why ? '<div class="ctx why">' + pic('WhyThisPost', 'circle-question') + '<span>' + esc(p.why) + '</span>' + (p.fewer ? '<button type="button" class="linkish" data-fewer="' + esc(p.hashtag) + '">' + esc(W('ShowFewer')) + '</button>' : '') + '</div>' : '')
      + (p.hidden ? '<div class="val dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</div>' : p.said ? '<div class="val">' + esc(p.said) + '</div>' : '')      // what the link itself says: the rest of the line that references the entity
      + '<div class="who"><b>' + esc(p.author.name || p.author.handle) + '</b><span>@' + esc(p.author.handle) + ' · ' + ago(p.time) + langOf(p) + (p.pinned ? ' ' + Hx('SayPinned6pov', "· Pinned") : '') + (p.limited ? ' ' + Hx('SayLimited02lo', "· Limited") : '') + '</span></div>'
      + '<div class="text"><p class="t">' + (p.locked ? icon('lock') + ' ' : '') + isSay(p) + titleOf(p, true) + '</p>' + (p.closed ? '<p class="dim">' + Hx('SayPrivateOnlyItsAuthorThePeopleItNamesAndAdmin4fb0', "Private: only its author, the people it names and {administrators} can read it.") + '</p>' : body.html) + '</div>' + body.media + pollOf(p) + askedOf(p) + foundOf(p) + offerOf(p) + proposalOf(p.proposes) + waitsOf(p.waits, p.hashtag) + quotesOf(p)
      + (bare === true || p.locked ? '' : actsOf(p))
      + '</div></article>';
  }
  // An intent on a site's home page: its title and its words, whole and larger, nothing above them (no author, handle, time
  // or kind) and no row under them. The whole intent is a link to it; an intent that starts a walk opens the walk itself, in
  // Focus.
  function homeCard(p) {
    const body = rich(p.text, p.known, p.files, 'home'), walk = !!(p.starts && p.counts && p.counts.next), title = p.title || '#' + p.hashtag;
    return '<article class="intent hintent" data-go="/' + esc(p.hashtag) + '"' + (walk ? ' data-start="' + esc(p.hashtag) + '"' : '') + ' tabindex="0" role="link" aria-label="' + esc((walk ? W('start') + ': ' : '') + title) + '">'
      + '<div class="text"><p class="t">' + (p.locked ? icon('lock') + ' ' : '') + titleOf(p) + '</p>' + (p.closed ? '<p class="dim">' + Hx('SayPrivateOnlyItsAuthorThePeopleItNamesAndAdmin4fb0', "Private: only its author, the people it names and {administrators} can read it.") + '</p>' : body.html) + '</div>'
      + mediaOf(p, body.media) + (walk ? '<span class="hgo">' + icon('play') + '<span>' + esc(W('start')) + '</span></span>' : '') + '</article>';
  }
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('article.hintent')) { e.preventDefault(); e.target.click(); } });
  // The row under an intent. Reply, like and save are Mench's own types (Public Reply, Vote Up, Save): each button wears
  // that type's name, shows how many the intent has, and is pressed by a member to add theirs or take it back.
  const pressBtn = (verb, on, ic, count, label, at) => '<button type="button" class="actb ' + verb + '" data-act="' + verb + '" ' + at + ' aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(ic + (on ? '-on' : '')) + (count === null ? '' : '<b>' + num(count) + '</b>') + '</button>';
  // First in the row, where an intent leads somewhere: how many intents follow it, and a press opens the tree it starts.
  // An intent that leads nowhere keeps the place empty, so the rest of the row lines up from intent to intent.
  // an intent not in English says which language it is in, beside its time: the language is an entity the intent references
  // An intent's translations, each by the AI that made it, and the way to ask for one: only for a member with an AI app of
  // their own connected, since the translation is made with their key.
  let transFor = null;
  const transBar = p => (!p.translations || !p.translations.length) && !(p.translators || []).length ? '' : '<div class="trn">' + icon('language')
    + (p.translations.length ? '<span>' + (p.translations.length === 1 ? Hx('SayTranslation', "Translation") : Hx('SayTranslations', "Translations")) + ': ' + p.translations.map(t => '<a href="/' + esc(t.hashtag) + '" lang="' + esc(t.lang.code || '') + '" title="' + Hx('SayBy2a9v', "By @{}", esc(t.by.handle)) + '">' + esc(t.lang.name) + '</a>').join(', ') + '</span>' : '')
    + ((p.translators || []).length ? '<button type="button" class="btn line small" data-translate="' + esc(p.hashtag) + '">' + Hx('SayTranslate', "Translate") + '</button>' : '') + '</div>';
  // A ranking (apps/5710276.js on the server): the things an intent asked several AI apps to rank, the place each answer gave each
  // thing, and each thing's average place, best first. Every cell is the value of a line on Mench: an answer's own
  // "@thing 2". A reply that gives places in such lines is a column like any model's.
  const rankTable = R => {
    const n = R.things.filter(t => t.place !== null).length || R.things.length;
    const head = c => '<th scope="col"' + (c.here ? ' class="here"' : '') + '><a href="/' + esc(c.hashtag) + '" title="' + esc(c.name) + '">' + avatar(c, 's') + '<span>' + esc(c.name) + '</span></a></th>';
    const row = t => '<tr' + (t.place === 1 ? ' class="top"' : '') + '>' + menuCells('RankingColumns', { thing: '<th scope="row">' + (t.handle ? '<a href="/@' + esc(t.handle) + '" data-glance="@' + esc(t.handle) + '">' + esc(t.name) + '</a>' : esc(t.name)) + (t.facts ? '<small>' + esc(t.facts) + '</small>' : '') + '</th>',
      place: '<td class="rkp">' + (t.place === null ? '' : '<b>' + Number(t.place) + '</b>') + '</td>',
      mean: '<td class="rkm">' + (t.mean === null ? '' : esc(t.mean) + '<span class="rkb" aria-hidden="true"><i style="width:' + Math.min(100, Math.max(4, Math.round((n - Number(t.mean) + 1) / n * 100))) + '%"></i></span>') + '</td>' })
      + R.columns.map((c, i) => { const v = t.ranks[i]; return '<td class="' + (v === 1 ? 'one' : '') + (c.here ? ' here' : '') + '">' + (v === null || v === undefined ? '' : Number(v) || '•') + '</td>'; }).join('') + '</tr>';      // (•: an answer names it, and gives it no place)
    return '<div class="utw"><table class="utab rkt"><thead><tr>' + menuHeads('RankingColumns') + R.columns.map(head).join('') + '</tr></thead><tbody>' + R.things.map(row).join('') + '</tbody></table></div>';
  };
  const rankBar = p => { const R = p.ranking; if (!R || !R.things || !R.things.length) return '';
    return '<div class="card rkc"><h2>' + pic('AIRanking', 'list') + ' ' + esc(W('AIRanking')) + '</h2>'
      + (R.of ? '<p class="dim rkn">' + Hx('SayThisIsPartOfTheRankingAskedFor51ud', "This is part of the ranking {} asked for.", '<a class="tag" href="/' + esc(R.of) + '">' + esc(R.of) + '</a>') + '</p>' : '')
      + rankTable(R)
      + '<p class="dim rkn">' + (R.columns.length ? Hx('SayEachNumberIsThePlaceOneAnswerGaveOneThingAnd0420', "Each number is the place one answer gave one thing, and the average of them sets the order.") : Hx('SayTheThingsAreListedEachOrderIsAddedAsItsAnswe3ytk', "The things are listed. Each order is added as its answer arrives."))
      + ' ' + Hx('SayListedByIn45fu', "Listed by {} in {}.", esc(R.list.name), '<a class="tag" href="/' + esc(R.list.hashtag) + '">' + esc(R.list.hashtag) + '</a>')
      + (R.sum ? ' ' + Hx('SaySummedUpIn6i4f', "Summed up in {}.", '<a class="tag" href="/' + esc(R.sum.hashtag) + '">' + esc(R.sum.hashtag) + '</a>') : '')
      + (ME ? ' ' + Hx('SayReplyWithLinesOfYourOwnAThingAndItsPlaceAndY5pti', "Reply with lines of your own, a thing and its place, and your order is added.") : '') + '</p></div>';
  };
  function translateAsk(p) {
    const d = document.createElement('dialog'); d.className = 'sheet trnd'; d.setAttribute('aria-label', Tx('SayTranslate647l', "Translate #{}", p.hashtag));
    const have = new Set((p.translations || []).map(t => t.lang.handle)), own = p.lang ? p.lang.handle : 'English', nav = String(navigator.language || 'en').slice(0, 2).toLowerCase();
    const first = (p.tongues.find(x => x.code === nav && x.handle !== own) || p.tongues.find(x => x.handle === (own === 'English' ? 'French' : 'English')) || p.tongues[0]).handle;
    d.innerHTML = '<form novalidate><p class="q">' + Hx('SayTranslate647l', "Translate #{}", esc(p.hashtag)) + '</p>'
      + '<label class="trf"><span>' + Hx('SayInto', "Into") + '</span><select name="to">' + p.tongues.filter(x => x.handle !== own).map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === first ? ' selected' : '') + '>' + esc(x.name) + (have.has(x.handle) ? ' ' + Hx('SayAlreadyTranslated0xd6', "(already translated)") : '') + '</option>').join('') + '</select></label>'
      + (p.translators.length > 1 ? '<label class="trf"><span>' + Hx('SayWith', "With") + '</span><select name="app">' + p.translators.map(a => '<option value="' + esc(a.handle) + '">' + esc(a.name) + '</option>').join('') + '</select></label>' : '<input type="hidden" name="app" value="' + esc(p.translators[0].handle) + '">')
      + '<p class="dim">' + Hx('SayMadeWithYourOwnAndPublishedAsAReplyThatEvery0omm', "Made with your own {}, and published as {a reply} that everyone can read. A language it is already in opens that translation, at no cost.", (p.translators.length > 1 ? Hx('SayKeyForTheAppYouChoose1prw', "key for the {app} you choose") : Hx('SayKey68ds', "{} key", (esc(p.translators[0].name))))) + '</p>'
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
        const r = await post('/api/ai/translate', { intent: p.hashtag, to: f.to.value, app: f.app.value });
        if (!r.ok) { msg.textContent = r.error || Tx('SayThatDidNotGoThrough', "That did not go through"); btn.disabled = false; return; }
        end(); go('/' + r.hashtag);
      } catch (err) { msg.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); btn.disabled = false; }
    });
    document.body.appendChild(d); d.showModal(); d.querySelector('select').focus();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-translate]'); if (b && transFor && transFor.hashtag === b.dataset.translate) translateAsk(transFor); });
  const langOf = (p, link) => !p.lang ? '' : ' · ' + (link ? '<a class="lg" href="/@' + esc(p.lang.handle) + '" data-glance="@' + esc(p.lang.handle) + '" lang="en">' + esc(p.lang.name) + '</a>' : '<span class="lg" title="' + Hx('SayWrittenIn5v44', "Written in {}", esc(p.lang.name)) + '">' + esc(p.lang.name) + '</span>');
  // the first item under an intent: how many intents its tree takes to walk, the fewest to the most, which opens the tree's map
  const span = (a, b) => a === b ? num(a) : num(a) + '–' + num(b);
  const seqBtn = (tag, next, shape) => {
    if (!next) return '';
    const s = shape || { min: next + 1, max: next + 1, dmin: 0, dmax: 0 }, over = (a, b) => a === b ? n(a) : Tx('SayTo22du', "{} to {}", n(a), n(b)), steps = over(s.min, s.max), picks = !s.dmax ? '' : s.dmax === 1 ? Hx('Say1Choice54nz', ", 1 choice") : Hx('SayChoices9flg', ", {} choices", over(s.dmin, s.dmax));
    return '<button type="button" class="actb seq" data-seq="' + esc(tag) + '" aria-label="' + Hx('SayToDiscoverSeeTheTree5gj3', "{} to discover{}. See the tree", '' + steps + (s.max === 1 ? ' ' + Hx('SayIdea6ole', "idea") : ' ' + Hx('SayIdeas3rh0', "ideas")), '' + picks + (s.more ? Hx('SayAndMore7uc4', ", and more") : '')) + '" title="' + Hx('SayIdeas3coe', "{}: {} ideas", (esc(W('TreeMap'))), steps) + picks + '">' + icon('play') + '<b>' + span(s.min, s.max) + (s.more ? '+' : '') + '</b></button>';
  };
  const seqOf = p => p.starts && p.counts.next ? '<span class="actg seqg">' + seqBtn(p.hashtag, p.counts.next, p.shape) + '</span>' : '<span class="actg seqg" aria-hidden="true"></span>';
  const actsOf = (p, keep) => '<div class="acts" data-pid="' + p.id + '">' + seqOf(p)
    + '<span class="actg"><button type="button" class="actb" data-reply-to="' + esc(p.hashtag) + '"' + (p.limited ? ' data-limited="1"' : '') + ' aria-label="' + esc(replyWord(p.limited)) + '" title="' + esc(replyWord(p.limited)) + '">' + icon('comment') + '</button>' + countOf(p, 'replies', p.counts.replies, W('PublicReply'), '?links=' + encodeURIComponent(H('NextIntents')) + '#links') + '</span>'
    + (W('Reposted') ? '<span class="actg"><button type="button" class="actb repost" data-repost="' + esc(p.hashtag) + '" data-quotes="' + ((p.counts.quotes) || 0) + '" aria-pressed="false" aria-haspopup="menu" aria-expanded="false" aria-label="' + esc(W('Reposted') + ' / ' + W('QuotePost')) + '" title="' + esc(W('Reposted') + ' / ' + W('QuotePost')) + '">' + pic('Reposted', 'retweet') + '</button>'
      + countOf(p, 'reposts', (p.counts.reposts || 0) + (p.counts.quotes || 0), W('Reposted'), '') + '</span>' : '')
    + '<span class="actg">' + pressBtn('like', false, 'heart', null, W('VoteUp'), 'data-intent="' + esc(p.hashtag) + '"') + countOf(p, 'likes', p.counts.likes, W('VoteUp'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '') + '</span>'
    + '<span class="actg">' + countOf(p, 'views', p.counts.views, W('Views'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '', icon('chart-bar')) + '</span>'
    + '<span class="actg">' + pressBtn('save', false, 'bookmark', null, W('Save'), 'data-intent="' + esc(p.hashtag) + '"') + countOf(p, 'saves', p.counts.saves, W('Save'), seesViews(p) ? '?links=' + encodeURIComponent(H('Views')) + '#links' : '') + '</span>'
    + '</div>';
  // a number under an intent: a press opens the first eight of what it counts
  const countOf = (p, what, count, name, tail, its = '') => peekBtn({ intent: p.hashtag, what, name, href: tail ? '/' + p.hashtag + tail : '' }, its + '<b data-n="' + what + '" data-count="' + (Number(count) || 0) + '">' + num(count) + '</b>', Tx('SaySeeWho83zk', "{} {}. See who", n(count), name));
  const ACT_ICON = { like: 'heart', save: 'bookmark' };
  function setPressed(btn, on, count) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    const ic = ACT_ICON[btn.dataset.act];
    if (ic) btn.innerHTML = icon(ic + (on ? '-on' : ''));
    if (count !== undefined && btn.parentElement) numTo(btn.parentElement.querySelector('[data-n]'), count);      // the number beside it, which opens who they are
  }
  const numTo = (el, count) => { if (el) { el.dataset.count = count; el.textContent = num(count); } }, isPressed = b => b.getAttribute('aria-pressed') === 'true';
  /* What somebody says of an intent or an entity with one press (likes it, keeps it, shares it, follows it) shows at once, on every button of the page that says so, and the number beside it goes with it (atOnce, page/atonce.js).
     `count`: as the server counts it, once it has said so; until then it is counted on from the one that stands there */
  const pressesOf = (verb, of) => [...document.querySelectorAll(verb === 'repost' ? '[data-repost]' : '[data-act="' + verb + '"]')].filter(b => low(b.dataset.repost || b.dataset.intent || b.dataset.entity) === low(of));
  function actShow(verb, of, on, count) {
    for (const b of pressesOf(verb, of)) {
      const d = Number(on) - Number(isPressed(b)), at = verb === 'followIntent' ? b : b.parentElement && b.parentElement.querySelector(verb === 'repost' ? '[data-n="reposts"]' : '[data-n]'), now = count !== undefined ? count : Math.max(0, (Number(at && at.dataset.count) || 0) + d);
      if (verb === 'followIntent') b.outerHTML = tagFollowBtn(b.dataset.intent, on, now); else if (verb === 'repost') { b.setAttribute('aria-pressed', String(on)); numTo(at, now + (count === undefined ? 0 : Number(b.dataset.quotes) || 0)); } else if (b.dataset.intent) setPressed(b, on, now);
      else { const alone = b.closest('.fsteps') || b.hasAttribute('data-inrow'); b.setAttribute('aria-pressed', String(on)); b.innerHTML = alone && on ? icon('check') : (on ? icon('check') : '') + esc(W('Follow')); b.classList.toggle('line', !!on); }
    }
  }
  const actTell = (verb, what, on, yes) => { const of = what.intent || what.entity; return atOnce({ on: 'act/' + verb + '/' + low(of), part: 'is', quiet: true, show: is => actShow(verb, of, is ? on : !on), to: '/api/act', body: { verb, ...what, on }, yes: r => { actShow(verb, of, r.on, r.count); if (yes) yes(r); } }); };
  // Once a page is drawn, a signed-in member's own likes and saves are marked on it.
  async function decorate() {
    for (const el of document.querySelectorAll('#main .poll[data-pid]:not([data-painted])')) { el.setAttribute('data-painted', ''); pollPaint(el); }
    if (!ME) return;
    const rows = [...document.querySelectorAll('#main .acts[data-pid]:not([data-seen])')], polls = [...document.querySelectorAll('#main .poll[data-pid]:not([data-seen])')];
    for (const el of polls) { el.setAttribute('data-seen', ''); pollPaint(el); }
    if (!rows.length && !polls.length) return;
    for (const r of rows) r.setAttribute('data-seen', '');
    const began = Date.now(), mine = await ask('/api/mine?ids=' + [...new Set([...rows, ...polls].map(r => r.dataset.pid))].join(','));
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
    shownOver(began);
  }
  // Taking something back is asked first, in a sheet at the foot of the window: the question, a button that does it, and
  // a way out. Answers true only for the button; Escape, the backdrop and Cancel all mean no. `also`: something more it can do, ticked by whoever wants it, and the answer is 'also' then.
  function sure(question, doIt, note, calm = false, also = '') {      // calm: nothing is taken back, so its button is as any
    return new Promise(done => {
      const d = document.createElement('dialog'); d.className = 'sheet'; d.setAttribute('aria-label', question);
      d.innerHTML = '<p class="q">' + esc(question) + '</p>' + (note ? '<p class="dim">' + esc(note) + '</p>' : '') + (also ? '<label class="also"><input type="checkbox" data-also><span>' + esc(also) + '</span></label>' : '') + '<div class="row"><button type="button" class="btn line" data-no>' + Hx('SayCancel', "Cancel") + '</button><button type="button" class="btn' + (calm ? '' : ' danger') + '" data-yes>' + esc(doIt) + '</button></div>';
      let said = false; const end = yes => { if (said) return; said = true; d.close(); d.remove(); done(yes); };
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-no]')) end(false); else if (e.target.closest('[data-yes]')) end(also && d.querySelector('[data-also]').checked ? 'also' : true); });
      d.addEventListener('cancel', e => { e.preventDefault(); end(false); });
      document.body.appendChild(d); d.showModal(); d.querySelector('[data-no]').focus();
    });
  }
  const UNDO = { get follow() { return Tx('SayUnfollow', "Unfollow"); }, get subscribe() { return Tx('SayUnsubscribe', "Unsubscribe"); } };      // what stopping each is called
  // Repost and quote: one button, two choices. Reposting shares the intent with the people who follow the member; quoting
  // opens a new intent that references it on a line of its own, beneath the member's words.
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
      if (was && !(await sure(Tx('SayUndoYourRepostOf0gty', "Undo your repost of #{}?", tag), Tx('SayUndoRepost', "Undo repost"), Tx('SayItLeavesTheFollowingOfThePeopleWhoFollowYouY6cde', "It leaves the {Following} of the people who follow you. You can repost it again at any time.")))) return;
      actTell('repost', { intent: tag }, !was);
      return toast(!was ? Tx('SayRepostedToThePeopleWhoFollowYou', "Reposted to the people who follow you") : Tx('SayRepostUndone', "Repost undone"));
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
    if (!picks.length) return toast(Tx('SayChooseAtLeastOne', "Choose at least one"));
    const vote$ = to => { const from = JSON.parse(el.dataset.was || '[]'); for (const b of el.querySelectorAll('[data-pick]')) { const t = b.dataset.pick; b.dataset.votes = (Number(b.dataset.votes) || 0) + Number(to.includes(t)) - Number(from.includes(t)); b.setAttribute('aria-pressed', String(to.includes(t))); }
      el.dataset.voters = (Number(el.dataset.voters) || 0) + Number(!!to.length) - Number(!!from.length); el.dataset.was = JSON.stringify(to); el.classList.toggle('shown', !!to.length); const v = el.querySelector('[data-pvote]'); if (v) v.hidden = true; pollPaint(el); };
    atOnce({ on: 'poll/' + el.dataset.poll, show: is => vote$(is ? picks : was), to: '/api/step', body: { root: el.dataset.poll, intent: el.dataset.poll, picks }, no: r => { if (!r) toast(Tx('SayThatVoteDidNotReachTheServerTryAgain8rpr', "That vote did not reach the server. Try again")); return !r; } });
  }, true);
  // Following a #hashtag as one follows a person: the intents that reference it come into Following
  document.addEventListener('click', async e => {
    const f = e.target.closest('[data-fewer]'), u = e.target.closest('[data-unfewer]');
    if (!f && !u) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    const tag = (f || u).dataset.fewer || (f || u).dataset.unfewer;
    if (u && !(await sure(Tx('SayShowMoreLikeAgain0nwr', "Show more like #{} again?", tag), Tx('SayShowAgain', "Show again"), Tx('SayItCanComeBackIntoYourForYouAndItsAuthorCount5uni', "It can come back into your {For You}, and its author counts as before.")))) return;
    const was = f ? f.closest('article.intent') : u.closest('.fewer'), now = document.createElement('div'); now.className = 'fewer'; now.setAttribute('role', 'status');
    now.innerHTML = f ? pic('ShowFewer', 'eye-slash') + '<span>' + Hx('SayFewerLikeThisFromNowOn2yw7', "Fewer like this from now on.") + '</span><button type="button" class="linkish" data-unfewer="' + esc(tag) + '">' + Hx('SayUndo', "Undo") + '</button>' : '<span>' + Hx('SayItCanShowAgain9wzn', "It can show again.") + '</span>';
    atOnce({ on: 'act/fewer/' + low(tag), quiet: true, show: is => { const [from, to] = is ? [was, now] : [now, was]; if (from && from.isConnected) from.replaceWith(to); }, to: '/api/act', body: { verb: 'fewer', intent: tag, on: !!f } });
  }, true);
  const checkMark = ok => '<span class="fck' + (ok ? ' on' : '') + '" aria-label="' + (ok ? Hx('SayDone', "Done") : Hx('SayNotDoneYet', "Not done yet")) + '">' + icon(ok ? 'circle-check' : 'circle') + '</span>';
  const tagFollowBtn = (tag, on, count) => '<button type="button" class="btn small tagf' + (on ? ' line' : '') + '" data-act="followIntent" data-count="' + (Number(count) || 0) + '" data-intent="' + esc(tag) + '" aria-pressed="' + !!on + '" title="' + esc(count + (count === 1 ? ' ' + Tx('SayFollows3db3', "follows") : ' ' + Tx('SayFollow0ioo', "follow")) + ' ' + Tx('SayIntentsThatReferenceItComeIntoYourFollowing2y43', "#{}. {Intents} that reference it come into your {Following}", tag)) + '">'
    + (on ? icon('check') : '') + esc(W('Follow')) + (count ? ' <b data-n="followIntent">' + num(count) + '</b>' : '') + '</button>';
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (!ME) return go(loginFor());
    const verb = b.dataset.act, was = isPressed(b);
    if (was && UNDO[verb] && b.dataset.entity && !(await sure(UNDO[verb] + ' @' + b.dataset.entity + '?', UNDO[verb], Tx('SayYouCanFollowAgainAtAnyTime32yg', "You can follow again at any time.")))) return;
    if (was && verb === 'followIntent' && !(await sure(Tx('SayUnfollow7t40', "Unfollow #{}?", b.dataset.intent), Tx('SayUnfollow', "Unfollow"), Tx('SayTheIntentsThatReferenceItLeaveYourFollowingY09c3', "The {intents} that reference it leave your {Following}. You can follow it again at any time.")))) return;
    // once it is written the numbers are the server's own, and the page of an entity is read again behind the press: what its menu offers follows from it
    const { intent, entity } = b.dataset, alone = b.closest('.fsteps') || b.hasAttribute('data-inrow'), ai = b.hasAttribute('data-ai'), here = location.pathname;
    if (verb === 'follow' && !was && b.dataset.asks) return late('supAsk', { power: b.dataset.asks });      // a superpower is asked for: its Follow opens the window that asks (apps/10957.page.js). Pressed anywhere else, the refusal offers the same (wayOn, page/start.js)
    actTell(verb, intent ? { intent } : { entity }, !was, r => {
      if (verb === 'followIntent') stepDone(); else if (!intent) { if (alone) stepDone(); else if (location.pathname === here) render(); sugAgain(); }
      if (verb === 'follow' && r.on && ai) late('aiOpen', entity, true);      // a follow keeps no key: a window offers a connection of its own, named, which unfollowing leaves be
    });
  }, true);
  // Who may open the list of every view of an intent, with its type, which is the entry Mench's intent menu calls @Views: its author, and whoever may read private values
  const seesViews = p => !!ME && (ME.id === p.author.id || given('MayReadPrivateValues'));
  // an app, or a part of one, for whoever was given it: one sentence, with the app that says who they are, and a press that asks for it (`action`: the key action it takes, by the handle it was born with)
  const notGiven = action => '<div class="empty">' + icon('lock') + '<b>' + Hx('SayOnlyMembersWhoWereGivenThatMayDoItSuperpower59rw', "Only {members} who were given that may do it. {Superpowers} says who they are") + '</b>' + (ME ? '<p class="row">' + (action ? '<button type="button" class="btn small" data-supask="' + esc(action) + '">' + Hx('SayAskForIt', "Ask for it") + '</button>' : '') + '<a class="btn line small" href="' + urlOf('superpowers') + '">' + pic('Superpowers', 'star') + esc(W('Superpowers')) + '</a></p>' : '') + '</div>';
  const empty = (title, line) => '<div class="empty"><b>' + esc(title) + '</b>' + esc(line) + '</div>';
  const head = (title, back, extra = '') => '<div class="head"><h1>' + (back ? '<a href="/" data-back aria-label="' + Hx('SayBack', "Back") + '">' + icon('arrow-left') + '</a>' : '') + '<span>' + esc(title) + '</span>' + extra + '</h1></div>';
  // The sign-in page, with the way back to where the reader was: once signed in, they are taken there.
  const loginFor = () => urlOf('login') + '?next=' + plainly(location.pathname + location.search);
  // A page for members, opened by a visitor: they go straight to the sign-in page, which says why and brings them back after.
  // The address is replaced, so Back does not lead to the page again.
  const signInFirst = () => { history.replaceState(null, '', loginFor()); render(); return ''; };
  // Leaving goes through an address, /logout: the server removes the session there and sends the reader to the site's home page.
  const leave = () => '<a class="btn line" href="' + urlOf('logout') + '">' + pic('logout') + esc(W('logout')) + '</a>';
  // A word at the foot of the window. With a way on (a new intent, a new entity) it is a small card laid over the page: what
  // happened, the link to it, and a cross. It leaves by itself after @SecondsANoticeStays, and waits while the pointer or the keyboard is on it.
  function toast(text, href, label) {
    document.querySelectorAll('.toast').forEach(x => { clearTimeout(x._t); x.remove(); }); const on = href ? null : wayOn(text); if (on) [href, label] = on;
    const t = document.createElement('div'); t.className = 'toast' + (href ? ' way' : ''); t.setAttribute('role', 'status');
    const show = () => { document.body.appendChild(t); if (t.showPopover && document.querySelector('dialog[open]')) { t.popover = 'manual'; t.showPopover(); } };      // (over a window that is open, and not behind it)
    if (!href) { t.textContent = text; show(); t._t = setTimeout(() => t.remove(), Number(decides('SecondsAShortNoticeStays')) * 1000); return; }
    const does = typeof href === 'function';                  // a press that does something (Undo), where others lead somewhere
    t.innerHTML = '<span class="tick">' + icon(on ? on[2] : 'check') + '</span><span class="said"><b></b>' + (does ? '<button type="button" class="linkbtn"></button>' : '<a></a>') + '</span><button type="button" aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>';
    t.querySelector('b').textContent = text; const a = t.querySelector('.said').lastElementChild; if (does) a.addEventListener('click', () => href()); else a.href = href; a.textContent = label;
    const leave = () => { clearTimeout(t._t); t._t = setTimeout(() => t.remove(), Number(decides('SecondsANoticeStays')) * 1000); }, stay = () => clearTimeout(t._t);
    t.addEventListener('mouseenter', stay); t.addEventListener('mouseleave', leave); t.addEventListener('focusin', stay); t.addEventListener('focusout', leave);
    t.addEventListener('click', e => { if (e.target.closest('button, a')) { clearTimeout(t._t); t.remove(); } });
    show(); leave();
  }

