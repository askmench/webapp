  // https://mench.com/@44403 New
  /* ---------- names with no @ ----------
     What stands in the words by the name of an entity is offered under them while they are written: found on the server by a rule, and by no AI model (apps/44403.names.js). What is ticked is referenced with them, in a line that
     says for which words it stands: @Airbnb "Airbnb". The words stay as they were written, and are the link (meantIn).

       meantSoon(ta, more, then)   a box was typed in: its names are asked for a moment later, and stand in the line for them in its form (data-meant). more(): what is asked besides, such as the project a task will be in; then(): once they stand there
       meantTake(ta, names)   the same where the answer came with another: the window New asks what publishing would write
       meantLines(ta)         the lines of what is ticked, to be written with the words

     A name is ticked by itself where it is sure. Otherwise it is a question with the entities it may be, and its X says that it is a word like any other, now and from then on. What its writer said of one holds as long as the box does.
     A box whose form says what its words name in a line of its own (data-meant="asks": what an AI model goes by, in Messages) shows the questions alone. */
  const meantBy = new WeakMap(), meantKey = s => low(s).replace(/[^\p{L}\p{N}]+/gu, ''), meantOf = ta => { let m = meantBy.get(ta); if (!m) meantBy.set(ta, m = { names: [], said: new Map(), seq: 0, timer: 0 }); return m; };
  const meantIs = (m, x) => { const said = m.said.get(meantKey(x.says)); return said !== undefined && (!said || x.of.some(u => u.h === said)) ? said : x.on ? x.of[0].h : ''; };      // the handle it stands for now, or ''
  const meantNames = (text, h) => new RegExp('(^|[^A-Za-z0-9_])@' + rxSafe(h) + '(?![A-Za-z0-9_])', 'i').test(text);
  const meantLines = ta => { const m = ta && meantBy.get(ta); return !m ? [] : m.names.filter(x => !x.stays && ta.value.includes(x.says)).map(x => [x, meantIs(m, x)]).filter(([, h]) => h && !meantNames(ta.value, h)).map(([x, h]) => '@' + h + ' "' + x.says.replace(/"/g, '') + '"'); };
  function meantDraw(ta) {
    const m = meantOf(ta), box = ta.form && ta.form.querySelector('[data-meant]'); if (!box) return; const list = m.names.filter(x => ta.value.includes(x.says) && !x.of.some(u => meantNames(ta.value, u.h)));
    const chip = (x, u, on) => { const more = on ? '' : u.tells ? Hx('SayIsToldOfIt6eh5', "is told of it") : x.of.length > 1 && u.a ? esc(shortOf(u.a, 34).text) : '', says = on ? Tx('SayLeaveThisLinkOut', "Leave this link out") : Tx('SayMakeItALink', "Make it a link"); return '<button type="button" class="pfchip mnc" data-mn="' + esc(x.says) + '" data-h="' + esc(u.h) + '" data-glance="@' + esc(u.h) + '" aria-pressed="' + on + '" aria-label="' + esc(u.t + ': ' + says) + '">'
      + icon(on ? 'check' : 'plus') + (u.cover ? avatar({ cover: u.cover, name: u.t }, 'xs') : '') + '<span>' + esc(u.t) + '</span>' + (more ? '<small>' + more + '</small>' : '') + '</button>'; };
    const at = x => { const h = meantIs(m, x); return h && x.of.find(u => u.h === h); }, on = list.filter(x => !x.stays && (x.on || at(x))), asks = list.filter(x => !x.stays && !on.includes(x)), no = x => Hx('SayStaysAWordAndIsNotAskedAgain56sj', "“{}” stays a word, and is not asked again", esc(x.says));
    const last = (x, u) => '<span class="mnq">' + chip(x, u, false) + '<button type="button" class="mnx" data-mnx="' + esc(x.says) + '" title="' + no(x) + '" aria-label="' + no(x) + '">' + icon('times') + '</button></span>';
    const html = (on.length && box.dataset.meant !== 'asks' ? '<p><span class="dim">' + Hx('SayLinksTo', "Links to") + '</span>' + on.map(x => at(x) ? chip(x, at(x), true) : last(x, x.of[0])).join('') + '</p>' : '')
      + asks.map(x => '<p><span class="dim">' + (x.of.length > 1 || meantKey(x.of[0].t) !== meantKey(x.says) ? Hx('SayWhatIs55o0', "What is “{}”?", esc(x.says)) : Hx('SayDoYouMean', "Do you mean")) + '</span>' + x.of.slice(0, -1).map(u => chip(x, u, false)).join('') + last(x, x.of[x.of.length - 1]) + '</p>').join('')
      + list.filter(x => x.stays).map(x => '<p class="dim"><span>' + Hx('SayStaysAWordFromNowOn6wt2', "“{}” stays a word from now on.", esc(x.says)) + '</span><button type="button" class="linkish" data-mnback="' + esc(x.says) + '">' + Hx('SayUndo', "Undo") + '</button></p>').join('');
    if (box.mnHtml !== html) { box.mnHtml = html; drawIn(box, html); } box.hidden = !html;
  }
  function meantTake(ta, names) { const m = meantOf(ta), stays = m.names.filter(x => x.stays); m.names = [...stays, ...names.filter(x => !stays.some(s => meantKey(s.says) === meantKey(x.says)))]; meantDraw(ta); }
  function meantSoon(ta, more, then) {
    const m = meantOf(ta), mine = ++m.seq; clearTimeout(m.timer); meantDraw(ta); if (!ME || !ta.value.trim()) return;
    m.timer = setTimeout(async () => { const r = await post('/api/names', { text: ta.value, ...(more ? more() : {}) }).catch(() => null); if (r && r.ok && mine === m.seq && ta.isConnected) { meantTake(ta, r.names); if (then) then(); } }, 600);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-mn], [data-mnx], [data-mnback]'), f = b && b.closest('form'), ta = f && f.querySelector('textarea'); if (!ta) return; e.preventDefault(); e.stopPropagation();
    const m = meantOf(ta), d = b.dataset, x = m.names.find(x => x.says === (d.mn || d.mnx || d.mnback)); if (!x) return; const k = meantKey(x.says);
    if (d.mn) m.said.set(k, b.getAttribute('aria-pressed') === 'true' ? '' : d.h);
    else { const off = d.mnback !== undefined; atOnce({ on: 'meant/' + k, quiet: true, to: '/api/names', body: { stays: x.says, ...(off ? { off } : {}) }, show: is => { x.stays = is !== off; if (x.stays) m.said.delete(k); meantDraw(ta); } }); }
    meantDraw(ta); if (ta.id === 'ta') late('planSoon');      // (the window New says how many links it writes)
  }, true);

  /* Where a text is shown: the words an entity stands for are its link, the first time they stand there, and the line that says so is not shown. Both are put in the words before they are drawn, as Markdown has a link: [Airbnb](/@Airbnb).
       meantSaid(head, text, real)   the title as it was typed and the words under it, both so: real holds the references Mench resolved (refsOf), and without it every name counts
       meantText(p)                  the words of an intent under its title, whose own are not said again there
     Words in code, in an address, in a link or in a reference stand for nothing else, and a line whose words are nowhere in the text stays the line it is. */
  const MEANT = /^@([A-Za-z0-9]{1,80})[ \t]+"([^"\n[\]]{1,120})"$/, MEANT_NOT = /```[^]*?(?:```|$)|`[^`\n]*`|\[[^\]\n]*\]\([^\s)]*\)|\b(?:https?:\/\/|www\.)\S+|[@#][A-Za-z0-9._]+/g;
  const meantAt = (line, says) => { for (let i = line.indexOf(says); i >= 0; i = line.indexOf(says, i + 1)) if (!/[\p{L}\p{N}@#]_*$/u.test(line.slice(0, i)) && !/^_*[\p{L}\p{N}]/u.test(line.slice(i + says.length))) return i; return -1; };
  function meantSaid(head, text, real) {
    const lines = [String(head || ''), ...String(text || '').split('\n')], says = lines.map((l, i) => i && MEANT.exec(l.trim())); if (!says.some(Boolean)) return [head, text];
    const open = lines.map((l, i) => says[i] ? '' : l).join('\n').replace(MEANT_NOT, m => m.replace(/[^\n]/g, '\u0000')).split('\n'), puts = lines.map(() => []), gone = new Set();
    says.forEach((m, i) => { if (!m || real && !real.has('@' + low(m[1]))) return; const k = open.findIndex(l => meantAt(l, m[2]) >= 0); if (k < 0) return;
      const at = meantAt(open[k], m[2]), to = at + m[2].length; gone.add(i); puts[k].push([at, to, '[' + m[2] + '](/@' + m[1] + ')']); open[k] = open[k].slice(0, at) + '\u0000'.repeat(to - at) + open[k].slice(to); });
    const drawn = lines.map((l, i) => puts[i].sort((a, b) => b[0] - a[0]).reduce((l, [at, to, put]) => l.slice(0, at) + put + l.slice(to), l)); return [drawn[0], drawn.slice(1).filter((l, i) => !gone.has(i + 1)).join('\n').replace(/\s+$/, '')];
  }
  const meantText = p => meantSaid(p.head || p.title, p.text, p.known ? refsOf(p.known) : null)[1];
