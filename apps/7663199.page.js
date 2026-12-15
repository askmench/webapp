  /* My Data (Shervin, 13 December 2026, 4:29 pm): "import data from any other model company, such as Claude or ChatGPT,
     into MENCH ... It would look at my current connections and see which agents I've already connected ... step-by-step
     instructions in each, and once I do that, I can easily upload the files there."
     The services stand in a list, the ones the member has connected first. Each opens on its own steps, then takes the
     file. The file is read here, in the member's own browser (apps/7663199.browser.js): what is in it is said before anything is
     written, and what is on the ledger already is passed over. Then it is sent a few conversations at a time, and the
     file itself is kept, sealed, in the member's Drive. Everything the page shows is drawn from `md`, since the page
     is drawn again each time the ledger moves, and it moves with every piece that is written. */
  const md = { open: '', tab: 'in', data: null, scan: {}, job: null, paste: {}, out: null, chats: 0 };
  let mdWait = null;
  const mdLib = () => window.MenchData ? Promise.resolve(window.MenchData) : mdWait || (mdWait = new Promise(done => {
    const s = document.createElement('script'), v = ((document.querySelector('script[src^="/app.js"]') || {}).src || '').split('?')[1] || '';
    s.src = '/mydata.js' + (v ? '?' + v : ''); s.onload = () => done(window.MenchData || null); s.onerror = () => { mdWait = null; s.remove(); done(null); };
    document.head.appendChild(s); }));
  const mdBytes = b => b >= 1048576 ? (b / 1048576).toFixed(b >= 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const mdDay = ms => { try { return ms ? new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : ''; } catch (e) { return ''; } };
  const mdProv = key => ((md.data && md.data.providers) || []).find(p => p.key === key) || null;
  const mdName = p => p && p.app ? p.app.name : Tx('SayAnotherAIService7c3v', "Another AI service");
  const MD_KEEP = 300 * 1048576;                            // the largest file that is kept (media.js)
  // What each service hands over, and where to ask for it: the steps as its own help pages give them (read 13 December 2026).
  const mdSteps = key => key === 'chatgpt' ? [
      Mx('SaySignInToChatGPTOnTheWebOpenYourProfileMenuAn6k7l', "Sign in to ChatGPT on the web, open your profile menu and choose <b>Settings</b>."),
      Mx('SayOpenDataControlsBesideExportDataChooseExport2a4u', "Open <b>Data controls</b>. Beside Export data choose <b>Export</b>, then <b>Confirm export</b>."),
      Mx('SayChatGPTSendsYouAnEmailOrATextWhenTheFileIsRe9y71', "ChatGPT sends you an email or a text when the file is ready, in minutes or in days. Choose <b>Download data export</b> in it within 24 hours, signed in to the same account."),
      Mx('SayChooseThatZipBelowAsItCame2sxf', "Choose that .zip below, as it came.")]
    : key === 'claude' ? [
      Mx('SayOnClaudeAiOrInClaudeDesktopNotThePhoneAppOpe630y', "On claude.ai or in Claude Desktop, not the phone app, open <b>Settings</b> and then <b>Privacy</b>."),
      Mx('SayChooseExportDataAndConfirm6pan', "Choose <b>Export data</b> and confirm."),
      Mx('SayClaudeEmailsYouALinkDownloadTheZipWithin24Ho8w2m', "Claude emails you a link. Download the .zip within 24 hours, signed in to your account."),
      Mx('SayChooseThatZipBelowAsItCame2sxf', "Choose that .zip below, as it came.")]
    : key === 'gemini' ? [
      Mx('SayGoToTakeoutGoogleComAndChooseDeselectAll78gy', "Go to <b>takeout.google.com</b> and choose <b>Deselect all</b>."),
      Mx('SayTickMyActivityPressAllActivityDataIncludedCh0jjt', "Tick <b>My Activity</b>, press <b>All activity data included</b>, choose <b>Deselect all</b> there, tick <b>Gemini Apps</b> and press <b>OK</b>."),
      Mx('SayPressMultipleFormatsUnderMyActivityAndSetIts414v', "Press <b>Multiple formats</b> under My Activity and set its records to <b>JSON</b>. The page of HTML that Takeout writes otherwise is not read here."),
      Mx('SayChooseNextStepAndCreateExportGoogleEmailsYou3us3', "Choose <b>Next step</b> and <b>Create export</b>. Google emails you a link to the .zip."),
      Mx('SayChooseThatZipBelowAsItCame2sxf', "Choose that .zip below, as it came.")]
    : key === 'grok' ? [
      Mx('SayGoToAccountsXAiDataAndSignInWithTheAccountYo269d', "Go to <b>accounts.x.ai/data</b> and sign in with the account you use for Grok. On grok.com it is under Settings, Data Controls."),
      Mx('SayUnderDownloadAccountDataPressDownload4nse', "Under Download account data press <b>Download</b>."),
      Mx('SayWhenItIsReadyDownloadTheFileAZipOrOneJson7a8c', "When it is ready, download the file: a .zip, or one .json."),
      Mx('SayChooseItBelowAsItCame94k6', "Choose it below, as it came.")]
    : key === 'muse' ? [
      Mx('SayInTheMetaAIAppOpenTheMenuThenSettingsThenDat7nkc', "In the Meta AI app open the <b>Menu</b>, then <b>Settings</b>, then <b>Data & privacy</b>."),
      Mx('SayChooseManageYourInformationDownloadYourInfor14bq', "Choose <b>Manage your information</b>, <b>Download your information</b>, <b>Export your information</b> and <b>Create export</b>."),
      Mx('SayPickYourProfileAndExportToDeviceSetTheFormat54xd', "Pick your profile and <b>Export to device</b>, set the format to <b>JSON</b>, and start the export."),
      Mx('SayChooseTheFileBelowItIsKeptInYourDriveTheConv6x01', "Choose the file below. It is kept in your Drive. The conversations in Meta AI's file are not read here yet: bring in what it remembers with the prompt further down.")]
    : [];
  const mdNotes = key => key === 'chatgpt' ? Hx('SayABusinessOrEnterpriseWorkspaceCannotExportTh8jvt', "A Business or Enterprise workspace cannot export this way: its owner can.")
    : key === 'claude' ? Hx('SayTheExportHoldsYourConversationsAndYourProjec27ta', "The export holds your conversations and your projects' documents. The files you attached to a chat are not in it.")
    : key === 'gemini' ? Hx('SayTakeoutListsEachPromptWithItsAnswerByTimeAnd6ujo', "Takeout lists each prompt with its answer by time and not by chat, so each day of yours is kept together as one conversation.") : '';
  const mdReads = p => (p.reads || []).map(k => k === 'chats' ? Tx('SayConversations1l4b', "conversations") : k === 'memory' ? Tx('SayMemory0i23', "memory") : k === 'instructions' ? Tx('SayYourInstructions3iso', "your instructions") : k === 'docs' ? Tx('SayProjectDocuments8s4y', "project documents") : '').filter(Boolean).join(', ');
  // what a member pastes into the other service to have it write out what it remembers of them
  const mdPrompt = () => Tx('SayWriteOutEverythingYouHaveRememberedOrLearned8a1c', "Write out everything you have remembered or learned about me: who I am, what I do, the people and projects I mention, how I like you to answer, and any standing instructions I gave you. One fact to a line, each line starting with a dash, in my own words where you have them. Leave nothing out, add nothing you are not sure of, and write nothing else: no heading and no summary.");

  // The first reading of a file a member chose: what is in it, and what of it the ledger holds already. Nothing is written.
  async function mdRead(key, file) {
    const st = md.scan[key] = { key, file, name: file.name || '', bytes: file.size, state: 'reading', seen: 0, want: { chats: true, memory: true, instructions: false, docs: false, knowledge: false, file: file.size <= MD_KEEP } };
    mdPaint();
    const D = await mdLib();
    if (md.scan[key] !== st) return;
    if (!D) { st.state = 'failed'; st.error = Tx('SayTheReaderDidNotLoadCheckYourConnectionAndCho9hpm', "The reader did not load. Check your connection and choose the file again"); return mdPaint(); }
    try {
      const opened = await D.open(file), sizes = new Map(), order = [], mem = [], docs = [];
      if (!opened.sources.length) { st.state = 'none'; st.html = !!opened.html; return mdPaint(); }
      const sum = await D.scan(opened, {
        conv: async p => { sizes.set(p.id, p.messages.length); order.push({ id: p.id, at: p.updated || p.at || 0, chars: p.messages.reduce((t, m) => t + m.t.length, 0) }); st.seen++; if (st.seen % 40 === 0) { mdTick(); await new Promise(r => setTimeout(r, 0)); } },
        memory: async t => { mem.push(...D.memoryLines(t)); },
        project: async p => { const list = [...(p.instructions ? [{ name: Tx('SayInstructions', "Instructions"), text: p.instructions }] : []), ...p.docs];
          for (const d of list) for (const part of D.parts({ id: 'doc:' + p.id + ':' + D.nameOf(d.name), title: d.name + (p.name ? ' (' + p.name + ')' : ''), messages: D.pieces(d.text, 2000).map(t => ({ r: 'u', t })) })) docs.push(part); } }, { zone: -new Date().getTimezoneOffset() });
      if (md.scan[key] !== st) return;
      const as = ['chatgpt', 'claude', 'gemini', 'grok'].includes(sum.provider) ? sum.provider : key, p = mdProv(as);
      if (sum.notes.memory) mem.push(...D.memoryLines(sum.notes.memory.text));
      Object.assign(st, { as, sum, sizes, order, memory: [...new Set(mem)].slice(0, 1200), told: [sum.notes.about && sum.notes.about.text, sum.notes.instructions && sum.notes.instructions.text].filter(Boolean), docs, print: await D.print(file) });
      if (!p || (sum.conversations && !p.app)) { st.state = 'failed'; st.error = Tx('SayThisFileIsFromAServiceThatHasNoAIAppOnThisSi4mfi', "This file is from a service that has no AI app on this site"); return mdPaint(); }
      // what the ledger holds of it already, asked a thousand names at a time
      st.have = new Map(); st.haveDocs = new Map();
      for (const [kind, ids, into] of [['chat', [...sizes.keys()], st.have], ['doc', docs.map(d => d.id), st.haveDocs]])
        for (let i = 0; i < ids.length; i += 1000) {
          const r = await post('/api/mydata', { have: { provider: as, kind, ids: ids.slice(i, i + 1000) } });
          if (!r || !r.ok) throw new Error((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
          for (const [id, n] of Object.entries(r.have || {})) into.set(id, n);
          st.left = r.left;
        }
      let fresh = 0, grown = 0, same = 0, posts = 0;
      // (a conversation or a document that is not here yet is a post of its own, beside one for each of its messages or parts)
      for (const [id, n] of sizes) { const had = st.have.get(id); if (had === undefined) { fresh++; posts += n + 1; } else if (had < n) { grown++; posts += n - had; } else same++; }
      Object.assign(st, { fresh, grown, same, posts, docPosts: docs.reduce((t, d) => { const had = st.haveDocs.get(d.id); return t + (had === undefined ? d.messages.length + 1 : Math.max(0, d.messages.length - had)); }, 0), state: 'ready' });
    } catch (e) {
      if (md.scan[key] !== st) return;
      st.state = 'failed';
      st.error = e && e.code === 'locked' ? Tx('SayThatZipIsLockedWithAPasswordUnlockItAndChoos5mfi', "That .zip is locked with a password. Unlock it and choose it again") : e && (e.code === 'zip' || e.code === 'method') ? Tx('SayThatZipCouldNotBeOpenedDownloadItAgainAndCho6wfm', "That .zip could not be opened. Download it again and choose it as it came")
        : e && e.code === 'inflate' ? Tx('SayThisBrowserCannotOpenAZipHereUnpackItAndChoo175z', "This browser cannot open a .zip here. Unpack it and choose the conversations file inside it") : (e && e.message) || Tx('SayThatFileCouldNotBeRead', "That file could not be read");
    }
    mdPaint();
  }
  // a request that is tried again when the connection drops: what was written is passed over the second time by the server itself
  async function mdSend(path, body) {
    for (let turn = 0; ; turn++) {
      try { const r = await fetch(path, { method: 'POST', headers: asked({ 'content-type': 'application/json' }), body: JSON.stringify(body) }), j = await r.json().catch(() => null);
        if (j && (r.ok || r.status === 400 || r.status === 401 || r.status === 413)) return j; } catch (e) { /* tried again below */ }
      if (turn >= 3) return null;
      await new Promise(r => setTimeout(r, 1500 * (turn + 1)));
    }
  }
  // the file itself, sent to be kept sealed: { ok, bytes } or { error }
  const mdKeep = (imp, file, on) => new Promise(done => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/mydata/file?import=' + encodeURIComponent(imp)); x.setRequestHeader('x-mench', 'upload'); if (appNow()) x.setRequestHeader('x-mench-app', appNow()); x.setRequestHeader('content-type', 'application/octet-stream');
    x.upload.onprogress = e => { if (e.lengthComputable) on(e.loaded / e.total); };
    x.onload = () => { let j = null; try { j = JSON.parse(x.responseText); } catch (e) { /* said below */ } done(j || { ok: false }); };
    x.onerror = x.onabort = () => done({ ok: false });
    x.send(file);
  });
  // Bringing it in: the conversations the ledger lacks, a few to a request; then what the service remembered, what its
  // member told it, the documents of its projects; and last the file itself. It can be stopped, and begun again later:
  // what is written is found on the ledger and not written twice.
  async function mdBring(key) {
    const st = md.scan[key]; if (!st || st.state !== 'ready' || (md.job && md.job.busy)) return;
    const D = await mdLib(), want = { ...st.want }, job = md.job = { key, busy: true, state: 'chats', wrote: 0, of: (want.chats ? st.posts : 0) + (want.docs ? st.docPosts : 0), convs: 0, up: 0, stop: false, error: '', kept: 0, lines: 0 };
    st.state = 'bringing'; mdPaint();
    const STOP = {}, fail = w => { job.error = w || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); throw STOP; };
    try {
      const b = await mdSend('/api/mydata', { begin: { provider: st.as, print: st.print } });
      if (!b || !b.ok) fail(b && b.error);
      const imp = b.import.id;
      // pieces wait here until a request is full: forty of them, or some 180,000 characters
      let queue = [], weight = 0;
      const flush = async () => {
        if (!queue.length) return;
        const items = queue; queue = []; weight = 0;
        const r = await mdSend('/api/mydata/bring', { import: imp, items });
        if (!r || !r.ok) fail(r && r.error);
        for (const x of r.items || []) {
          if (x.error) { job.skipped = (job.skipped || 0) + 1; job.why = x.error; if (x.full) fail(x.error); continue; }
          if (x.moved) job.later = (job.later || 0) + 1;      // the ledger held more or less of it than this page was told: left for the next reading of the file
          job.wrote += x.posts !== undefined ? x.posts : x.wrote || 0; mdTick();
        }
      };
      const add = async (item, size) => { if (queue.length >= 40 || weight + size > 180000) await flush(); queue.push(item); weight += size; };
      const send = async (kind, part, had, more) => {
        let from = had || 0;
        while (from < part.messages.length) {
          let k = from, size = 0;
          while (k < part.messages.length && k - from < 60 && (k === from || size + part.messages[k].t.length <= 150000)) size += part.messages[k++].t.length;
          await add({ kind, id: part.id, title: part.title, day: part.day, at: part.at, model: part.model, summary: from === 0 ? part.summary : undefined, from, messages: part.messages.slice(from, k).map(m => ({ r: m.r, t: m.t })), ...more }, size);
          from = k;
          if (job.stop) throw STOP;
        }
      };
      if (want.chats && st.posts) {
        // The file is read again and each conversation sent, the one last spoken in last, so that it is the newest on the
        // ledger as it was at its service. A file lists them in an order of its own, so they are taken in spans of forty
        // million characters, oldest span first: each span is read out of the file in one pass, held, and sent in order.
        const todo = st.order.filter(o => { const had = st.have.get(o.id); return had === undefined || had < st.sizes.get(o.id); }).map((o, i) => ({ ...o, i })).sort((a, b) => a.at - b.at || a.i - b.i), spans = [];
        let span = [], size = 0;
        for (const o of todo) { if (span.length && size + o.chars > 40e6) { spans.push(span); span = []; size = 0; } span.push(o); size += o.chars; }
        if (span.length) spans.push(span);
        for (const list of spans) {
          const place = new Map(list.map((o, i) => [o.id, i])), held = new Array(list.length);
          await D.scan(await D.open(st.file), { conv: async part => { const i = place.get(part.id); if (i !== undefined) held[i] = part; if (job.stop) throw STOP; } }, { zone: -new Date().getTimezoneOffset() });
          for (let i = 0; i < held.length; i++) { const part = held[i]; held[i] = null; if (!part) continue; await send('chat', part, st.have.get(part.id)); job.convs++; }
          await flush();
        }
      }
      if (want.memory && st.memory.length) { job.state = 'memory'; mdTick();
        for (let i = 0; i < st.memory.length; i += 300) { const r = await mdSend('/api/mydata/bring', { import: imp, items: [{ kind: 'memory', id: 'memory' + (i ? '~' + (i / 300 + 1) : ''), messages: st.memory.slice(i, i + 300).map(t => ({ r: 'u', t })) }] });
          if (!r || !r.ok) fail(r && r.error); for (const x of r.items || []) { if (x.error) fail(x.error); job.lines += x.wrote || 0; } } }
      if (want.instructions && st.told.length) { const r = await mdSend('/api/mydata/bring', { import: imp, items: [{ kind: 'instructions', id: 'instructions', messages: st.told.map(t => ({ r: 'u', t: t.slice(0, 12000) })) }] });
        if (!r || !r.ok) fail(r && r.error); for (const x of r.items || []) { if (x.error) fail(x.error); job.lines += x.wrote || 0; } }
      if (want.docs && st.docs.length) { job.state = 'docs'; mdTick();
        for (const d of st.docs) await send('doc', d, st.haveDocs.get(d.id), { knowledge: !!want.knowledge });
        await flush(); }
      if (want.file && st.file.size <= MD_KEEP) { job.state = 'file'; mdTick();
        const k = await mdKeep(imp, st.file, v => { job.up = v; mdTick(); });
        if (k && k.ok) job.kept = k.bytes; else job.fileWhy = (k && k.error) || Tx('SayTheFileWasNotKeptWhatWasBroughtInIsNotAffect6k8o', "The file was not kept. What was brought in is not affected"); }
      job.state = 'done';
    } catch (e) {
      if (e !== STOP) { job.error = (e && e.message) || Tx('SayThatFileCouldNotBeRead', "That file could not be read"); }
      job.state = job.error ? 'failed' : 'stopped';
    }
    job.busy = false; st.state = 'done';
    if (route()[0] === 'mydata') render();
  }
  // What a service remembers, pasted: a thing to a line, written as AI Memory.
  async function mdPasteAdd(key) {
    const D = await mdLib(), lines = D ? D.memoryLines(md.paste[key] || '') : [], say = w => { md.pasteSaid = { key, text: w }; mdPaint(); };
    if (!D) return say(Tx('SayTheReaderDidNotLoadCheckYourConnectionAndCho9hpm', "The reader did not load. Check your connection and choose the file again"));
    if (!lines.length) return say(Tx('SayPasteWhatItWroteFirstAFactToALine11d0', "Paste what it wrote first: a fact to a line"));
    const b = await mdSend('/api/mydata', { begin: { provider: key } });
    if (!b || !b.ok) return say((b && b.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    let wrote = 0;
    for (let i = 0; i < Math.min(lines.length, 1200); i += 300) {
      const r = await mdSend('/api/mydata/bring', { import: b.import.id, items: [{ kind: 'memory', id: 'memory' + (i ? '~' + (i / 300 + 1) : ''), messages: lines.slice(i, i + 300).map(t => ({ r: 'u', t })) }] });
      const x = r && r.ok && r.items && r.items[0];
      if (!x || x.error) return say((x && x.error) || (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      wrote += x.wrote || 0;
    }
    md.paste[key] = ''; md.pasteSaid = { key, ok: true, text: wrote ? Tx('SayAddedToYourAIMemory8f1h', "{} added to your AI Memory", n(wrote)) : Tx('SayAllOfThatIsInYourAIMemoryAlready1tne', "All of that is in your AI Memory already") };
    render();
  }
  // Taking an import back: asked once more, then voided a step at a time until nothing of it is left.
  async function mdTakeBack(id) {
    const x = ((md.data && md.data.imports) || []).find(i => i.id === id); if (!x) return;
    const what = [x.chats ? Tx('SayConversations5hwy', "{} conversations", n(x.chats)) : '', x.memory ? Tx('SayLinesOfMemory62aw', "{} lines of memory", n(x.memory)) : '', x.docs ? Tx('SayDocuments93kl', "{} documents", n(x.docs)) : ''].filter(Boolean).join(', ');
    if (!(await sure(Tx('SayTakeThisImportBack7uye', "Take this import back?"), Tx('SayTakeItBack', "Take it back"), (what ? Tx('SayItWrote1eud', "It wrote {}.", what) + ' ' : '') + Tx('SayTheyComeOffTheSiteAndItsFileCanNoLongerBeOpe09si', "They come off the site and its file can no longer be opened. The ledger keeps the chains that wrote them: nothing on it is ever deleted.")))) return;
    md.back = { id, posts: 0 }; mdPaint();
    for (let turn = 0; turn < 4000; turn++) {
      const r = await mdSend('/api/mydata', { remove: { import: id, confirmed: true } });
      if (!r || !r.ok) { md.back = null; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return render(); }
      md.back.posts += r.posts || 0; mdTick();
      if (r.done) break;
    }
    md.back = null; toast(Tx('SayTheImportIsTakenBack', "The import is taken back")); render();
  }
  // The other way: the member's conversations with AI agents, read a page at a time and written here as one file.
  async function mdOut(shape) {
    if (md.out) return;
    const D = await mdLib(); if (!D) return toast(Tx('SayTheReaderDidNotLoadCheckYourConnectionAndCho9hpm', "The reader did not load. Check your connection and choose the file again"));
    md.out = { shape, got: 0 }; mdPaint();
    const convs = []; let before = '';
    try {
      for (let turn = 0; turn < 2000; turn++) {
        const r = await ask('/api/mydata/chats?n=30' + (before ? '&before=' + encodeURIComponent(before) : ''));
        if (!r || !r.ok) throw new Error((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
        convs.push(...r.rows); md.out.got = convs.length; mdTick();
        if (!r.more) break; before = r.more;
      }
      if (!convs.length) { md.out = null; mdPaint(); return toast(Tx('SayYouHaveNoConversationsWithAIAgentsToTakeOutY5x8e', "You have no conversations with AI agents to take out yet")); }
      const enc = new TextEncoder(), day = new Date().toISOString().slice(0, 10), acct = D.nameOf('member:' + ME.handle);
      const blob = shape === 'md' ? new Blob([D.toMarkdown(convs, { you: Tx('SayYou', "You") })], { type: 'text/markdown' })
        : new Blob(D.zipStore(shape === 'claude' ? [{ name: 'conversations.json', bytes: enc.encode(JSON.stringify(convs.map(c => D.toClaude(c, acct)))) }, { name: 'users.json', bytes: enc.encode(JSON.stringify([{ uuid: acct, full_name: ME.name || ME.handle }])) }]
          : [{ name: 'conversations.json', bytes: enc.encode(JSON.stringify(convs.map(D.toChatGPT))) }, { name: 'user.json', bytes: enc.encode(JSON.stringify({ id: acct })) }]), { type: 'application/zip' });
      mdSave(blob, 'mench-' + ME.handle.toLowerCase() + '-' + (shape === 'md' ? 'ai-chats-' + day + '.md' : 'as-' + shape + '-' + day + '.zip'));
      toast(Tx('SayConversationsWrittenToTheFile2vg8', "{} conversations written to the file", n(convs.length)));
    } catch (e) { toast((e && e.message) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    md.out = null; mdPaint();
  }
  const mdSave = (blob, name) => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  // what the member asked AIs here to remember and to do, as words another service can be given
  async function mdMemory() {
    const r = await ask('/api/mydata/memory');
    if (!r || !r.ok) return null;
    return [r.memory.length ? Tx('SayWhatToRememberAboutMe4opn', "What to remember about me:") + '\n' + r.memory.map(t => '- ' + t.replace(/\s*\n\s*/g, ' ')).join('\n') : '', r.instructions.length ? Tx('SayHowIWantYouToAnswer01ie', "How I want you to answer:") + '\n' + r.instructions.map(t => '- ' + t.replace(/\s*\n\s*/g, ' ')).join('\n') : ''].filter(Boolean).join('\n\n');
  }

  /* ---------- the page ---------- */
  const mdBar = v => '<span class="mdbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(v * 100) + '"><i style="width:' + Math.max(0, Math.min(100, v * 100)).toFixed(1) + '%"></i></span>';
  // an import that is running, or how the last one ended
  function mdJob(job) {
    const share = job.of ? Math.min(1, job.wrote / job.of) : job.state === 'chats' ? 0 : 1;
    if (job.busy) return '<div class="mdjob" data-mdjob aria-live="polite"><p><b>' + (job.state === 'file' ? Hx('SayKeepingTheFileInYourDrive52hc', "Keeping the file in your Drive") : job.state === 'memory' ? Hx('SayWritingWhatItRemembered', "Writing what it remembered") : job.state === 'docs' ? Hx('SayWritingTheDocuments', "Writing the documents") : Hx('SayWritingTheConversations', "Writing the conversations")) + '</b> <span class="dim">'
      + (job.state === 'file' ? Math.round(job.up * 100) + '%' : Hx('SayOfPosts1wie', "{} of {} posts", n(job.wrote), n(job.of))) + '</span></p>' + mdBar(job.state === 'file' ? job.up : share)
      + '<p class="dim">' + Hx('SayKeepThisPageOpenUntilItIsDoneIfItIsInterrupt8m5f', "Keep this page open until it is done. If it is interrupted, choose the same file again and it goes on from where it stopped.") + '</p>'
      + (job.state === 'file' ? '' : '<p><button type="button" class="btn small line" data-mdstop' + (job.stop ? ' disabled' : '') + '>' + (job.stop ? Hx('SayStopping5r49', "Stopping…") : Hx('SayStop', "Stop")) + '</button></p>') + '</div>';
    const head = job.state === 'done' ? Hx('SayItIsBroughtIn', "It is brought in") : job.state === 'stopped' ? Hx('SayStopped', "Stopped") : Hx('SayItStoppedBeforeTheEnd', "It stopped before the end");
    return '<div class="mdjob ' + (job.state === 'done' ? 'ok' : 'warn') + '" aria-live="polite"><p><b>' + head + '</b></p><ul class="mdsum">'
      + (job.wrote ? '<li>' + Hx('SayPostsWritten38gv', "{} posts written", n(job.wrote)) + '</li>' : '') + (job.lines ? '<li>' + Hx('SayLinesAddedToWhatAIsAreToldAboutYou7ioc', "{} lines added to what AIs are told about you", n(job.lines)) + '</li>' : '')
      + (job.kept ? '<li>' + Hx('SayTheFileIsKeptInYourDriveSealed0uh3', "The file is kept in your Drive, sealed: {}", mdBytes(job.kept)) + '</li>' : '') + (job.fileWhy ? '<li class="warn">' + esc(job.fileWhy) + '</li>' : '')
      + (job.later ? '<li class="warn">' + Hx('SaySomeConversationsHadChangedOnTheLedgerMeanwh3ny1', "Some conversations had changed on the ledger meanwhile. Choose the file again to finish them") + '</li>' : '')
      + (job.skipped ? '<li class="warn">' + Hx('SayConversationsWereNotWritten2to2', "{} conversations were not written: {}", n(job.skipped), esc(job.why || '')) + '</li>' : '') + (job.error ? '<li class="warn">' + esc(job.error) + '</li>' : '')
      + (!job.wrote && !job.lines && !job.kept && !job.error && !job.skipped ? '<li>' + Hx('SayEverythingInItWasHereAlready', "Everything in it was here already") + '</li>' : '') + '</ul>'
      + '<p class="mdnext"><a class="btn small" href="' + urlOf('aichats') + '">' + Hx('SaySeeThemInAIChats0gzr', "See them in AI Chats") + '</a> <a class="btn small line" href="' + urlOf('drive') + '?tab=files">' + Hx('SayOpenYourDrive230r', "Open your Drive") + '</a> <button type="button" class="btn small line" data-mdclear="' + esc(job.key) + '">' + Hx('SayChooseAnotherFile', "Choose another file") + '</button></p></div>';
  }
  // what the first reading found in a file, and what of it the member wants
  function mdFound(p, st) {
    const s = st.sum, as = mdProv(st.as), tick = (k, label, note, off) => '<label class="mdwant' + (off ? ' off' : '') + '"><input type="checkbox" data-mdwant="' + k + '" data-mdkey="' + esc(p.key) + '"' + (st.want[k] && !off ? ' checked' : '') + (off ? ' disabled' : '') + '><span><b>' + label + '</b>' + (note ? '<small class="dim">' + note + '</small>' : '') + '</span></label>';
    const range = s.first && s.last ? Hx('SayFromTo4q98', "from {} to {}", esc(mdDay(s.first)), esc(mdDay(s.last))) : '';
    const nothing = !st.posts && !st.memory.length && !st.told.length && !st.docPosts;
    return '<div class="mdfound"><p class="mdfile"><b>' + esc(st.name) + '</b> <span class="dim">' + mdBytes(st.bytes) + '</span>' + (st.as !== p.key && s.conversations ? ' <span class="mdas">' + Hx('SayThisIsAFileOfItIsBroughtInAsThat3qa4', "This is a file of {}: it is brought in as that", esc(mdName(as))) + '</span>' : '') + '</p>'
      + (s.conversations ? '<p>' + Hx('SayConversationsMessages3xym', "{} conversations, {} messages", n(s.conversations), n(s.messages)) + (range ? ', ' + range : '') + '. <span class="dim">' + (st.same || st.grown ? Hx('SayAreNewHaveGrownSinceAreHereAlready4d8d', "{} are new, {} have grown since, {} are here already.", n(st.fresh), n(st.grown), n(st.same)) : Hx('SayNoneOfThemIsHereYet8anw', "None of them is here yet.")) + '</span></p>'
        : '<p>' + Hx('SayNoConversationsThatAreReadHereWereFoundInIt496z', "No conversations that are read here were found in it.") + '</p>')
      + (s.unread || s.bad ? '<p class="dim">' + Hx('SayEntriesInItWereNotConversationsOrCouldNotBeR9z4k', "{} entries in it were not conversations, or could not be read, and are left out.", n(s.unread + s.bad)) + '</p>' : '')
      + '<div class="mdwants">'
      + (s.conversations ? tick('chats', Hx('SayTheConversations', "The conversations"), st.posts ? Hx('SayPostsOnlyYouCanOpenOneForEachConversationAnd26aw', "{} posts only you can open: one for each conversation and one for each message, the service's answers written in its name", n(st.posts)) : Hx('SayAllOfThemAreHereAlready', "All of them are here already"), !st.posts) : '')
      + (st.memory.length ? tick('memory', Hx('SayWhatItRememberedAboutYou', "What it remembered about you"), Hx('SayLinesAsAIMemoryToldToTheAgentThatAnswersAPos7cr5', "{} lines, as AI Memory: told to the agent that answers a post of yours, when it bears on it", n(st.memory.length))) : '')
      + (st.told.length ? tick('instructions', Hx('SayWhatYouToldItToDo', "What you told it to do"), Hx('SayAsAIInstructionsWhichEveryAgentThatAnswersYo8ekl', "As AI Instructions, which every agent that answers you follows. Off unless you tick it")) : '')
      + (st.docs.length ? tick('docs', Hx('SayTheDocumentsOfYourProjects', "The documents of your projects"), Hx('SayDocumentsPosts61jx', "{} documents, {} posts", n(st.docs.length), n(st.docPosts))) + tick('knowledge', Hx('SayLetAgentsDrawOnThoseDocuments', "Let agents draw on those documents"), Hx('SayAsAIKnowledgeTheTwelveNewestDocumentsYouKeep65xg', "As AI Knowledge. The twelve newest documents you keep that way are searched for an answer")) : '')
      + tick('file', Hx('SayKeepTheFileInMyDrive86mi', "Keep the file in my Drive"), st.bytes > MD_KEEP ? Hx('SayItIsLargerThanTheThatAreKept4l73', "It is larger than the {} that are kept", mdBytes(MD_KEEP)) : Hx('SaySealedInThisSitesFileStoreItOpensOnlyForYou2bbj', "Sealed in this site's file store: it opens only for you"), st.bytes > MD_KEEP)
      + '</div>'
      + (st.left !== undefined && st.posts + st.docPosts > st.left ? '<p class="warn">' + Hx('SayYouCanBringInMorePostsTodayOfADayItStopsTher0ecw', "You can bring in {} more posts today, of {} a day. It stops there, and goes on tomorrow from where it stopped when you choose this file again.", n(st.left), n(md.data.limits.day)) + '</p>' : '')
      + '<p class="mdgo"><button type="button" class="btn" data-mdgo="' + esc(p.key) + '">' + (nothing ? Hx('SayKeepTheFile', "Keep the file") : Hx('SayBringItIn', "Bring it in")) + '</button> <button type="button" class="btn line" data-mdclear="' + esc(p.key) + '">' + Hx('SayChooseAnotherFile', "Choose another file") + '</button></p></div>';
  }
  // one service, open: its steps, the file, and the prompt that brings what it remembers
  function mdPanel(p) {
    const st = md.scan[p.key], job = md.job && md.job.key === p.key ? md.job : null, steps = mdSteps(p.key), note = mdNotes(p.key), said = md.pasteSaid && md.pasteSaid.key === p.key ? md.pasteSaid : null;
    const file = !steps.length ? '' : job ? mdJob(job)
      : !st ? '<div class="mddrop" data-mddrop="' + esc(p.key) + '"><input type="file" id="mdfile-' + esc(p.key) + '" data-mdfile="' + esc(p.key) + '" accept=".zip,.json,application/zip,application/json" hidden><p><button type="button" class="btn" data-mdpick="' + esc(p.key) + '">' + icon('upload') + '<span>' + Hx('SayChooseTheFile', "Choose the file") + '</span></button></p><p class="dim">' + Hx('SayOrDropItHereItIsReadInYourBrowserNothingIsWr1aiz', "Or drop it here. It is read in your browser: nothing is written until you say so.") + '</p></div>'
      : st.state === 'reading' ? '<div class="mdjob" aria-live="polite"><p><b>' + Hx('SayReading9m0g', "Reading {}", esc(st.name)) + '</b> <span class="dim" data-mdseen>' + (st.seen ? Hx('SayConversationsSoFar4luo', "{} conversations so far", n(st.seen)) : '') + '</span></p>' + mdBar(0) + '</div>'
      : st.state === 'none' ? '<div class="mdjob warn"><p><b>' + (st.html ? Hx('SayThisIsTakeoutsPageOfHTMLWhichIsNotReadHere195w', "This is Takeout's page of HTML, which is not read here") : Hx('SayNothingInThisFileIsReadHere', "Nothing in this file is read here")) + '</b></p><p class="dim">' + (st.html ? Hx('SayAskTakeoutAgainWithTheRecordsOfMyActivitySet80w8', "Ask Takeout again with the records of My Activity set to JSON, as step 3 says.") : Hx('SayItHoldsNoListOfConversationsInAShapeThisPage2561', "It holds no list of conversations in a shape this page knows.")) + '</p><p><button type="button" class="btn small line" data-mdclear="' + esc(p.key) + '">' + Hx('SayChooseAnotherFile', "Choose another file") + '</button></p></div>'
      : st.state === 'failed' ? '<div class="mdjob warn"><p><b>' + esc(st.error) + '</b></p><p><button type="button" class="btn small line" data-mdclear="' + esc(p.key) + '">' + Hx('SayChooseAnotherFile', "Choose another file") + '</button></p></div>'
      : mdFound(p, st);
    return '<div class="mdpanel">' + (steps.length ? '<ol class="mdsteps">' + steps.map(s => '<li>' + s + '</li>').join('') + '</ol>' + (note ? '<p class="dim mdnote2">' + note + '</p>' : '') + file : '')
      + '<details class="mdmem"' + (!steps.length || md.paste[p.key] || said ? ' open' : '') + '><summary>' + (steps.length ? Hx('SayOrBringInOnlyWhatItRemembersAboutYou', "Or bring in only what it remembers about you") : Hx('SayBringInWhatItRemembersAboutYou', "Bring in what it remembers about you")) + '</summary>'
      + '<ol class="mdsteps"><li>' + Hx('SayCopyThisPromptAndSendItToInANewChat7q48', "Copy this prompt and send it to {} in a new chat.", esc(mdName(p))) + '<span class="mdprompt"><code data-mdprompt>' + esc(mdPrompt()) + '</code><button type="button" class="btn small line" data-mdcopy>' + icon('copy') + '<span>' + Hx('SayCopy', "Copy") + '</span></button></span></li>'
      + '<li>' + Hx('SayPasteItsAnswerHere2w5f', "Paste its answer here.") + '<textarea class="field" rows="5" data-mdpaste="' + esc(p.key) + '" spellcheck="false" aria-label="' + Hx('SayWhatItWroteAboutYou', "What it wrote about you") + '">' + esc(md.paste[p.key] || '') + '</textarea></li></ol>'
      + (said ? '<p class="' + (said.ok ? 'mdok' : 'warn') + '" role="status">' + esc(said.text) + '</p>' : '')
      + '<p><button type="button" class="btn small" data-mdadd="' + esc(p.key) + '">' + Hx('SayAddItToMyAIMemory5p8q', "Add it to my AI Memory") + '</button> <span class="dim">' + Hx('SayAFactToALineEachAPostOnlyYouCanOpen571b', "A fact to a line, each a post only you can open.") + '</span></p></details></div>';
  }
  function mdIn(r) {
    const by = new Map(); for (const x of r.imports) { const c = by.get(x.provider) || { chats: 0, memory: 0 }; c.chats += x.chats; c.memory += x.memory; by.set(x.provider, c); }
    const has = p => { const c = by.get(p.key); return !c ? '' : [c.chats ? Hx('SayConversations5hwy', "{} conversations", n(c.chats)) : '', c.memory ? Hx('SayLinesOfMemory62aw', "{} lines of memory", n(c.memory)) : ''].filter(Boolean).join(', '); };
    const row = p => { const open = md.open === p.key;
      return '<li class="' + (open ? 'open' : '') + (p.connected ? ' on' : '') + '"><button type="button" class="mdhead" data-mdopen="' + esc(p.key) + '" aria-expanded="' + open + '">' + (p.app ? avatar(p.app, 's') : '<span class="av s">' + icon('robot') + '</span>')
        + '<span class="mdn"><b>' + esc(mdName(p)) + '</b><small class="dim">' + [p.connected ? '<i class="mdon">' + Hx('SayConnected', "Connected") + '</i>' : '', esc(mdReads(p) || Tx('SayMemoryByAPrompt0h47', "memory, by a prompt"))].filter(Boolean).join(' · ') + '</small></span><span class="mdhas dim">' + has(p) + '</span>' + icon(open ? 'chevron-up' : 'chevron-down') + '</button>' + (open ? mdPanel(p) : '') + '</li>'; };
    const imp = x => { const p = mdProv(x.provider), back = md.back && md.back.id === x.id;
      return '<li><span class="mdn"><b>' + esc(mdName(p)) + '</b><small class="dim">' + [esc(mdDay(new Date(x.at).getTime())), x.chats ? Hx('SayConversationsMessages3xym', "{} conversations, {} messages", n(x.chats), n(x.messages)) : '', x.memory ? Hx('SayLinesOfMemory62aw', "{} lines of memory", n(x.memory)) : '', x.instructions ? Hx('SayInstructions6tbe', "{} instructions", n(x.instructions)) : '', x.docs ? Hx('SayDocuments93kl', "{} documents", n(x.docs)) : ''].filter(Boolean).join(' · ') + '</small></span>'
        + (x.file ? '<a class="btn small line" href="' + esc(x.file.url) + '" target="_blank" rel="noopener" download>' + Hx('SayTheFile6xlc', "The file, {}", mdBytes(x.file.bytes)) + '</a>' : '')
        + (back ? '<span class="dim" data-mdbacksaid>' + Hx('SayTakingItBackPosts8dci', "Taking it back: {} posts", n(md.back.posts)) + '</span>' : '<button type="button" class="btn small line" data-mdback="' + esc(x.id) + '">' + Hx('SayTakeBack', "Take back") + '</button>') + '</li>'; };
    return '<ul class="mdfacts"><li>' + icon('lock') + '<span>' + Hx('SayWhatYouBringInIsWrittenAsPostsOnlyYouCanOpen472q', "What you bring in is written as posts only you can open on this site. An agent is told of it only when it answers a post that is yours alone.") + '</span></li>'
      + '<li>' + icon('circle-info') + '<span>' + Hx('SayNothingOnTheLedgerIsEncryptedSoWhoeverRunsTh4tbl', "Nothing on the ledger is encrypted, so whoever runs this site's database can read it, as with any post. And the ledger never deletes: an import you take back comes off the site, and the chains that wrote it stay.") + '</span></li>'
      + '<li>' + icon('circle-check') + '<span>' + Hx('SayNoAIIsAskedAnythingWhileItIsBroughtInItCosts3sfw', "No AI is asked anything while it is brought in. It costs you nothing.") + '</span></li></ul>'
      + '<h2 class="sec"><span>' + Hx('SayBringInFrom', "Bring in from") + '</span></h2><ul class="mdprov">' + r.providers.map(row).join('') + '</ul>'
      + '<h2 class="sec"><span>' + Hx('SayBroughtIn', "Brought in") + '</span><b>' + n(r.imports.length) + '</b></h2>'
      + (r.imports.length ? '<ul class="mdimports">' + r.imports.map(imp).join('') + '</ul>' : empty(Tx('SayNothingBroughtInYet', "Nothing brought in yet"), Tx('SayOpenAServiceAboveAndFollowItsSteps9mx9', "Open a service above and follow its steps.")));
  }
  function mdOutHtml(r) {
    const busy = md.out, b = (shape, label) => '<button type="button" class="btn small' + (shape === 'chatgpt' ? '' : ' line') + '" data-mdout="' + shape + '"' + (busy ? ' disabled' : '') + '>' + label + '</button>';
    const where = [[Tx('SayGemini', "Gemini"), Mx('SayOnGeminiGoogleComOpenSettingsHelpThenImportM23ur', "On gemini.google.com open <b>Settings & help</b>, then <b>Import memory to Gemini</b>. Under Import chats press <b>Add</b> and choose the .zip written as a ChatGPT or a Claude export: Gemini takes both, up to five a day. Paste the memory text into the box on that page and press <b>Add memory</b>. Google does not offer this in the EEA, Switzerland or the United Kingdom, nor to work, school or supervised accounts.")],
      [Tx('SayClaude', "Claude"), Mx('SayOpenSettingsThenYourClaudeMemoryOrCapabiliti0cq1', "Open <b>Settings</b>, then <b>Your Claude</b> (Memory or Capabilities in an older layout), choose <b>Start import</b> and paste the memory text. Claude has no import of conversations: add the document of them to a project, and it reads them there.")],
      [Tx('SayChatGPT05y4', "ChatGPT"), Mx('SayChatGPTHasNoImportOfItsOwnAttachTheDocumentO8v8v', "ChatGPT has no import of its own. Attach the document of your conversations to a chat or a project, and paste the memory text into a chat with the words <b>remember this about me</b>.")],
      [Tx('SayGrokAndOthers', "Grok and others"), Mx('SayAttachTheDocumentOfYourConversationsToAChatA698y', "Attach the document of your conversations to a chat, and paste the memory text into it.")]];
    return '<h2 class="sec"><span>' + Hx('SayYourConversationsWithAIAgents460r', "Your conversations with AI agents") + '</span><b>' + n(md.chats) + '</b></h2>'
      + '<div class="mdout"><p>' + Hx('SayEveryConversationYouStartedWithAnAgentHereAn3bmy', "Every conversation you started with an agent here, and every one you brought in, written as one file in the shape another service reads.") + '</p>'
      + '<p class="mdgo">' + b('chatgpt', Hx('SayAsAChatGPTExportZip3j6m', "As a ChatGPT export (.zip)")) + ' ' + b('claude', Hx('SayAsAClaudeExportZip20x6', "As a Claude export (.zip)")) + ' ' + b('md', Hx('SayAsADocumentToReadMd6j5i', "As a document to read (.md)")) + '</p>'
      + (busy ? '<p class="dim" data-mdoutsaid aria-live="polite">' + Hx('SayReadingYourConversations081o', "Reading your conversations: {}", n(busy.got)) + '</p>' : '') + '</div>'
      + '<h2 class="sec"><span>' + Hx('SayWhatAgentsHereAreToldAboutYou', "What agents here are told about you") + '</span><b>' + n(r.total.memory) + '</b></h2>'
      + '<div class="mdout"><p>' + Hx('SayWhatYouAskedAIsToRememberAndHowYouToldThemTo1of1', "What you asked AIs to remember and how you told them to answer, as a few lines of words to paste into another service.") + '</p>'
      + '<p class="mdgo"><button type="button" class="btn small" data-mdmem="copy">' + icon('copy') + '<span>' + Hx('SayCopyTheMemoryText', "Copy the memory text") + '</span></button> <button type="button" class="btn small line" data-mdmem="save">' + Hx('SayDownloadItMd6rfd', "Download it (.md)") + '</button></p></div>'
      + '<h2 class="sec"><span>' + Hx('SayEverythingYouWroteOnThisSite', "Everything you wrote on this site") + '</span></h2>'
      + '<div class="mdout"><p>' + Hx('SayYourPostsAndYourLinksAsTheLedgerKeepsThemPri8o1s', "Your posts and your links as the ledger keeps them, private ones included.") + '</p><p class="mdgo"><a class="btn small line" href="/api/export.json" target="_blank" rel="noopener" download>' + Hx('SayDownloadAsJSON30m8', "Download as JSON") + '</a> <a class="btn small line" href="/api/export.md" target="_blank" rel="noopener" download>' + Hx('SayDownloadAsMarkdown4l44', "Download as Markdown") + '</a></p></div>'
      + '<h2 class="sec"><span>' + Hx('SayWhereToTakeIt', "Where to take it") + '</span></h2><dl class="mdwhere">' + where.map(w => '<dt>' + esc(w[0]) + '</dt><dd>' + w[1] + '</dd>').join('') + '</dl>';
  }
  // The words of a message as they came: paragraphs, a block of code kept as one, an address made a link. Nothing in them
  // is read as a reference: they are another service's words, and an @ or a # in them names nobody here.
  const mdText = t => { const out = []; let code = null;
    const block = () => { out.push('<pre><code>' + esc(code.join('\n')) + '</code></pre>'); code = null; };
    for (const line of String(t || '').split('\n')) {
      if (/^\s*(```|~~~)/.test(line)) { if (code === null) code = []; else block(); continue; }
      if (code !== null) { code.push(line); continue; }
      if (line.trim()) out.push('<p>' + esc(line).replace(/(^|\s)(https?:\/\/[^\s<]+)/g, (all, lead, url) => lead + '<a href="' + url + '" rel="noopener nofollow" target="_blank">' + url.replace(/^https?:\/\//, '').slice(0, 48) + '</a>') + '</p>');
    }
    if (code !== null) block();
    return out.join(''); };
  // One conversation that was brought in, to read: who said what, in order, and the way to go on with it. A post that
  // asks an agent and leads to this conversation gives the agent all of it; limited to its writer, so is the answer.
  function mdReader(c) {
    const from = c.provider && c.provider.name ? c.provider.name : Tx('SayAnotherAIService7c3v', "Another AI service"), doc = c.kind === 'doc';
    const go = c.agents.length ? '<p class="mdgo">' + c.agents.map(a => '<button type="button" class="btn small line" data-mdcont="' + esc(a.handle) + '" data-mdpost="' + esc(c.post) + '">' + avatar(a, 's') + '<span>' + esc(a.name) + '</span></button>').join('')
        + (c.agents.length > 1 ? '<button type="button" class="btn small" data-mdcont="' + esc(H('AllAIAgents')) + '" data-mdpost="' + esc(c.post) + '">' + Hx('SayAllMyAgents', "All my agents") + '</button>' : '') + '</p>'
      : '<p class="mdgo"><a class="btn small" href="' + urlOf('agents') + '">' + Hx('SayConnectAnAgentFirst', "Connect an agent first") + '</a></p>';
    return appHead('MyData') + '<div class="mydata mdread"><nav class="drvpath" aria-label="' + esc(W('MyData')) + '"><a href="' + (doc ? urlOf('mydata') : urlOf('aichats')) + '" data-back>' + icon('arrow-left') + '<span>' + esc(doc ? W('MyData') : W('AIChats')) + '</span></a></nav>'
      + '<header class="mdchead"><h2>' + esc(c.title) + '</h2><p class="dim">' + [esc(from), c.at ? esc(mdDay(c.at)) : '', doc ? Hx('SayParts5fqj', "{} parts", n(c.messages.length)) : Hx('SayMessages9zej', "{} messages", n(c.messages.length)), Hx('SayBroughtInWithMyData5pgq', "brought in with My Data")].filter(Boolean).join(' · ') + '</p></header>'
      + (c.messages.length ? '<ol class="mdtalk' + (doc ? ' doc' : '') + '">' + c.messages.map(m => '<li class="' + (m.r === 'u' ? 'you' : 'ai') + '">' + (doc ? '' : '<small>' + (m.r === 'u' ? Hx('SayYou', "You") : esc(m.by || from)) + '</small>') + '<div class="text">' + mdText(m.t) + '</div></li>').join('') + '</ol>'
        : empty(Tx('SayNothingOfItIsLeft', "Nothing of it is left"), Tx('SayItsMessagesWereTakenBack8tm2', "Its messages were taken back.")))
      + '<section class="mdcont"><h3>' + (doc ? Hx('SayAskAnAgentAboutIt', "Ask an agent about it") : Hx('SayGoOnWithIt', "Go on with it")) + '</h3><p class="dim">' + Hx('SayAskAnyAgentYouHaveConnectedItIsGivenAllOfThi63py', "Ask any agent you have connected. It is given all of this, whichever service it came from, and its answer opens only for you.") + '</p>' + go + '</section></div>';
  }
  const mdHtml = () => { const r = md.data, out = md.tab === 'out';
    return appHead('MyData', '<b class="hnum">' + n(r.total.chat) + '</b>') + '<div class="mydata">'
      + '<nav class="tabs sub" aria-label="' + esc(W('MyData')) + '"><a href="' + urlOf('mydata') + '"' + (out ? '' : ' aria-current="page"') + '><span>' + Hx('SayBringIn', "Bring in") + '</span></a><a href="' + urlOf('mydata') + '?tab=out"' + (out ? ' aria-current="page"' : '') + '><span>' + Hx('SayTakeOut', "Take out") + '</span></a></nav>'
      + (out ? mdOutHtml(r) : mdIn(r)) + '</div>'; };
  // drawn again from what the page holds, without asking the server: a panel opened, a file read, a job that moved on
  function mdPaint() {
    if (route()[0] !== 'mydata' || !md.data) return;
    const main = $('main'), on = document.activeElement, key = on && main.contains(on) ? (on.dataset.mdpaste ? '[data-mdpaste="' + on.dataset.mdpaste + '"]' : on.dataset.mdopen ? '[data-mdopen="' + on.dataset.mdopen + '"]' : '') : '', at = on && on.selectionStart;
    main.innerHTML = mdHtml();
    if (key) { const el = main.querySelector(key); if (el) { el.focus({ preventScroll: true }); if (el.tagName === 'TEXTAREA' && at !== undefined) try { el.setSelectionRange(at, at); } catch (e) { /* not a box with a caret */ } } }
  }
  // only the numbers of what is running, written into the page as it stands
  function mdTick() {
    if (route()[0] !== 'mydata') return;
    const j = md.job, box = document.querySelector('[data-mdjob]');
    if (j && j.busy && box) { const tmp = document.createElement('div'); tmp.innerHTML = mdJob(j); box.replaceWith(tmp.firstChild); }
    const seen = document.querySelector('[data-mdseen]'), st = md.open && md.scan[md.open]; if (seen && st && st.seen) seen.textContent = Tx('SayConversationsSoFar4luo', "{} conversations so far", n(st.seen));
    const back = document.querySelector('[data-mdbacksaid]'); if (back && md.back) back.textContent = Tx('SayTakingItBackPosts8dci', "Taking it back: {} posts", n(md.back.posts));
    const outs = document.querySelector('[data-mdoutsaid]'); if (outs && md.out) outs.textContent = Tx('SayReadingYourConversations081o', "Reading your conversations: {}", n(md.out.got));
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest('.mydata')) return;
    const t = k => e.target.closest('[data-' + k + ']');
    let b;
    if ((b = t('mdopen'))) { md.open = md.open === b.dataset.mdopen ? '' : b.dataset.mdopen; return mdPaint(); }
    if ((b = t('mdpick'))) { const f = $('mdfile-' + b.dataset.mdpick); if (f) f.click(); return; }
    if ((b = t('mdclear'))) { if (md.job && md.job.busy) return; delete md.scan[b.dataset.mdclear]; if (md.job && md.job.key === b.dataset.mdclear) md.job = null; return mdPaint(); }
    if ((b = t('mdgo'))) { b.disabled = true; return mdBring(b.dataset.mdgo); }
    if (t('mdstop')) { if (md.job) md.job.stop = true; return mdTick(); }
    if ((b = t('mdcopy'))) { const c = b.parentElement.querySelector('[data-mdprompt]'); try { await navigator.clipboard.writeText(c ? c.textContent : ''); toast(Tx('SayThePromptIsCopied', "The prompt is copied")); } catch (err) { toast(Tx('SayTheClipboardIsClosedToThisPageSelectThePromp4tl1', "The clipboard is closed to this page: select the prompt and copy it")); } return; }
    if ((b = t('mdadd'))) { b.disabled = true; return mdPasteAdd(b.dataset.mdadd); }
    if ((b = t('mdback'))) return mdTakeBack(b.dataset.mdback);
    if ((b = t('mdcont'))) return composer({ text: '\n\n@' + b.dataset.mdcont + '\n;@' + ME.handle + '\n#' + b.dataset.mdpost, atStart: true });      // the question goes on the first line, left empty for it (a box drops the first line break it is given, hence two); under it the agent, the limit, and the conversation it leads to
    if ((b = t('mdout'))) return mdOut(b.dataset.mdout);
    if ((b = t('mdmem'))) { const text = await mdMemory();
      if (text === null) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      if (!text) return toast(Tx('SayNothingIsKeptForAgentsToBeToldAboutYouYet', "Nothing is kept for agents to be told about you yet"));
      if (b.dataset.mdmem === 'save') return mdSave(new Blob([text + '\n'], { type: 'text/markdown' }), 'mench-' + ME.handle.toLowerCase() + '-memory.md');
      try { await navigator.clipboard.writeText(text); toast(Tx('SayTheMemoryTextIsCopied', "The memory text is copied")); } catch (err) { toast(Tx('SayTheClipboardIsClosedToThisPageDownloadItInst516u', "The clipboard is closed to this page: download it instead")); } }
  });
  document.addEventListener('change', e => {
    const f = e.target.matches && e.target.matches('input[data-mdfile]') ? e.target : null, w = e.target.matches && e.target.matches('input[data-mdwant]') ? e.target : null;
    if (f && f.files && f.files[0]) return void mdRead(f.dataset.mdfile, f.files[0]);
    if (w) { const st = md.scan[w.dataset.mdkey]; if (st) st.want[w.dataset.mdwant] = w.checked; }
  });
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('textarea[data-mdpaste]')) { md.paste[e.target.dataset.mdpaste] = e.target.value; if (md.pasteSaid) md.pasteSaid = null; } });
  for (const ev of ['dragover', 'drop']) document.addEventListener(ev, e => { const box = e.target.closest && e.target.closest('[data-mddrop]'); if (!box) return; e.preventDefault();
    if (ev === 'drop' && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) mdRead(box.dataset.mddrop, e.dataTransfer.files[0]); });
  window.addEventListener('beforeunload', e => { if (md.job && md.job.busy) { e.preventDefault(); e.returnValue = ''; } });      // an import that is running is not left by accident
  views.mydata = async () => {
    if (!ME) return signInFirst();
    document.title = W('MyData') + ' | ' + SITE.name;
    const chat = new URLSearchParams(location.search).get('chat');
    if (chat) {                                             // one conversation that was brought in, to read
      md.data = null;
      const c = await get('/api/mydata/chat?post=' + encodeURIComponent(chat)).catch(e => ({ ok: false, error: e.message }));
      return c && c.ok ? mdReader(c) : appHead('MyData') + empty(Tx('SayThatConversationIsNotHere', "That conversation is not here"), (c && c.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    }
    md.tab = new URLSearchParams(location.search).get('tab') === 'out' ? 'out' : 'in';
    const [r, c] = await Promise.all([get('/api/mydata'), md.tab === 'out' ? get('/api/aichats?n=1').catch(() => null) : null]);
    if (!r || !r.ok || !r.providers) return appHead('MyData') + empty(Tx('SayThatDidNotLoad', "That did not load"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    md.data = r; if (c) md.chats = c.total || 0;
    if (!md.open && !r.imports.length && r.providers.length) md.open = r.providers[0].key;      // a first visit opens on the first service: one the member has connected, where there is one
    return mdHtml();
  };
