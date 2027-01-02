  /* Business Model (apps/9884071.js): the business model canvas of one space: nine blocks (@BusinessModelBlocks), each with what it asks and the intents of that space in it. Whoever runs the space writes into a block right where it stands,
     a line for each intent, moves one to another block or another place, takes it off, brings in what stands on the canvas of another space, and has their own AI model fill in the blocks from their own words. Whoever opens the space reads it.

     On a wide screen the blocks stand as the canvas is drawn, or a column each (@CanvasLayouts), whichever its reader chose last (ME.kept); on a narrow one, one under the other. The space stands in the address. A block is drawn once: what
     changes is what stands in it, so whatever somebody is typing stays (bmLists). */
  const bmNow = { r: null, queue: Promise.resolve(), wait: [], held: '' };      // what the server said last; what is on its way to it, one after the other, with the lines that are; and the hashtag that is being dragged
  const bmHome = () => ((bmNow.r || {}).space || {}).handle || '', bmAt = space => appPath('businessmodel') + (space ? '/@' + space : ''), bmLayout = () => (menuEntry('CanvasLayouts', (ME && ME.kept || {}).canvas) || menuChoices('CanvasLayouts')[0] || {}).key || 'canvas';
  const bmBlocks = () => menuKids('BusinessModelBlocks').map(e => ({ ...e, key: e.key || low(e.handle), its: [], ...((bmNow.r.blocks || {})[e.handle] || {}) })).filter(b => (bmNow.r.blocks || {})[b.handle]);

  // One intent in a block: its words, and, for whoever changes the canvas, what can be done with it. A list of choices of the device's own, so a finger and a keyboard have them as well as a pointer
  function bmItem(b, x, may) {
    const name = esc(x.title), to = bmBlocks().filter(o => o.handle !== b.handle), i = b.its.indexOf(x);
    return '<li data-bmi="' + esc(x.tag) + '"' + (may ? ' draggable="true"' : '') + '><a href="/' + esc(x.tag) + '" data-glance="#' + esc(x.tag) + '" draggable="false">' + name + '</a>' + (x.others ? '<span class="bmo" title="' + esc(Tx('SayAlsoOnTheCanvasOf5yml', "Also on the canvas of {}", new Intl.ListFormat(document.documentElement.lang || undefined).format(x.others))) + '">' + icon('link') + '</span>' : '')
      + (may ? '<span class="dotsel">' + icon('ellipsis') + '<select data-bmdo aria-label="' + Hx('SayMoveOrTakeItOff3mlm', "Move “{}”, or take it off", name) + '"><option value="">' + name + '</option><optgroup label="' + Hx('SayMoveItTo', "Move it to") + '">' + to.map(o => '<option value="to:' + esc(o.handle) + '">' + esc(o.name) + '</option>').join('') + '</optgroup>'
        + menuChoices('CanvasActions').filter(e => (e.key === 'up' ? i > 0 : e.key === 'down' ? i < b.its.length - 1 : e.key === 'edit' ? x.mine : true)).map(e => '<option value="' + e.key + '">' + esc(e.name) + '</option>').join('') + '</select></span>' : '') + '</li>';
  }
  const bmIts = (b, may) => b.its.map(x => bmItem(b, x, may)).join('') + bmNow.wait.filter(w => w.home === bmHome() && w.block === b.handle).map(w => '<li class="busy">' + esc(w.title) + '</li>').join('') + (b.kept ? '<li class="bmkept">' + icon('lock') + ' ' + (b.kept === 1 ? Hx('Say1MoreKeptFromYou6icx', "1 more, kept from you") : Hx('SayMoreKeptFromYou3hnr', "{} more, kept from you", n(b.kept))) + '</li>' : '');
  function bmCanvas() {
    const may = !!bmNow.r.may, all = bmBlocks();
    return '<div class="bmc ' + bmLayout() + '" id="bmc" data-home="' + esc(bmHome()) + '">' + all.map(b => '<section class="bmb bm-' + esc(b.key) + '" data-bmb="' + esc(b.handle) + '"><header>' + coverIcon(b.cover) + '<h2>' + esc(b.name) + '</h2><small data-bmn>' + (b.its.length ? n(b.its.length) : '') + '</small></header><p class="bmq">' + esc(b.about || '') + '</p><ul>' + bmIts(b, may) + '</ul>'
      + (may ? '<form class="bmadd" data-bmadd><textarea rows="1" maxlength="' + longest('CharactersInAnIntent') + '" aria-label="' + Hx('SayAddTo9rm9', "Add to {}", esc(b.name)) + '" placeholder="' + Hx('SayAdd', "Add") + '"></textarea><button type="submit" aria-label="' + Hx('SayAddTo9rm9', "Add to {}", esc(b.name)) + '">' + icon('plus') + '</button></form>' : '') + '</section>').join('') + '</div>';
  }
  // What stands in the blocks drawn anew, each in its place
  function bmLists() {
    const may = !!bmNow.r.may, on = document.activeElement, held = on && on.closest && on.closest('[data-bmi]') ? on.closest('[data-bmi]').dataset.bmi : '';
    for (const b of bmBlocks()) { const at = document.querySelector('#bmc [data-bmb="' + CSS.escape(b.handle) + '"]'); if (!at) continue; at.querySelector('ul').innerHTML = bmIts(b, may); at.querySelector('[data-bmn]').textContent = b.its.length ? n(b.its.length) : ''; }
    const now = held && document.querySelector('#bmc [data-bmi="' + CSS.escape(held) + '"] select'); if (now) now.focus({ preventScroll: true }); const top = $('bmtop'); if (top) top.innerHTML = bmTop();
  }
  // over a canvas with nothing on it: how it is begun
  const bmTop = () => (bmNow.r.n || !bmNow.r.may ? '' : '<p class="bmnew"><b>' + Hx('SayNothingIsOnThisCanvasYet949w', "Nothing is on this canvas yet.") + '</b> ' + Hx('SayWriteIntoABlockBelowOrPressFillItInAndSayInY1tns', "Write into a block below. Or press Fill it in and say in your own words how the business works: your {AI model} writes out the blocks, and you read them first.") + '</p>');
  const bmFoot = () => '<p class="hint pad bmfoot">' + (bmNow.r.may ? '' : Hx('SayWhoeverRunsChangesIt977i', "Whoever runs {} changes it.", esc(bmNow.r.space.name)) + ' ') + Hx('SayAnAIModelAskedAboutIsToldWhatStandsHere83yz', "{An AI model} asked about {} is told what stands here.", esc(bmNow.r.space.name)) + '</p>';
  views.businessmodel = async arg => {
    document.title = W('BusinessModel') + ' | ' + SITE.name; if (!ME) return signInFirst(); const r = await get('/api/businessmodel?space=' + plainly(onOf(arg).entity)).catch(() => null);
    if (!r || !r.ok) return appHead('BusinessModel') + empty((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), '');
    bmNow.r = r; if (!r.space) return appHead('BusinessModel') + '<div class="empty"><b>' + Hx('SayNoSpaceYet', "No {space} yet") + '</b>' + Hx('SayABusinessModelIsThatOfASpace02nm', "A business model is that of {a space}. {}", '<a class="u" href="' + esc(urlOf('spaces')) + '">' + (given('MayStartSpaces') ? Hx('SayMakeOne', "Make one") : esc(W('Workspaces'))) + '</a>') + '</div>';
    const others = r.spaces.filter(s => s.n && s.handle !== r.space.handle).length, does = !r.may ? '' : (others ? '<button type="button" class="btn small line" data-bmbring>' + icon('download') + ' ' + Hx('SayImport', "Import") + '</button>' : '') + '<button type="button" class="btn small line" data-bmfill>' + icon('wand-magic-sparkles') + ' ' + Hx('SayFillItIn', "Fill it in") + '</button>';
    return appHead('BusinessModel') + '<div class="tabbar2">' + (r.spaces.length > 1 ? pfPill('data-bmspace', Hx('SaySpace', "{Space}"), r.spaces.map(s => [s.handle, ' '.repeat(Math.max(0, s.level - 1)) + esc(s.name), s.n]), r.space.handle, r.space.handle) : '<b class="bmone">' + avatar(r.space, 's sq') + esc(r.space.name) + '</b>') + '<span class="bmdoes">' + does + '</span>'
      + '<span class="pfchips bmas" role="group" aria-label="' + esc(W('CanvasLayouts')) + '">' + menuPairs('CanvasLayouts').map(([k, name]) => '<button type="button" class="pfchip" data-bmas="' + k + '" aria-pressed="' + (k === bmLayout()) + '">' + name + '</button>').join('') + '</span></div><div id="bmtop">' + bmTop() + '</div>' + bmCanvas() + bmFoot();
  };
  // read again while it is open: only what stands in the blocks is drawn, where the canvas on the page is the one that was read
  views.businessmodel.patch = () => { const at = $('bmc'); if (!at || at.dataset.home !== bmHome()) return false; bmLists(); return true; };

  /* ---------- what whoever runs the space changes ---------- */
  const bmNo = r => (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
  const bmRead = async () => { const home = bmHome(), r = await get('/api/businessmodel?space=' + plainly(home)).catch(() => null); if (r && r.ok && bmHome() === home) { bmNow.r = r; bmLists(); } };
  // one after the other, so that lines typed quickly stand in the order they were typed
  const bmDoes = (what, lines = []) => { const home = bmHome(); bmNow.wait.push(...lines); return (bmNow.queue = bmNow.queue.then(async () => { const r = await post('/api/businessmodel', { space: home, ...what }).catch(() => null); bmNow.wait = bmNow.wait.filter(w => !lines.includes(w)); await bmRead(); if (!r || !r.ok) toast(bmNo(r)); return !!r && r.ok; })); };
  const bmGrow = ta => { ta.style.height = 'auto'; const tall = ta.scrollHeight + 2; ta.style.height = Math.min(tall, 260) + 'px'; ta.style.overflowY = tall > 260 ? 'auto' : 'hidden'; };
  async function bmAdd(form) {
    const ta = form.querySelector('textarea'), text = ta.value.trim(), block = form.closest('[data-bmb]').dataset.bmb; if (!text) return ta.focus();
    ta.value = ''; bmGrow(ta); ta.focus(); const done = bmDoes({ do: 'add', block, text }, text.split('\n').filter(l => l.trim()).map(title => ({ home: bmHome(), block, title: title.trim() }))); bmLists();
    if (!(await done) && ta.isConnected && !ta.value) { ta.value = text; bmGrow(ta); }
  }
  const bmMove = (tag, block, to, after) => { const from = bmNow.r.blocks[block], x = from.its.find(i => i.tag === tag), there = to === block ? from : bmNow.r.blocks[to]; if (!x || !there) return; from.its = from.its.filter(i => i !== x); const at = after === undefined ? there.its.length : there.its.findIndex(i => i.tag === after) + 1; there.its = [...there.its.slice(0, at), x, ...there.its.slice(at)]; bmLists(); return bmDoes({ do: 'move', block, tag, to, ...(after === undefined ? {} : { after }) }); };
  async function bmChose(sel) {
    const li = sel.closest('[data-bmi]'), block = sel.closest('[data-bmb]').dataset.bmb, tag = li.dataset.bmi, what = sel.value, its = bmNow.r.blocks[block].its, i = its.findIndex(x => x.tag === tag); sel.value = ''; if (!what || i < 0) return;
    if (what === 'edit') return composer({ edit: tag }); if (what.startsWith('to:')) return bmMove(tag, block, what.slice(3)); if (what === 'up') return bmMove(tag, block, block, i > 1 ? its[i - 2].tag : ''); if (what === 'down') return bmMove(tag, block, block, its[i + 1].tag);
    const on = its[i].others; if (!(await sure(Tx('SayTakeOffTheCanvas8dm9', "Take “{}” off the canvas?", its[i].title), Tx('SayTakeItOff', "Take it off"), on ? Tx('SayItStaysOnTheCanvasOf1luf', "It stays on the canvas of {}.", new Intl.ListFormat(document.documentElement.lang || undefined).format(on)) : Tx('SayWrittenHereItIsArchivedWithItWrittenElsewher0oqn', "Written here, it is archived with it. Written elsewhere, it stays there.")))) return;
    const from = bmNow.r.blocks[block]; from.its = from.its.filter(x => x.tag !== tag); bmLists(); bmDoes({ do: 'take', block, tag });      // (gone with the press; what the server makes of it is read behind it)
  }
  document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-bmadd]'); if (f) { e.preventDefault(); bmAdd(f); } });
  document.addEventListener('keydown', e => { const f = e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest && e.target.closest('[data-bmadd]'); if (f && e.target.tagName === 'TEXTAREA') { e.preventDefault(); bmAdd(f); } });
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('[data-bmadd]')) bmGrow(e.target); });
  document.addEventListener('change', e => { const t = e.target; if (!t.matches) return; if (t.matches('[data-bmspace]')) return go(bmAt(t.value)); if (t.matches('[data-bmdo]')) return bmChose(t); if (t.matches('[data-bmfrom]')) return bmBring(t.value); if (t.closest('[data-bmits]')) bmTold(); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bmas], [data-bmbring], [data-bmfill], [data-bmall]'); if (!b) return; e.preventDefault(); const d = b.dataset;
    if (d.bmas) { keepSoon('canvas', d.bmas, 300, true); $('bmc').className = 'bmc ' + d.bmas; for (const o of document.querySelectorAll('[data-bmas]')) o.setAttribute('aria-pressed', String(o === b)); } else if (d.bmbring !== undefined) bmBring(); else if (d.bmfill !== undefined) bmFill(); else { const all = [...document.querySelectorAll('#dlg [data-bmits] input:not(:disabled)')], on = !all.every(i => i.checked); all.forEach(i => { i.checked = on; }); bmTold(); } });
  // carried with a pointer from one place to another: it is put behind the one the pointer is under the middle of
  const bmUnder = (ul, y) => { let after = ''; for (const li of ul.querySelectorAll('[data-bmi]')) { if (li.dataset.bmi === bmNow.held) continue; const r = li.getBoundingClientRect(); if (y > r.top + r.height / 2) after = li.dataset.bmi; } return after; };
  const bmClear = () => document.querySelectorAll('#bmc .over, #bmc .after').forEach(x => x.classList.remove('over', 'after'));
  document.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('#bmc [data-bmi]'); if (!li) return; bmNow.held = li.dataset.bmi; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', li.innerText.trim()); requestAnimationFrame(() => li.classList.add('held')); });
  document.addEventListener('dragover', e => { const s = bmNow.held && e.target.closest && e.target.closest('#bmc [data-bmb]'); if (!s) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; bmClear(); s.classList.add('over'); const after = bmUnder(s, e.clientY), li = after && s.querySelector('[data-bmi="' + CSS.escape(after) + '"]'); if (li) li.classList.add('after'); });
  document.addEventListener('drop', e => { const s = bmNow.held && e.target.closest && e.target.closest('#bmc [data-bmb]'); if (!s) return; e.preventDefault(); const tag = bmNow.held, from = Object.keys(bmNow.r.blocks).find(h => bmNow.r.blocks[h].its.some(x => x.tag === tag)), its = bmNow.r.blocks[from].its, i = its.findIndex(x => x.tag === tag), after = bmUnder(s, e.clientY); if (from !== s.dataset.bmb || after !== (i ? its[i - 1].tag : '')) bmMove(tag, from, s.dataset.bmb, after); });
  document.addEventListener('dragend', () => { if (!bmNow.held) return; bmNow.held = ''; bmClear(); document.querySelectorAll('#bmc .held').forEach(x => x.classList.remove('held')); });

  /* ---------- from another space, and from somebody's own words ---------- */
  // What stands on the canvas of another space, block by block, to choose from: the same intents, on both. What is here already is said, and what will be opened to the people of this one too
  const bmBring = windowOnce(async (from = '') => {
    const home = bmNow.r.space, list = bmNow.r.spaces.filter(s => s.n && s.handle !== home.handle), of = from || (list[0] || {}).handle, r = await get('/api/businessmodel?space=' + plainly(home.handle) + '&from=' + plainly(of)).catch(() => null); if (!r || !r.ok || !r.from) return toast(bmNo(r));
    const all = bmBlocks().map(b => ({ b, its: r.from.blocks[b.handle] || [] })).filter(x => x.its.length), free = all.flatMap(x => x.its).filter(x => !x.here).length;
    dialog(Tx('SayImportInto4753', "Import into {}", home.name), icon('download'), fl('bm_from', Tx('SayFromTheCanvasOf', "From the canvas of"), '<select class="field" id="bm_from" data-bmfrom>' + list.map(s => '<option value="' + esc(s.handle) + '"' + (s.handle === of ? ' selected' : '') + '>' + esc(s.name) + ' (' + n(s.n) + ')</option>').join('') + '</select>')
      + '<p class="hint" id="bmtold" data-from="' + esc(r.from.name) + '" data-to="' + esc(home.name) + '"></p>'
      + (free > 1 ? '<p class="bmall"><button type="button" class="linkish" data-bmall>' + Hx('SayAllOrNone1ybs', "All, or none") + '</button></p>' : '')
      + '<div class="bmits" data-bmits>' + all.map(({ b, its }) => '<fieldset><legend>' + coverIcon(b.cover) + ' ' + esc(b.name) + '</legend>' + its.map(x => '<label' + (x.here ? ' class="here"' : '') + '><input type="checkbox" data-block="' + esc(b.handle) + '" value="' + esc(x.tag) + '"' + (x.here ? ' disabled' : ' checked') + (x.opens ? ' data-opens' : '') + (x.shut ? ' data-shut' : '') + '><span>' + esc(x.title) + (x.here ? ' <small>' + Hx('SayHereAlready9dix', "here already") + '</small>' : '') + '</span></label>').join('') + '</fieldset>').join('') + '</div>'
      + dlgEnd(Tx('SayImport', "Import")), { save: 'canvasin', from: of, home: home.handle }); bmTold();
  });
  function bmTold() {
    const at = $('bmtold'); if (!at) return; const on = [...document.querySelectorAll('#dlg [data-bmits] input:checked')], opens = new Set(on.filter(i => i.dataset.opens !== undefined).map(i => i.value)).size, shut = new Set(on.filter(i => i.dataset.shut !== undefined).map(i => i.value)).size, { from, to } = at.dataset;
    at.innerHTML = [Hx('SayTheyAreTheSameIntentsOnBothWhoeverChangesThe0uql', "They are the same {intents} on both: whoever changes the words of one changes them on each canvas."), opens === 1 ? Hx('Say1OfThemOnlyThePeopleOfReadSoFarItIsOpenedToT7vxl', "1 of them only the people of {} read so far. It is opened to the people of {} as well.", esc(from), esc(to)) : opens ? Hx('SayOfThemOnlyThePeopleOfReadSoFarTheyAreOpenedT5ezo', "{} of them only the people of {} read so far. They are opened to the people of {} as well.", n(opens), esc(from), esc(to)) : '',
      shut ? Hx('SayStayKeptToThePeopleOfWhoeverWroteThemOpensTh28ro', "{} stay kept to the people of {}: whoever wrote them opens them.", n(shut), esc(from)) : ''].filter(Boolean).join(' '); const go$ = document.querySelector('#dlg [type=submit]'); if (go$) go$.disabled = !on.length;
  }
  saves.canvasin = async form => {
    const its = [...form.querySelectorAll('[data-bmits] input:checked')].map(i => ({ block: i.dataset.block, tag: i.value })), r = await post('/api/businessmodel', { do: 'bring', space: form.dataset.home, from: form.dataset.from, its }).catch(() => null); if (!r || !r.ok) return bmNo(r);
    $('dlg').close(); toast(r.n === 1 ? Tx('Say1IntentImported2jlw', "1 {intent} imported") : Tx('SayIntentsImported0w0h', "{} {intents} imported", n(r.n))); bmRead();
  };
  // The nine blocks at once, a line for each intent: typed, or written out by their own AI model from how they say the business works
  const bmFill = windowOnce(async () => {
    const all = bmBlocks(), say = await late('adSay', 'canvas', d => { for (const b of all) { const ta = $('bmf_' + b.key), lines = (d.blocks || {})[b.handle]; if (ta && lines) { ta.value = [ta.value.trim(), ...lines].filter(Boolean).join('\n'); bmGrow(ta); } } });
    dialog(Tx('SayFillInTheCanvasOf3zri', "Fill in the canvas of {}", bmNow.r.space.name), pic('BusinessModel', 'chart-tree-map'), say + '<p class="hint">' + Hx('SayOneThingToALineTheyAreAddedBelowWhatIsThere6pl1', "One thing to a line. They are added below what is there.") + '</p><div class="bmfs">' + all.map(b => fl('bmf_' + b.key, b.name, '<textarea class="field" id="bmf_' + esc(b.key) + '" data-block="' + esc(b.handle) + '" rows="2" maxlength="' + longest('CharactersInAnIntent') + '" placeholder="' + esc(b.about || '') + '"></textarea>')).join('') + '</div>' + dlgEnd(Tx('SayAddToTheCanvas', "Add to the canvas")), { save: 'canvas', home: bmHome() });
  });
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('.bmfs')) bmGrow(e.target); });
  saves.canvas = async form => {
    const blocks = Object.fromEntries([...form.querySelectorAll('[data-block]')].map(t => [t.dataset.block, t.value]).filter(x => x[1].trim())), r = await post('/api/businessmodel', { do: 'add', space: form.dataset.home, blocks }).catch(() => null); if (!r || !r.ok) return bmNo(r);
    $('dlg').close(); toast(Tx('SayAdded', "Added")); bmRead();
  };
