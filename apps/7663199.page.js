  /* My Data: "import data from any other model company, such as Claude or ChatGPT, into MENCH ... It would look at my current
     connections and see which agents I've already connected ... step-by-step instructions in each, and once I do that, I can
     easily upload the files there."
     The services stand in a list, the ones the member has connected first. Each opens on its own steps, then takes the
     file, or the files of one export together. They are read here, in the member's own browser (apps/7663199.browser.js): what is in them, and
     what of them is not read, is said before anything is written, and what is on Mench already is passed over. What the service
     remembers comes first, as lines, and only the ticked ones are written. The messages are off until the member asks for them and says yes
     once more. The files themselves are kept, sealed, in the member's Drive. Everything the page shows is drawn from `md`, since the page
     is drawn again each time Mench moves, and it moves with every piece that is written. */
  const md = { open: '', tab: 'in', data: null, scan: {}, job: null, paste: {}, out: null, chats: 0 };
  const mdLib = () => come('7663199.browser').then(() => window.MenchData, () => null);      // the script that reads them, once somebody needs it
  const mdDay = ms => { try { return ms ? new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : ''; } catch (e) { return ''; } };
  const mdProv = key => ((md.data && md.data.providers) || []).find(p => p.key === key) || null;
  const mdName = p => p && p.app ? p.app.name : Tx('SayAnotherAIService7c3v', "Another AI service");
  const MD_KEEP = 300 * 1048576;                            // the largest file that is kept (apps/12524.js)
  // What each service hands over, and where to ask for it: the steps as its own help pages give them. (each service's steps
  // are a list on Mench, in the order of its followers: apps/7748583.js)
  const mdSteps = key => { const list = { chatgpt: 'MyDataFromChatGPT', claude: 'MyDataFromClaude', gemini: 'MyDataFromGemini', grok: 'MyDataFromGrok', muse: 'MyDataFromMetaAI' }[key]; return list ? menuChoices(list).map(e => menuRich(e.name)) : []; };
  const mdNotes = key => key === 'chatgpt' ? Hx('SayABusinessOrEnterpriseTeamCannotExportThisWay0ke1', "A Business or Enterprise team cannot export this way: its owner can.")
    : key === 'claude' ? Hx('SayTheFilesYouAttachedToAChatAreNotInTheExport3q73', "The files you attached to a chat are not in the export.")
    : key === 'gemini' ? Hx('SayTakeoutListsEachPromptWithItsAnswerByTimeAnd6ujo', "Takeout lists each prompt with its answer by time and not by chat, so each day of yours is kept together as one {conversation}.") : '';
  const mdReads = p => (p.reads || []).map(k => k === 'chats' ? Tx('SayConversations1l4b', "{conversations}") : k === 'memory' ? Tx('SayMemory0i23', "memory") : k === 'instructions' ? Tx('SayYourInstructions3iso', "your instructions") : k === 'docs' ? Tx('SayProjectDocuments8s4y', "project documents") : '').filter(Boolean).join(', ');
  // what a member pastes into the other service to have it write out what it remembers of them
  const mdPrompt = () => Tx('SayWriteOutEverythingYouHaveRememberedOrLearned8a1c', "Write out everything you have remembered or learned about me: who I am, what I do, the people and projects I mention, how I like you to answer, and any standing instructions I gave you. One fact to a line, each line starting with a dash, in my own words where you have them. Leave nothing out, add nothing you are not sure of, and write nothing else: no heading and no summary.");

  /* What is worth keeping of it, as lines: what the service remembers of its member and of each project they had there, and what they told it to do. Over them stands whom
     they are about: the member, or one of their own here, the one that goes by the same name first. None is ticked before the member ticks it, and one that is on Mench says so.
       [{ id, name, about, groups: [{ name, note, at, order, open, lines: [{ t, kind, guess, at, on, had, open }] }] }] */
  function mdHeads() {
    const heads = new Map(), seen = new Set(), key = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    return { put(id, name, group, lines) {
        const fresh = lines.map(l => ({ t: l.t, kind: l.kind || 'memory', guess: !!l.guess, at: group.at || 0, on: false })).filter(l => { const k = l.t.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); if (!fresh.length) return;
        if (!heads.has(id)) { const a = id ? (md.data.about || []).find(x => key(x.name) === key(name) || key(x.handle) === key(name)) : null; heads.set(id, { id, name, about: a ? a.id : String(ME.id), groups: [] }); }
        const h = heads.get(id), had = h.groups.find(g => g.order === group.order && g.name === group.name); if (had) had.lines.push(...fresh); else h.groups.push({ note: '', at: 0, ...group, open: false, lines: fresh }); },
      list: () => { const all = [...heads.values()].sort((a, b) => (a.id ? 1 : 0) - (b.id ? 1 : 0) || a.name.localeCompare(b.name)); all.forEach(h => h.groups.sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0))); return all; } };
  }
  /* What they asked for in the chats that build Mench (`chats`, apps/7663199.asked.js), out of the conversations of an export that go by the same names: every message they wrote, by chat. What a program wrote into a chat in their name stands between
     its own marks, and is none of it; and what was sent twice in a row is said once. Shown as a head of its own among the lines, with a group for each chat */
  const mdWhen = at => { const d = new Date(at - new Date(at).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16).replace('T', ' '); };
  function mdAsks() {
    const key = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), chats = ((md.data.asks || {}).chats || []).map(c => ({ ...c, key: key(c.name), lines: [] })), of = new Map();
    const chatOf = title => { const k = key(title); if (!of.has(k)) of.set(k, (k && chats.find(c => c.key.startsWith(k) && c.key.length - k.length < 5)) || null); return of.get(k); };      // ("Skills" or "@Skills" there, Skills Chat here)
    const most = longest('CharactersInAnImportedMessage'), add = (c, t, at) => { const when = mdWhen(at), last = c.lines[c.lines.length - 1]; if (last && last.t === t) return;
      if (last && last.when === when) last.t += '\n\n' + t; else c.lines.push({ t, kind: 'asked', guess: false, at, when, chat: c.id, on: false });      // (two of one minute stand as one: a minute of a chat is what tells them apart here)
      const now = c.lines[c.lines.length - 1]; if (now.t.length > most) { now.t = now.t.slice(0, most - 2).trimEnd() + ' …'; now.cut = true; } };
    return { take(p) { const c = chatOf(p.title); if (c) for (const m of p.messages) { const t = m.r === 'u' ? m.t.replace(/<([a-z]+(?:[-_][a-z]+)+)[^>]*>[\s\S]*?<\/\1>/g, '').trim() : '', at = m.at || p.at; if (t && at) add(c, t, at); } },
      head: () => { const groups = chats.filter(c => c.lines.length).map(c => ({ name: c.name, note: '', at: 0, order: '', open: false, lines: c.lines.sort((a, b) => a.at - b.at) })); return groups.length ? { id: 'asked', name: md.data.asks.list.name, asked: true, about: '', groups } : null; } };
  }
  const mdLinesOf = st => st.heads.flatMap(h => h.groups.flatMap(g => g.lines)), mdOn = st => mdLinesOf(st).filter(l => l.on && !l.had && l.t.trim());
  const mdFirst = t => t.split('\n')[0].trim().toLowerCase();      // what tells one line from another, as the server tells them apart
  const mdNice = t => t.charAt(0).toUpperCase() + t.slice(1);

  // The first reading of the files a member chose: what is in them, and what of it Mench holds already. Nothing is written.
  async function mdRead(key, list) {
    const files = [...list].slice(0, 60), size = files.reduce((t, f) => t + f.size, 0); if (!files.length) return;
    const st = md.scan[key] = { key, files, name: files.length > 1 ? Tx('SayFiles6jo0', "{} files", n(files.length)) : files[0].name || '', bytes: size, state: 'reading', seen: 0, heads: [], left: [], want: { chats: false, docs: false, knowledge: false, file: true } };
    mdPaint();
    const D = await mdLib();
    if (md.scan[key] !== st) return;
    if (!D) { st.state = 'failed'; st.error = Tx('SayTheReaderDidNotLoadCheckYourConnectionAndCho9hpm', "The reader did not load. Check your connection and choose the file again"); return mdPaint(); }
    try {
      D.says(md.data.words || {});
      const opened = await D.open(files), sizes = new Map(), order = [], heads = mdHeads(), asks = mdAsks(), docs = [], named = new Map(), you = Tx('SayYou', "You");
      st.left = opened.left; st.links = opened.links; st.opened = opened;
      if (!opened.sources.length) { st.state = 'none'; st.html = !!opened.html; return mdPaint(); }
      const sum = await D.scan(opened, {
        conv: async p => { asks.take(p); sizes.set(p.id, p.messages.length); order.push({ id: p.id, at: p.updated || p.at || 0, chars: p.messages.reduce((t, m) => t + m.t.length, 0) }); st.seen++; if (st.seen % 40 === 0) { mdTick(); await new Promise(r => setTimeout(r, 0)); } },
        memory: async m => { const file = !!m.path, of = m.project ? named.get(m.project) || Tx('SayNotNamedInTheseFiles', "Not named in these files") : you;
          for (const s of m.sections) heads.put(m.project, of, { name: [file ? mdNice(m.name) : '', s.title].filter(Boolean).join(': ') || (m.project ? Tx('SayWhatItRemembersOfIt', "What it remembers of it") : menuSay('MyDataParts', 'memory')), note: m.about, at: m.at, order: file ? (m.path.includes('/') ? '3' : '2') + m.path : '1' }, s.lines); },
        project: async p => { named.set(p.id, p.name);
          if (p.instructions) heads.put(p.id, p.name, { name: menuSay('MyDataParts', 'instructions'), order: '0' }, D.pieces(p.instructions).map(t => ({ t, kind: 'instructions' })));
          for (const d of p.docs) for (const part of D.parts({ id: 'doc:' + p.id + ':' + D.nameOf(d.name), title: d.name + (p.name ? ' (' + p.name + ')' : ''), messages: D.pieces(d.text, 2000).map(t => ({ r: 'u', t })) })) docs.push(part); } }, { zone: -new Date().getTimezoneOffset() });
      if (md.scan[key] !== st) return;
      const as = ['chatgpt', 'claude', 'gemini', 'grok'].includes(sum.provider) ? sum.provider : key, p = mdProv(as);
      if (sum.notes.memory) for (const s of D.sections(sum.notes.memory.text)) heads.put('', you, { name: s.title || menuSay('MyDataParts', 'memory'), order: '1', at: sum.notes.memory.at }, s.lines);
      for (const x of [sum.notes.about, sum.notes.instructions]) if (x) heads.put('', you, { name: menuSay('MyDataParts', 'instructions'), order: '0', at: x.at }, D.pieces(x.text).map(t => ({ t, kind: 'instructions' })));
      const asked = asks.head(); Object.assign(st, { as, sum, sizes, order, heads: [...heads.list(), ...(asked ? [asked] : [])], docs, print: await D.print(files), keep: files.filter(f => f.size <= MD_KEEP && !opened.lists.includes(f.name)) }); st.want.file = !!st.keep.length;
      if (!p || (sum.conversations && !p.app)) { st.state = 'failed'; st.error = Tx('SayThisFileIsFromAServiceThatHasNoAIModelOnThis85nn', "This file is from a service that has no {AI model} on this {site}"); return mdPaint(); }
      // what Mench holds of it already, asked a thousand names at a time
      st.have = new Map(); st.haveDocs = new Map();
      const known = async have => { const r = await post('/api/mydata', { have: { provider: as, ...have } }); if (!r || !r.ok) throw new Error((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); st.left$ = r.left; return r; };
      if (st.heads.length) { const here = new Set((await known({ lines: true })).lines); for (const l of mdLinesOf(st)) if (l.kind !== 'asked') l.had = here.has(mdFirst(l.t)); }
      if (asked) { const here = new Set((await known({ asked: true })).asked); for (const g of asked.groups) for (const l of g.lines) l.had = here.has(l.chat + ' ' + l.when); }
      for (const [kind, ids, into] of [['chat', [...sizes.keys()], st.have], ['doc', docs.map(d => d.id), st.haveDocs]])
        for (let i = 0; i < ids.length; i += 1000) for (const [id, k] of Object.entries((await known({ kind, ids: ids.slice(i, i + 1000) })).have || {})) into.set(id, k);
      let fresh = 0, grown = 0, same = 0, intents = 0;
      // (a conversation or a document that is not here yet is an intent of its own, beside one for each of its messages or parts)
      for (const [id, k] of sizes) { const had = st.have.get(id); if (had === undefined) { fresh++; intents += k + 1; } else if (had < k) { grown++; intents += k - had; } else same++; }
      Object.assign(st, { fresh, grown, same, intents, docIntents: docs.reduce((t, d) => { const had = st.haveDocs.get(d.id); return t + (had === undefined ? d.messages.length + 1 : Math.max(0, d.messages.length - had)); }, 0), state: 'ready' });
    } catch (e) {
      if (md.scan[key] !== st) return;
      st.state = 'failed';
      st.error = e && e.code === 'locked' ? Tx('SayThatZipIsLockedWithAPasswordUnlockItAndChoos5mfi', "That .zip is locked with a password. Unlock it and choose it again") : e && (e.code === 'zip' || e.code === 'method') ? Tx('SayThatZipCouldNotBeOpenedDownloadItAgainAndCho6wfm', "That .zip could not be opened. Download it again and choose it as it came")
        : e && e.code === 'inflate' ? Tx('SayThisBrowserCannotOpenAZipHereUnpackItAndChoo175z', "This browser cannot open a .zip here. Unpack it and choose the {conversations} file inside it") : (e && e.message) || Tx('SayThatFileCouldNotBeRead', "That file could not be read");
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
  // Bringing it in: the lines that were ticked, the documents of the projects, the files themselves, and last, where they were asked for, the
  // conversations Mench lacks, a few to a request. It can be stopped, and begun again later: what is written is found on Mench and not written twice.
  async function mdBring(key) {
    const st = md.scan[key]; if (!st || st.state !== 'ready' || (md.job && md.job.busy)) return;
    const D = await mdLib(), want = { ...st.want }, lines = mdOn(st); if (!lines.length && !(want.chats && st.intents) && !(want.docs && st.docIntents) && !(want.file && st.keep.length)) return;
    if (want.chats && st.intents && !(await sure(Tx('SayWriteIntents2t7v', "Write {} {intents}?", n(st.intents)), Tx('SayWriteThem', "Write them"), Tx('SayOneForEachMessageWhichOnlyYouAndAdministrato33o2', "One for each {message}, which only you and {administrators} can open. No {AI model} is told of them unless you open {a conversation} and go on with it. The file in your {Drive} holds them all too."), true))) return;
    const job = md.job = { key, busy: true, state: 'memory', wrote: 0, of: (want.chats ? st.intents : 0) + (want.docs ? st.docIntents : 0), convs: 0, up: 0, stop: false, error: '', kept: 0, lines: 0, asked: lines.filter(l => l.kind !== 'asked').length, own: 0, owns: lines.filter(l => l.kind === 'asked').length };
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
          if (x.moved) job.later = (job.later || 0) + 1;      // Mench held more or less of it than this page was told: left for the next reading of the file
          job.wrote += x.intents !== undefined ? x.intents : x.wrote || 0; mdTick();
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
      for (const h of st.heads) for (const kind of ['memory', 'instructions']) {
        const list = h.groups.flatMap(g => g.lines).filter(l => l.kind === kind && lines.includes(l));
        for (let i = 0; i < list.length;) { const part = []; let size = 0; while (i < list.length && part.length < 100 && (!part.length || size + list[i].t.length < 150000)) { size += list[i].t.length; part.push(list[i++]); }
          const r = await mdSend('/api/mydata/bring', { import: imp, items: [{ kind, id: kind, about: h.about, messages: part.map(l => ({ r: 'u', t: l.t.trim(), at: l.at || undefined })) }] });
          if (!r || !r.ok) fail(r && r.error); for (const x of r.items || []) { if (x.error) fail(x.error); job.lines += x.wrote || 0; } part.forEach(l => { l.had = true; }); mdTick(); if (job.stop) throw STOP; } }
      const asks = lines.filter(l => l.kind === 'asked').sort((a, b) => a.at - b.at); if (asks.length) { job.state = 'asked'; mdTick(); }      // (the oldest first, whichever chat it was asked in)
      for (let i = 0; i < asks.length;) { const part = []; let size = 0; while (i < asks.length && part.length < 60 && (!part.length || size + asks[i].t.length < 150000)) { size += asks[i].t.length; part.push(asks[i++]); }
        const r = await mdSend('/api/mydata/bring', { import: imp, items: [{ kind: 'asked', id: 'asked', messages: part.map(l => ({ t: l.t.trim(), chat: l.chat, when: l.when })) }] });
        if (!r || !r.ok) fail(r && r.error); for (const x of r.items || []) { if (x.error) fail(x.error); job.own += x.wrote || 0; } part.forEach(l => { l.had = true; }); mdTick(); if (job.stop) throw STOP; }
      if (want.docs && st.docs.length) { job.state = 'docs'; mdTick();
        for (const d of st.docs) await send('doc', d, st.haveDocs.get(d.id), { knowledge: !!want.knowledge });
        await flush(); }
      if (want.file) for (const f of st.keep) { job.state = 'file'; job.up = 0; mdTick();
        const k = await mdKeep(imp, f, v => { job.up = v; mdTick(); });
        if (k && k.ok) job.kept += k.bytes; else { job.fileWhy = (k && k.error) || Tx('SayTheFileWasNotKeptWhatWasBroughtInIsNotAffect6k8o', "The file was not kept. What was brought in is not affected"); break; }
        if (job.stop) throw STOP; }
      if (want.chats && st.intents) { job.state = 'chats'; mdTick();
        // The file is read again and each conversation sent, the one last spoken in last, so that it is the newest on
        // Mench as it was at its service. A file lists them in an order of its own, so they are taken in spans of forty
        // million characters, oldest span first: each span is read out of the file in one pass, held, and sent in order.
        const todo = st.order.filter(o => { const had = st.have.get(o.id); return had === undefined || had < st.sizes.get(o.id); }).map((o, i) => ({ ...o, i })).sort((a, b) => a.at - b.at || a.i - b.i), spans = [];
        let span = [], size = 0;
        for (const o of todo) { if (span.length && size + o.chars > 40e6) { spans.push(span); span = []; size = 0; } span.push(o); size += o.chars; }
        if (span.length) spans.push(span);
        for (const list of spans) {
          const place = new Map(list.map((o, i) => [o.id, i])), held = new Array(list.length);
          await D.scan({ ...st.opened, sources: st.opened.sources.filter(s => s.role === 'chats') }, { conv: async part => { const i = place.get(part.id); if (i !== undefined) held[i] = part; if (job.stop) throw STOP; } }, { zone: -new Date().getTimezoneOffset() });
          for (let i = 0; i < held.length; i++) { const part = held[i]; held[i] = null; if (!part) continue; await send('chat', part, st.have.get(part.id)); job.convs++; }
          await flush();
        }
      }
      job.state = 'done';
    } catch (e) {
      if (e !== STOP) { job.error = (e && e.message) || Tx('SayThatFileCouldNotBeRead', "That file could not be read"); }
      job.state = job.error ? 'failed' : 'stopped';
    }
    job.busy = false; st.state = 'done'; if (st.pasted && !job.error) md.paste[key] = '';
    if (route()[0] === 'mydata') render();
  }
  // What a service remembers, pasted: its lines, seen first, and all of them ticked, since the member brought them here themselves
  async function mdPasteRead(key) {
    const D = await mdLib(), say = w => { md.pasteSaid = { key, text: w }; mdPaint(); };
    if (!D) return say(Tx('SayTheReaderDidNotLoadCheckYourConnectionAndCho9hpm', "The reader did not load. Check your connection and choose the file again"));
    const heads = mdHeads(); for (const s of D.sections(md.paste[key] || '')) heads.put('', Tx('SayYou', "You"), { name: s.title || menuSay('MyDataParts', 'memory'), order: '1' }, s.lines);
    const st = { key, as: key, pasted: true, name: '', bytes: 0, files: [], keep: [], left: [], heads: heads.list(), want: {}, sum: { conversations: 0, messages: 0 }, docs: [], docIntents: 0, intents: 0, state: 'ready' };
    if (!st.heads.length) return say(Tx('SayPasteWhatItWroteFirstAFactToALine11d0', "Paste what it wrote first: a fact to a line"));
    const r = await post('/api/mydata', { have: { provider: key, lines: true } }); if (!r || !r.ok) return say((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const here = new Set(r.lines); for (const l of mdLinesOf(st)) { l.had = here.has(mdFirst(l.t)); l.on = !l.had; }
    md.pasteSaid = null; md.job = null; md.scan[key] = st; mdPaint();
  }
  // Taking an import back: asked once more, then removed a step at a time until nothing of it is left.
  async function mdTakeBack(id) {
    const x = ((md.data && md.data.imports) || []).find(i => i.id === id); if (!x) return;
    const what = [x.chats ? Tx('SayConversations5hwy', "{} {conversations}", n(x.chats)) : '', x.memory ? Tx('SayLinesOfMemory62aw', "{} lines of memory", n(x.memory)) : '', x.docs ? Tx('SayDocuments93kl', "{} documents", n(x.docs)) : '', x.asked ? Tx('SayMessagesOfYours0qjc', "{} {messages} of yours", n(x.asked)) : ''].filter(Boolean).join(', ');
    if (!(await sure(Tx('SayTakeThisImportBack7uye', "Take this import back?"), Tx('SayTakeItBack', "Take it back"), (what ? Tx('SayItWrote1eud', "It wrote {}.", what) + ' ' : '') + Tx('SayTheyComeOffTheSiteAndItsFileCanNoLongerBeOpe2duj', "They come off the {site} and its file can no longer be opened. {Mench} keeps the {interactions} that wrote them: nothing on it is ever deleted.")))) return;
    md.back = { id, intents: 0 }; mdPaint();
    for (let turn = 0; turn < 4000; turn++) {
      const r = await mdSend('/api/mydata', { remove: { import: id, confirmed: true } });
      if (!r || !r.ok) { md.back = null; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); return render(); }
      md.back.intents += r.intents || 0; mdTick();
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
      if (!convs.length) { md.out = null; mdPaint(); return toast(Tx('SayYouHaveNoConversationsWithAIAgentsToTakeOutY5x8e', "You have no {conversations} with {AI agents} to take out yet")); }
      const enc = new TextEncoder(), day = new Date().toISOString().slice(0, 10), acct = D.nameOf('member:' + ME.handle);
      const blob = shape === 'md' ? new Blob([D.toMarkdown(convs, { you: Tx('SayYou', "You") })], { type: 'text/markdown' })
        : new Blob(D.zipStore(shape === 'claude' ? [{ name: 'conversations.json', bytes: enc.encode(JSON.stringify(convs.map(c => D.toClaude(c, acct)))) }, { name: 'entities.json', bytes: enc.encode(JSON.stringify([{ uuid: acct, full_name: ME.name || ME.handle }])) }]
          : [{ name: 'conversations.json', bytes: enc.encode(JSON.stringify(convs.map(D.toChatGPT))) }, { name: 'entity.json', bytes: enc.encode(JSON.stringify({ id: acct })) }]), { type: 'application/zip' });
      mdSave(blob, 'mench-' + ME.handle.toLowerCase() + '-' + (shape === 'md' ? 'ai-chats-' + day + '.md' : 'as-' + shape + '-' + day + '.zip'));
      toast(Tx('SayConversationsWrittenToTheFile2vg8', "{} {conversations} written to the file", n(convs.length)));
    } catch (e) { toast((e && e.message) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    md.out = null; mdPaint();
  }
  const mdSave = (blob, name) => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  // what the member asked AIs here to remember and to do, as words another service can be given
  async function mdMemory() {
    const r = await ask('/api/mydata/memory');
    if (!r || !r.ok) return null;
    return r.memory.length ? Tx('SayWhatToRememberAboutMe4opn', "What to remember about me:") + '\n' + r.memory.map(t => '- ' + t.replace(/\s*\n\s*/g, ' ')).join('\n') : '';
  }

  /* ---------- the page ---------- */
  const mdBar = v => '<span class="mdbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(v * 100) + '"><i style="width:' + Math.max(0, Math.min(100, v * 100)).toFixed(1) + '%"></i></span>';
  // an import that is running, or how the last one ended
  function mdJob(job) {
    const share = job.of ? Math.min(1, job.wrote / job.of) : job.state === 'chats' ? 0 : 1;
    if (job.busy) return '<div class="mdjob" data-mdjob aria-live="polite"><p><b>' + (job.state === 'file' ? Hx('SayKeepingTheFileInYourDrive52hc', "Keeping the file in your {Drive}") : job.state === 'memory' ? Hx('SayWritingWhatItRemembered', "Writing what it remembered") : job.state === 'asked' ? Hx('SayWritingWhatYouAsked', "Writing what you asked") : job.state === 'docs' ? Hx('SayWritingTheDocuments', "Writing the documents") : Hx('SayWritingTheConversations', "Writing the {conversations}")) + '</b> <span class="dim">'
      + (job.state === 'file' ? Math.round(job.up * 100) + '%' : job.state === 'memory' ? Hx('SayOfLines5t2u', "{} of {} lines", n(job.lines), n(job.asked)) : job.state === 'asked' ? Hx('SayOfMessages49od', "{} of {} {messages}", n(job.own), n(job.owns)) : Hx('SayOfIntents7gid', "{} of {} {intents}", n(job.wrote), n(job.of))) + '</span></p>' + mdBar(job.state === 'file' ? job.up : job.state === 'memory' ? job.lines / Math.max(1, job.asked) : job.state === 'asked' ? job.own / Math.max(1, job.owns) : share)
      + '<p class="dim">' + Hx('SayKeepThisPageOpenUntilItIsDoneIfItIsInterrupt8m5f', "Keep this page open until it is done. If it is interrupted, choose the same file again and it goes on from where it stopped.") + '</p>'
      + (job.state === 'file' ? '' : '<p><button type="button" class="btn small line" data-mdstop' + (job.stop ? ' disabled' : '') + '>' + (job.stop ? Hx('SayStopping5r49', "Stopping…") : Hx('SayStop', "Stop")) + '</button></p>') + '</div>';
    const head = job.state === 'done' ? Hx('SayItIsBroughtIn', "It is brought in") : job.state === 'stopped' ? Hx('SayStopped', "Stopped") : Hx('SayItStoppedBeforeTheEnd', "It stopped before the end");
    return '<div class="mdjob ' + (job.state === 'done' ? 'ok' : 'warn') + '" aria-live="polite"><p><b>' + head + '</b></p><ul class="mdsum">' + (job.own ? '<li>' + Hx('SayMessagesOfYoursStandInWhatYouAsked2ag5', "{} {messages} of yours stand in {What You Asked}", n(job.own)) + '</li>' : '')
      + (job.wrote ? '<li>' + Hx('SayIntentsWritten5dkc', "{} {intents} written", n(job.wrote)) + '</li>' : '') + (job.lines ? '<li>' + Hx('SayLinesAddedToWhatAIModelsAreToldAboutYou4v7h', "{} lines added to what {AI models} are told about you", n(job.lines)) + '</li>' : '')
      + (job.asked > job.lines && job.state === 'done' ? '<li>' + Hx('SayWereHereAlready2mm3', "{} were here already", n(job.asked - job.lines)) + '</li>' : '')
      + (job.kept ? '<li>' + Hx('SayTheFileIsKeptInYourDriveSealed0uh3', "The file is kept in your {Drive}, sealed: {}", sizeOf(job.kept)) + '</li>' : '') + (job.fileWhy ? '<li class="warn">' + esc(job.fileWhy) + '</li>' : '')
      + (job.later ? '<li class="warn">' + Hx('SaySomeConversationsHadChangedOnMenchMeanwhileC0ryg', "Some {conversations} had changed on {Mench} meanwhile. Choose the file again to finish them") + '</li>' : '')
      + (job.skipped ? '<li class="warn">' + Hx('SayConversationsWereNotWritten2to2', "{} {conversations} were not written: {}", n(job.skipped), esc(job.why || '')) + '</li>' : '') + (job.error ? '<li class="warn">' + esc(job.error) + '</li>' : '')
      + (!job.wrote && !job.lines && !job.own && !job.kept && !job.error && !job.skipped ? '<li>' + Hx('SayEverythingInItWasHereAlready', "Everything in it was here already") + '</li>' : '') + '</ul>'
      + '<p class="mdnext">' + (job.own ? '<a class="btn small" href="' + esc(md.data.asks.list.href) + '">' + Hx('SaySeeWhatYouAsked', "See what you asked") + '</a> ' : '') + (job.lines ? '<a class="btn small" href="' + urlOf('context') + '">' + Hx('SaySeeWhatAIModelsAreTold1uda', "See what {AI models} are told") + '</a> ' : '') + (job.convs ? '<a class="btn small" href="' + urlOf('aichats') + '">' + Hx('SaySeeThemInAIChats0gzr', "See them in {AI Chats}") + '</a> ' : '') + (job.kept ? '<a class="btn small line" href="' + urlOf('drive') + '?tab=files">' + Hx('SayOpenYourDrive230r', "Open your {Drive}") + '</a> ' : '') + '<button type="button" class="btn small line" data-mdclear="' + esc(job.key) + '">' + Hx('SayChooseAnotherFile', "Choose another file") + '</button></p></div>';
  }
  /* ---------- the lines, and what of the rest the member wants ---------- */
  const mdLine = (l, at) => '<li' + (l.had ? ' class="had"' : '') + '>' + (l.open ? '<textarea class="field" rows="3" maxlength="' + longest('CharactersInAnImportedPart') + '" data-mdwords="' + at + '" aria-label="' + Hx('SayTheWordsOfThisLine', "The words of this line") + '">' + esc(l.t) + '</textarea>'
      : '<label><input type="checkbox" data-mdline="' + at + '"' + (l.on || l.had ? ' checked' : '') + (l.had ? ' disabled' : '') + '><span>' + esc(l.t.length > 420 ? l.t.slice(0, 400).trimEnd() + ' …' : l.t) + (l.guess ? ' <small class="dim">' + Hx('SayItWorkedThisOutItself', "It worked this out itself") + '</small>' : '') + (l.when ? ' <small class="dim">' + esc(mdDay(l.at)) + (l.cut ? ' · ' + Hx('SayOnlyHowItBeginsItIsLongerThanAnIntentHolds6gwr', "Only how it begins: it is longer than {an intent} holds") : '') + '</small>' : '') + (l.had ? ' <small class="dim">' + Hx('SayHereAlready', "Here already") + '</small>' : '') + '</span></label>')
    + (l.had ? '' : '<button type="button" class="mdpen" data-mdpen="' + at + '" aria-label="' + (l.open ? Hx('SayDone', "Done") : Hx('SayChangeItsWords', "Change its words")) + '">' + icon(l.open ? 'check' : 'pen') + '</button>') + '</li>';
  const mdLinesIn = (g, at) => g.lines.map((l, k) => mdLine(l, at + '.' + k)).join('');
  const mdOnIn = g => { const free = g.lines.filter(l => !l.had), on = free.filter(l => l.on).length; return { free: free.length, on, html: !free.length ? Hx('SayHereAlready', "Here already") : on ? Hx('SayOf0d97', "{} of {}", n(on), n(g.lines.length)) : n(g.lines.length) }; };
  function mdKeepHtml(st) {
    const all = mdLinesOf(st).filter(l => l.kind !== 'asked'), asked = st.heads.findIndex(h => h.asked); if (!all.length && asked < 0) return '';
    const about = [{ id: String(ME.id), name: Tx('SayYou', "You") }, ...(md.data.about || [])], few = Number(decides('LinesThatStandOpenInMyData'));
    const group = (g, at, of = all.length) => { const c = mdOnIn(g), open = of <= few || g.open; return '<details data-mdgroup="' + at + '"' + (open ? ' open' : '') + '><summary><input type="checkbox" data-mdall="' + at + '"' + (c.free && c.on === c.free ? ' checked' : '') + (c.free ? '' : ' disabled') + ' aria-label="' + Hx('SayAllOf7qea', "All of {}", esc(g.name)) + '"><span><b>' + esc(g.name) + '</b>'
      + (g.note || g.at ? '<small class="dim">' + [esc(g.note), g.at ? esc(mdDay(g.at)) : ''].filter(Boolean).join(' · ') + '</small>' : '') + '</span><small class="dim" data-mdcount="' + at + '">' + c.html + '</small></summary><ul class="mdlines">' + (open ? mdLinesIn(g, at) : '') + '</ul></details>'; };
    // what they asked for in the chats that build Mench, by chat: all of it is ticked with one press
    const own = asked < 0 ? null : st.heads[asked], mine = own ? own.groups.flatMap(g => g.lines) : [], free = mine.filter(l => !l.had);
    const wishes = !own ? '' : '<section class="mdkeep"><h3>' + esc(own.name) + '</h3><p class="dim">' + Hx('SayMessagesOfYoursInTheChatsThatBuildMenchWhatY75ez', "{} {messages} of yours in the chats that build {Mench}. What you tick stands in {What You Asked} from then on, in your own words, with its day and its chat, and counts as done: what is still open of it stands on your list. Only you and {administrators} can open it. Leave out what is private.", n(mine.length)) + '</p>'
      + '<div class="mdof"><p class="mdofh"><label><input type="checkbox" data-mdhead="' + asked + '"' + (free.length && free.every(l => l.on) ? ' checked' : '') + (free.length ? '' : ' disabled') + '><b>' + Hx('SayAllOfThem', "All of them") + '</b></label></p>' + own.groups.map((g, k) => group(g, asked + '.' + k, mine.length)).join('') + '</div></section>';
    if (!all.length) return wishes;
    return wishes + '<section class="mdkeep"><h3>' + Hx('SayLinesToKeep', "Lines to keep") + '</h3><p class="dim">' + Hx('SayLinesTickWhatAIModelsAreToKnowFromNowOnEachB7c4g', "{} lines. Tick what {AI models} are to know from now on: each becomes {an intent} only you and {administrators} can open, and you can change its words first. Leave out what is private.", n(all.length)) + '</p>'
      + st.heads.map((h, i) => h.asked ? '' : '<div class="mdof"><p class="mdofh"><b>' + esc(h.name) + '</b><label><span class="dim">' + Hx('SayAbout', "About") + '</span><select class="field" data-mdabout="' + i + '">' + about.map(a => '<option value="' + esc(a.id) + '"' + (a.id === h.about ? ' selected' : '') + '>' + esc(a.name) + '</option>').join('') + '</select></label></p>' + h.groups.map((g, j) => group(g, i + '.' + j)).join('') + '</div>').join('') + '</section>';
  }
  // what is in the files and is not read here, in words
  const mdLeft = st => { const said = l => l.kind === 'artifacts' ? Hx('SayArtifacts7kpw', "artifacts ({})", n(l.n)) : l.kind === 'designs' ? Hx('SayDesignChats94fj', "design chats ({})", n(l.n)) : l.kind === 'recaps' ? Hx('SayMonthlyRecaps5i1i', "monthly recaps ({})", n(l.n)) : l.kind === 'routines' ? Hx('SayScheduledWork1pbm', "scheduled work") : l.kind === 'account' ? Hx('SayYourAccountAndYourSignIns7rmp', "your account and your sign-ins")
      : l.kind === 'ratings' ? Hx('SayHowYouRatedItsAnswers5mvs', "how you rated its answers") : l.kind === 'page' ? Hx('SayTheSameConversationsAsAPage49oc', "the same {conversations} as a page") : l.kind === 'files' ? Hx('SayPicturesAndFiles5yv3', "pictures and files ({})", n(l.n)) : esc(l.names.join(', ')) + (l.n > l.names.length ? ' ' + Hx('SayAndMore9k2r', "and {} more", n(l.n - l.names.length)) : '');
    return st.left.length ? '<p class="dim">' + Hx('SayInItAndNotRead1q6e', "In it, and not read: {}.", st.left.map(said).join(', ')) + '</p>' : ''; };
  const mdLinks = st => (st.links || []).filter(l => !st.files.some(f => f.name.replace(/( ?\(\d+\))?\.zip$/i, '') === l.name.replace(/\.zip$/i, '')));      // (a file downloaded twice is named with a number)
  const mdLinksHtml = links => '<p class="mdlinks">' + links.map(l => l.url ? '<a class="btn small line" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + icon('download') + '<span>' + esc(l.name) + '</span></a>' : '<span class="dim">' + esc(l.name) + '</span>').join(' ') + '</p>';
  // what a press would write now, in a few words; nothing where nothing is ticked
  const mdWill = st => { const on = mdOn(st), a = on.filter(l => l.kind === 'asked').length, k = on.length - a, w = st.want; return [a ? Hx('SayMessagesOfYours0qjc', "{} {messages} of yours", n(a)) : '', k ? Hx('SayLines26qc', "{} lines", n(k)) : '', w.docs && st.docIntents ? Hx('SayDocuments93kl', "{} documents", n(st.docs.length)) : '', w.file && st.keep.length ? (st.keep.length > 1 ? Hx('SayFilesKept00cj', "{} files kept", n(st.keep.length)) : Hx('SayTheFileKept4ayz', "the file kept")) : '', w.chats && st.intents ? Hx('SayMessages9zej', "{} {messages}", n(st.intents)) : ''].filter(Boolean).join(', '); };
  // what the first reading found in the files, and what of it the member wants
  function mdFound(p, st) {
    const s = st.sum, as = mdProv(st.as), tick = (k, label, note, off) => '<label class="mdwant' + (off ? ' off' : '') + '"><input type="checkbox" data-mdwant="' + k + '" data-mdkey="' + esc(p.key) + '"' + (st.want[k] && !off ? ' checked' : '') + (off ? ' disabled' : '') + '><span><b>' + label + '</b>' + (note ? '<small class="dim">' + note + '</small>' : '') + '</span></label>';
    const range = s.first && s.last ? Hx('SayFromTo4q98', "from {} to {}", esc(mdDay(s.first)), esc(mdDay(s.last))) : '', will = mdWill(st), big = st.files.length - st.keep.length, more = mdLinks(st), kept = st.keep.reduce((t, f) => t + f.size, 0);
    const go = '<p class="mdgo"><button type="button" class="btn" data-mdgo="' + esc(p.key) + '"' + (will ? '' : ' disabled') + '>' + Hx('SayBringItIn', "Bring it in") + '</button> <button type="button" class="btn line" data-mdclear="' + esc(p.key) + '">' + (st.pasted ? Hx('SayCancel', "Cancel") : Hx('SayChooseAnotherFile', "Choose another file")) + '</button> <span class="dim" data-mdwill aria-live="polite">' + (will || Hx('SayNothingIsTickedYet', "Nothing is ticked yet")) + '</span></p>';
    if (st.pasted) return '<div class="mdfound" data-mdst="' + esc(p.key) + '">' + mdKeepHtml(st) + go + '</div>';
    return '<div class="mdfound" data-mdst="' + esc(p.key) + '"><p class="mdfile"><b>' + esc(st.name) + '</b> <span class="dim">' + sizeOf(st.bytes) + '</span>' + (st.as !== p.key && s.conversations ? ' <span class="mdas">' + Hx('SayThisIsAFileOfItIsBroughtInAsThat3qa4', "This is a file of {}: it is brought in as that", esc(mdName(as))) + '</span>' : '') + '</p>'
      + mdKeepHtml(st)
      + (st.as === 'claude' && !s.memories ? '<p class="warn">' + Hx('SayWhatRemembersOfYouIsNotInThisItComesAsAFileO2ady', "What {} remembers of you is not in this. It comes as a file of its own, memories-000.zip: choose all the files of the export at once.", esc(mdName(as))) + '</p>' : st.as === 'chatgpt' && !mdLinesOf(st).length ? '<p class="dim">' + Hx('SayWhatRemembersOfYouIsNotInItsExportHaveItWrit40g6', "What {} remembers of you is not in its export. Have it write that out, with the prompt below.", esc(mdName(as))) + '</p>' : '')
      + (more.length ? '<p class="dim">' + Hx('SayOnItsListOfDownloadsAndNotAmongTheFilesYouCh33nt', "On its list of downloads, and not among the files you chose:") + '</p>' + mdLinksHtml(more) : '')
      + '<h3>' + Hx('SayTheRest', "The rest") + '</h3><div class="mdwants">'
      + menuCells('MyDataParts', { chats: s.conversations ? tick('chats', esc(menuSay('MyDataParts', 'chats')), Hx('SayConversationsMessages3xym', "{} {conversations}, {} {messages}", n(s.conversations), n(s.messages)) + (range ? ', ' + range : '') + '. ' + (st.same || st.grown ? Hx('SayAreNewHaveGrownSinceAreHereAlready4d8d', "{} are new, {} have grown since, {} are here already.", n(st.fresh), n(st.grown), n(st.same)) + ' ' : '')
          + (st.intents ? Hx('SayEachMessageBecomesAnIntentAndFewAreWorthTell27t2', "Each {message} becomes {an intent}, and few are worth telling twice: keep the file instead, or tick this and be asked once more.") : ''), !st.intents) : '',
        docs: st.docs.length ? tick('docs', esc(menuSay('MyDataParts', 'docs')), Hx('SayDocumentsIntents8dcq', "{} documents, {} {intents}", n(st.docs.length), n(st.docIntents)), !st.docIntents) : '',
        knowledge: st.docs.length ? tick('knowledge', esc(menuSay('MyDataParts', 'knowledge')), Hx('SayTheyNameYouTooSoThePartsThatShareWordsWithAQ05pj', "They name you too, so the parts that share words with a question of yours go with it")) : '',
        file: tick('file', esc(menuSay('MyDataParts', 'file')), [st.keep.length ? Hx('SaySealedInThisSitesFileStoreItOpensOnlyForYou2bbj', "Sealed in this site's file store: it opens only for you") + (st.keep.length > 1 ? ' · ' + Hx('SayFiles2tes', "{} files, {}", n(st.keep.length), sizeOf(kept)) : '') : '', big ? Hx('SayItIsLargerThanTheThatAreKept4l73', "It is larger than the {} that are kept", sizeOf(MD_KEEP)) : ''].filter(Boolean).join('. '), !st.keep.length) })
      + '</div>' + mdLeft(st)
      + (s.unread || s.bad ? '<p class="dim">' + Hx('SayEntriesInItWereNotConversationsOrCouldNotBeR9z4k', "{} entries in it were not {conversations}, or could not be read, and are left out.", n(s.unread + s.bad)) + '</p>' : '')
      + (st.left$ !== undefined && st.intents + st.docIntents > st.left$ ? '<p class="warn">' + Hx('SayYouCanBringInMoreIntentsTodayOfADayItStopsTh2sxd', "You can bring in {} more {intents} today, of {} a day. It stops there, and goes on tomorrow from where it stopped when you choose this file again.", n(st.left$), n(md.data.limits.day)) + '</p>' : '')
      + go + '</div>';
  }
  // the counts, the marks and the button follow each tick where they stand: the page is not drawn again for one
  function mdMarks() {
    const box = document.querySelector('[data-mdst]'), st = box && md.scan[box.dataset.mdst]; if (!st || !st.heads) return;
    st.heads.forEach((h, i) => { const all = box.querySelector('[data-mdhead="' + i + '"]'), free = h.groups.flatMap(g => g.lines).filter(l => !l.had), on = free.filter(l => l.on).length; if (all) { all.checked = !!free.length && on === free.length; all.indeterminate = on > 0 && on < free.length; } });
    st.heads.forEach((h, i) => h.groups.forEach((g, j) => { const c = mdOnIn(g), at = i + '.' + j, all = box.querySelector('[data-mdall="' + at + '"]'), said = box.querySelector('[data-mdcount="' + at + '"]'); if (all) { all.checked = !!c.free && c.on === c.free; all.indeterminate = c.on > 0 && c.on < c.free; } if (said) said.innerHTML = c.html; }));
    const will = mdWill(st), go = box.querySelector('[data-mdgo]'), says = box.querySelector('[data-mdwill]'); if (go) go.disabled = !will; if (says) says.innerHTML = will || Hx('SayNothingIsTickedYet', "Nothing is ticked yet");
  }
  const mdAt = (el, v) => { const box = el.closest('[data-mdst]'), st = box && md.scan[box.dataset.mdst], [i, j, k] = v.split('.').map(Number), g = st && st.heads[i] && st.heads[i].groups[j]; return { st, g, l: g && g.lines[k] }; };
  // one service, open: its steps, the file, and the prompt that brings what it remembers
  function mdPanel(p) {
    const st = md.scan[p.key], job = md.job && md.job.key === p.key ? md.job : null, steps = mdSteps(p.key), note = mdNotes(p.key), said = md.pasteSaid && md.pasteSaid.key === p.key ? md.pasteSaid : null;
    const file = job ? mdJob(job)
      : !st ? (!steps.length ? '' : '<div class="mddrop" data-mddrop="' + esc(p.key) + '"><input type="file" id="mdfile-' + esc(p.key) + '" data-mdfile="' + esc(p.key) + '" accept=".zip,.json,application/zip,application/json" multiple hidden><p><button type="button" class="btn" data-mdpick="' + esc(p.key) + '">' + icon('upload') + '<span>' + Hx('SayChooseTheFiles', "Choose the files") + '</span></button></p><p class="dim">' + Hx('SayOrDropThemHereAllOfOneExportAtOnceTheyAreRea3btw', "Or drop them here, all of one export at once. They are read in your browser: nothing is written until you say so.") + '</p></div>')
      : st.state === 'reading' ? '<div class="mdjob" aria-live="polite"><p><b>' + Hx('SayReading9m0g', "Reading {}", esc(st.name)) + '</b> <span class="dim" data-mdseen>' + (st.seen ? Hx('SayConversationsSoFar4luo', "{} {conversations} so far", n(st.seen)) : '') + '</span></p>' + mdBar(0) + '</div>'
      : st.state === 'none' && (st.links || []).length ? '<div class="mdjob"><p><b>' + Hx('SayThisIsTheListOfYourDownloadsNotTheData9ut5', "This is the list of your downloads, not the data") + '</b></p><p class="dim">' + Hx('SayPressEachOneLetItFinishThenGoOnToTheNextEach2ez3', "Press each one, let it finish, then go on to the next: each link works once, for 24 hours. Then choose all the files here at once.") + '</p>' + mdLinksHtml(st.links) + '<p><button type="button" class="btn small line" data-mdclear="' + esc(p.key) + '">' + Hx('SayChooseTheFiles', "Choose the files") + '</button></p></div>'
      : st.state === 'none' ? '<div class="mdjob warn"><p><b>' + (st.html ? Hx('SayThisIsTakeoutsPageOfHTMLWhichIsNotReadHere195w', "This is Takeout's page of HTML, which is not read here") : Hx('SayNothingInThisFileIsReadHere', "Nothing in this file is read here")) + '</b></p><p class="dim">' + (st.html ? Hx('SayAskTakeoutAgainWithTheRecordsOfMyActivitySet80w8', "Ask Takeout again with the records of My Activity set to JSON, as step 3 says.") : Hx('SayItHoldsNoConversationsAndNoMemoryInAShapeThi65cq', "It holds no {conversations} and no memory in a shape this page knows.")) + '</p>' + mdLeft(st) + '<p><button type="button" class="btn small line" data-mdclear="' + esc(p.key) + '">' + Hx('SayChooseAnotherFile', "Choose another file") + '</button></p></div>'
      : st.state === 'failed' ? '<div class="mdjob warn"><p><b>' + esc(st.error) + '</b></p><p><button type="button" class="btn small line" data-mdclear="' + esc(p.key) + '">' + Hx('SayChooseAnotherFile', "Choose another file") + '</button></p></div>'
      : mdFound(p, st);
    return '<div class="mdpanel">' + (steps.length ? '<ol class="mdsteps">' + steps.map(s => '<li>' + s + '</li>').join('') + '</ol>' + (note ? '<p class="dim mdnote2">' + note + '</p>' : '') : '') + file
      + '<details class="mdmem"' + (!steps.length || md.paste[p.key] || said ? ' open' : '') + '><summary>' + (steps.length ? Hx('SayOrBringInOnlyWhatItRemembersAboutYou', "Or bring in only what it remembers about you") : Hx('SayBringInWhatItRemembersAboutYou', "Bring in what it remembers about you")) + '</summary>'
      + '<ol class="mdsteps"><li>' + Hx('SayCopyThisPromptAndSendItToInANewChat7q48', "Copy this prompt and send it to {} in a new chat.", esc(mdName(p))) + '<span class="mdprompt"><code data-mdprompt>' + esc(mdPrompt()) + '</code><button type="button" class="btn small line" data-mdcopy>' + icon('copy') + '<span>' + Hx('SayCopy', "Copy") + '</span></button></span></li>'
      + '<li>' + Hx('SayPasteItsAnswerHere2w5f', "Paste its answer here.") + '<textarea class="field" rows="5" data-mdpaste="' + esc(p.key) + '" spellcheck="false" aria-label="' + Hx('SayWhatItWroteAboutYou', "What it wrote about you") + '">' + esc(md.paste[p.key] || '') + '</textarea></li></ol>'
      + (said ? '<p class="' + (said.ok ? 'mdok' : 'warn') + '" role="status">' + esc(said.text) + '</p>' : '')
      + '<p><button type="button" class="btn small" data-mdadd="' + esc(p.key) + '">' + Hx('SaySeeTheLines', "See the lines") + '</button> <span class="dim">' + Hx('SayAFactToALineYouSeeThemBeforeAnyIsKept3g5a', "A fact to a line. You see them before any is kept.") + '</span></p></details></div>';
  }
  function mdIn(r) {
    const by = new Map(); for (const x of r.imports) { const c = by.get(x.provider) || { chats: 0, memory: 0 }; c.chats += x.chats; c.memory += x.memory; by.set(x.provider, c); }
    const has = p => { const c = by.get(p.key); return !c ? '' : [c.chats ? Hx('SayConversations5hwy', "{} {conversations}", n(c.chats)) : '', c.memory ? Hx('SayLinesOfMemory62aw', "{} lines of memory", n(c.memory)) : ''].filter(Boolean).join(', '); };
    const row = p => { const open = md.open === p.key;
      return '<li class="' + (open ? 'open' : '') + (p.connected ? ' on' : '') + '"><button type="button" class="mdhead" data-mdopen="' + esc(p.key) + '" aria-expanded="' + open + '">' + (p.app ? avatar(p.app, 's') : '<span class="av s">' + icon('robot') + '</span>')
        + '<span class="mdn"><b>' + esc(mdName(p)) + '</b><small class="dim">' + [p.connected ? '<i class="mdon">' + Hx('SayConnected', "Connected") + '</i>' : '', esc(mdReads(p) || Tx('SayMemoryByAPrompt0h47', "memory, by a prompt"))].filter(Boolean).join(' · ') + '</small></span><span class="mdhas dim">' + has(p) + '</span>' + icon(open ? 'chevron-up' : 'chevron-down') + '</button>' + (open ? mdPanel(p) : '') + '</li>'; };
    const imp = x => { const p = mdProv(x.provider), back = md.back && md.back.id === x.id;
      return '<li><span class="mdn"><b>' + esc(mdName(p)) + '</b><small class="dim">' + [esc(mdDay(new Date(x.at).getTime())), x.chats ? Hx('SayConversationsMessages3xym', "{} {conversations}, {} {messages}", n(x.chats), n(x.messages)) : '', x.memory ? Hx('SayLinesOfMemory62aw', "{} lines of memory", n(x.memory)) : '', x.instructions ? Hx('SayInstructions6tbe', "{} instructions", n(x.instructions)) : '', x.docs ? Hx('SayDocuments93kl', "{} documents", n(x.docs)) : '', x.asked ? Hx('SayMessagesOfYours0qjc', "{} {messages} of yours", n(x.asked)) : ''].filter(Boolean).join(' · ') + '</small></span>'
        + x.files.map(f => '<a class="btn small line" href="' + esc(f.url) + '" target="_blank" rel="noopener" download>' + Hx('SayTheFile6xlc', "The file, {}", sizeOf(f.bytes)) + '</a>').join('')
        + (back ? '<span class="dim" data-mdbacksaid>' + Hx('SayTakingItBackIntents6m19', "Taking it back: {} {intents}", n(md.back.intents)) + '</span>' : '<button type="button" class="btn small line" data-mdback="' + esc(x.id) + '">' + Hx('SayTakeBack', "Take back") + '</button>') + '</li>'; };
    return '<ul class="mdfacts"><li>' + icon('lock') + '<span>' + Hx('SayWhatYouBringInIsWrittenAsIntentsOnlyYouAndAd9oip', "What you bring in is written as {intents} only you and {administrators} can open on this {site}. {An agent} is told of it only when it answers {an intent} that is yours alone.") + '</span></li>'
      + '<li>' + icon('circle-info') + '<span>' + Hx('SayWhatYouBringInIsNotEncryptedSoWhoeverRunsThi189q', "What you bring in is not encrypted, so whoever runs this {site}'s database can read it, as with any {intent}. And {Mench} never deletes: an import you take back comes off the {site}, and the {interactions} that wrote it stay.") + '</span></li>'
      + '<li>' + icon('circle-check') + '<span>' + Hx('SayNoAIModelIsAskedAnythingWhileItIsBroughtInIt6x5m', "No {AI model} is asked anything while it is brought in. It costs you nothing.") + '</span></li></ul>'
      + '<h2 class="sec"><span>' + Hx('SayBringInFrom', "Bring in from") + '</span></h2><ul class="mdprov">' + r.providers.map(row).join('') + '</ul>'
      + '<h2 class="sec"><span>' + Hx('SayBroughtIn', "Brought in") + '</span><b>' + n(r.imports.length) + '</b></h2>'
      + (r.imports.length ? '<ul class="mdimports">' + r.imports.map(imp).join('') + '</ul>' : empty(Tx('SayNothingBroughtInYet', "Nothing brought in yet"), Tx('SayOpenAServiceAboveAndFollowItsSteps9mx9', "Open a service above and follow its steps.")));
  }
  function mdOutHtml(r) {
    const busy = md.out, b = (shape, label) => '<button type="button" class="btn small' + (shape === 'chatgpt' ? '' : ' line') + '" data-mdout="' + shape + '"' + (busy ? ' disabled' : '') + '>' + label + '</button>';
    const where = menuChoices('MyDataTakeTo').map(e => [e.name, menuRich(e.about || '')]);
    return '<h2 class="sec"><span>' + Hx('SayYourConversationsWithAIAgents460r', "Your {conversations} with {AI agents}") + '</span><b>' + n(md.chats) + '</b></h2>'
      + '<div class="mdout"><p>' + Hx('SayEveryConversationYouStartedWithAnAgentHereAn3bmy', "Every {conversation} you started with {an agent} here, and every one you brought in, written as one file in the shape another service reads.") + '</p>'
      + '<p class="mdgo">' + menuPairs('MyDataShapes').map(([k, name]) => b(k, name)).join(' ') + '</p>'
      + (busy ? '<p class="dim" data-mdoutsaid aria-live="polite">' + Hx('SayReadingYourConversations081o', "Reading your {conversations}: {}", n(busy.got)) + '</p>' : '') + '</div>'
      + '<h2 class="sec"><span>' + Hx('SayWhatAgentsHereAreToldAboutYou', "What {agents} here are told about you") + '</span><b>' + n(r.total.memory) + '</b></h2>'
      + '<div class="mdout"><p>' + Hx('SayTheIntentsYouWroteThatNameYouAsAFewLinesOfWo2x0g', "The {intents} you wrote that name you, as a few lines of words to paste into another service.") + '</p>'
      + '<p class="mdgo"><button type="button" class="btn small" data-mdmem="copy">' + icon('copy') + '<span>' + Hx('SayCopyTheMemoryText', "Copy the memory text") + '</span></button> <button type="button" class="btn small line" data-mdmem="save">' + Hx('SayDownloadItMd6rfd', "Download it (.md)") + '</button></p></div>'
      + '<h2 class="sec"><span>' + Hx('SayEverythingYouWroteOnThisSite', "Everything you wrote on this {site}") + '</span></h2>'
      + '<div class="mdout"><p>' + Hx('SayYourIntentsAndYourLinksAsMenchKeepsThemPriva5ly0', "Your {intents} and your {links} as {Mench} keeps them, private ones included.") + '</p><p class="mdgo"><a class="btn small line" href="/api/export.json" target="_blank" rel="noopener" download>' + Hx('SayDownloadAsJSON30m8', "Download as JSON") + '</a> <a class="btn small line" href="/api/export.md" target="_blank" rel="noopener" download>' + Hx('SayDownloadAsMarkdown4l44', "Download as Markdown") + '</a></p></div>'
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
  // One conversation that was brought in, to read: who said what, in order, and the way to go on with it. An intent that
  // asks an agent and leads to this conversation gives the agent all of it; limited to its writer, so is the answer.
  function mdReader(c) {
    const from = c.provider && c.provider.name ? c.provider.name : Tx('SayAnotherAIService7c3v', "Another AI service"), doc = c.kind === 'doc';
    const go = c.agents.length ? '<p class="mdgo">' + c.agents.map(a => '<button type="button" class="btn small line" data-mdcont="' + esc(a.handle) + '" data-mdintent="' + esc(c.intent) + '">' + avatar(a, 's') + '<span>' + esc(a.name) + '</span></button>').join('')
        + (c.agents.length > 1 ? '<button type="button" class="btn small" data-mdcont="' + esc(H('AllAIAgents')) + '" data-mdintent="' + esc(c.intent) + '">' + Hx('SayAllMyAgents', "All my {agents}") + '</button>' : '') + '</p>'
      : '<p class="mdgo"><a class="btn small" href="' + urlOf('agents') + '">' + Hx('SayConnectAnAgentFirst', "Connect {an agent} first") + '</a></p>';
    return appHead('MyData') + '<div class="mydata mdread"><nav class="drvpath" aria-label="' + esc(W('MyData')) + '"><a href="' + (doc ? urlOf('mydata') : urlOf('aichats')) + '" data-back>' + icon('arrow-left') + '<span>' + esc(doc ? W('MyData') : W('AIChats')) + '</span></a></nav>'
      + '<header class="mdchead"><h2>' + esc(c.title) + '</h2><p class="dim">' + [esc(from), c.at ? esc(mdDay(c.at)) : '', doc ? Hx('SayParts5fqj', "{} parts", n(c.messages.length)) : Hx('SayMessages9zej', "{} {messages}", n(c.messages.length)), Hx('SayBroughtInWithMyData5pgq', "brought in with {My Data}")].filter(Boolean).join(' · ') + '</p></header>'
      + (c.messages.length ? '<ol class="mdtalk' + (doc ? ' doc' : '') + '">' + c.messages.map(m => '<li class="' + (m.r === 'u' ? 'you' : 'ai') + '">' + (doc ? '' : '<small>' + (m.r === 'u' ? Hx('SayYou', "You") : esc(m.by || from)) + '</small>') + '<div class="text">' + mdText(m.t) + '</div></li>').join('') + '</ol>'
        : empty(Tx('SayNothingOfItIsLeft', "Nothing of it is left"), Tx('SayItsMessagesWereTakenBack8tm2', "Its {messages} were taken back.")))
      + '<section class="mdcont"><h3>' + (doc ? Hx('SayAskAnAgentAboutIt', "Ask {an agent} about it") : Hx('SayGoOnWithIt', "Go on with it")) + '</h3><p class="dim">' + Hx('SayAskAnyAgentYouHaveConnectedItIsGivenAllOfThi63py', "Ask any {agent} you have connected. It is given all of this, whichever service it came from, and its answer opens only for you.") + '</p>' + go + '</section></div>';
  }
  const mdHtml = () => { const r = md.data, out = md.tab === 'out';
    return appHead('MyData', '<b class="hnum">' + n(r.total.chat) + '</b>') + '<div class="mydata">'
      + '<nav class="tabs sub" aria-label="' + esc(W('MyData')) + '">' + menuPairs('MyDataTabs').map(([k, name]) => '<a href="' + urlOf('mydata') + (k === 'out' ? '?tab=out' : '') + '"' + (out === (k === 'out') ? ' aria-current="page"' : '') + '><span>' + name + '</span></a>').join('') + '</nav>'
      + (out ? mdOutHtml(r) : mdIn(r)) + '</div>'; };
  // drawn again from what the page holds, without asking the server: a panel opened, a file read, a job that moved on
  function mdPaint() {
    if (route()[0] !== 'mydata' || !md.data) return;
    const main = $('main'), on = document.activeElement, key = on && main.contains(on) ? (on.dataset.mdpaste ? '[data-mdpaste="' + on.dataset.mdpaste + '"]' : on.dataset.mdopen ? '[data-mdopen="' + on.dataset.mdopen + '"]' : '') : '', at = on && on.selectionStart;
    main.innerHTML = mdHtml(); mdMarks();
    if (key) { const el = main.querySelector(key); if (el) { el.focus({ preventScroll: true }); if (el.tagName === 'TEXTAREA' && at !== undefined) try { el.setSelectionRange(at, at); } catch (e) { /* not a box with a caret */ } } }
  }
  // only the numbers of what is running, written into the page as it stands
  function mdTick() {
    if (route()[0] !== 'mydata') return;
    const j = md.job, box = document.querySelector('[data-mdjob]');
    if (j && j.busy && box) { const tmp = document.createElement('div'); tmp.innerHTML = mdJob(j); box.replaceWith(tmp.firstChild); }
    const seen = document.querySelector('[data-mdseen]'), st = md.open && md.scan[md.open]; if (seen && st && st.seen) seen.textContent = Tx('SayConversationsSoFar4luo', "{} {conversations} so far", n(st.seen));
    const back = document.querySelector('[data-mdbacksaid]'); if (back && md.back) back.textContent = Tx('SayTakingItBackIntents6m19', "Taking it back: {} {intents}", n(md.back.intents));
    const outs = document.querySelector('[data-mdoutsaid]'); if (outs && md.out) outs.textContent = Tx('SayReadingYourConversations081o', "Reading your {conversations}: {}", n(md.out.got));
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest('.mydata')) return;
    const t = k => e.target.closest('[data-' + k + ']');
    let b;
    if ((b = t('mdopen'))) { md.open = md.open === b.dataset.mdopen ? '' : b.dataset.mdopen; return mdPaint(); }
    if ((b = t('mdpick'))) { const f = $('mdfile-' + b.dataset.mdpick); if (f) f.click(); return; }
    if ((b = t('mdclear'))) { if (md.job && md.job.busy) return; delete md.scan[b.dataset.mdclear]; if (md.job && md.job.key === b.dataset.mdclear) md.job = null; return mdPaint(); }
    if ((b = t('mdgo'))) { b.disabled = true; return mdBring(b.dataset.mdgo).then(mdMarks); }      // (the button is there again where the member said no)
    if (t('mdstop')) { if (md.job) md.job.stop = true; return mdTick(); }
    if ((b = t('mdcopy'))) { const c = b.parentElement.querySelector('[data-mdprompt]'); try { await navigator.clipboard.writeText(c ? c.textContent : ''); toast(Tx('SayThePromptIsCopied', "The prompt is copied")); } catch (err) { toast(Tx('SayTheClipboardIsClosedToThisPageSelectThePromp4tl1', "The clipboard is closed to this page: select the prompt and copy it")); } return; }
    if ((b = t('mdadd'))) { b.disabled = true; return mdPasteRead(b.dataset.mdadd); }
    if ((b = t('mdpen'))) { const at = b.dataset.mdpen, { l } = mdAt(b, at); if (!l) return; l.open = !l.open; l.t = l.t.trim(); if (!l.open && l.t) l.on = true; const li = b.closest('li'), ul = li.parentElement, i = [...ul.children].indexOf(li); li.outerHTML = mdLine(l, at); mdMarks(); const el = ul.children[i].querySelector(l.open ? 'textarea' : 'input'); if (el) el.focus(); return; }
    if ((b = t('mdback'))) return mdTakeBack(b.dataset.mdback);
    if ((b = t('mdcont'))) return composer({ text: '\n\n@' + b.dataset.mdcont + '\n;@' + ME.handle + '\n#' + b.dataset.mdintent, atStart: true });      // the question goes on the first line, left empty for it (a box drops the first line break it is given, hence two); under it the agent, the limit, and the conversation it leads to
    if ((b = t('mdout'))) return mdOut(b.dataset.mdout);
    if ((b = t('mdmem'))) { const text = await mdMemory();
      if (text === null) return toast(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      if (!text) return toast(Tx('SayNothingIsKeptForAgentsToBeToldAboutYouYet', "Nothing is kept for {agents} to be told about you yet"));
      if (b.dataset.mdmem === 'save') return mdSave(new Blob([text + '\n'], { type: 'text/markdown' }), 'mench-' + ME.handle.toLowerCase() + '-memory.md');
      try { await navigator.clipboard.writeText(text); toast(Tx('SayTheMemoryTextIsCopied', "The memory text is copied")); } catch (err) { toast(Tx('SayTheClipboardIsClosedToThisPageDownloadItInst516u', "The clipboard is closed to this page: download it instead")); } }
  });
  document.addEventListener('change', e => {
    const is = k => e.target.matches && e.target.matches('[data-' + k + ']') ? e.target : null, f = is('mdfile'), w = is('mdwant'), l = is('mdline'), a = is('mdall'), o = is('mdabout'), h = is('mdhead');
    if (f && f.files && f.files[0]) return void mdRead(f.dataset.mdfile, f.files);
    if (w) { const st = md.scan[w.dataset.mdkey]; if (st) st.want[w.dataset.mdwant] = w.checked; return mdMarks(); }
    if (l) { const at = mdAt(l, l.dataset.mdline); if (at.l) at.l.on = l.checked; return mdMarks(); }
    if (a) { const at = mdAt(a, a.dataset.mdall); if (at.g) { at.g.lines.forEach(x => { if (!x.had) x.on = a.checked; }); a.closest('details').querySelectorAll('[data-mdline]:not(:disabled)').forEach(x => { x.checked = a.checked; }); } return mdMarks(); }
    if (h) { const { st } = mdAt(h, '0.0.0'); if (st) { st.heads[Number(h.dataset.mdhead)].groups.forEach(g => g.lines.forEach(x => { if (!x.had) x.on = h.checked; })); h.closest('section').querySelectorAll('[data-mdline]:not(:disabled)').forEach(x => { x.checked = h.checked; }); } return mdMarks(); }
    if (o) { const { st } = mdAt(o, '0.0.0'); if (st) st.heads[Number(o.dataset.mdabout)].about = o.value; }
  });
  document.addEventListener('toggle', e => { const d = e.target.matches && e.target.matches('[data-mdgroup]') ? e.target : null; if (!d) return; const { g } = mdAt(d, d.dataset.mdgroup), ul = d.querySelector('ul'); if (!g) return; g.open = d.open; if (d.open && !ul.children.length) ul.innerHTML = mdLinesIn(g, d.dataset.mdgroup); }, true);      // the lines of a group are drawn once it is opened: there may be thousands
  document.addEventListener('input', e => { if (e.target.matches && e.target.matches('textarea[data-mdwords]')) { const { l } = mdAt(e.target, e.target.dataset.mdwords); if (l) l.t = e.target.value; return; } if (e.target.matches && e.target.matches('textarea[data-mdpaste]')) { md.paste[e.target.dataset.mdpaste] = e.target.value; if (md.pasteSaid) md.pasteSaid = null; } });
  for (const ev of ['dragover', 'drop']) document.addEventListener(ev, e => { const box = e.target.closest && e.target.closest('[data-mddrop]'); if (!box) return; e.preventDefault();
    if (ev === 'drop' && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) mdRead(box.dataset.mddrop, e.dataTransfer.files); });
  window.addEventListener('beforeunload', e => { if (md.job && md.job.busy) { e.preventDefault(); e.returnValue = ''; } });      // an import that is running is not left by accident
  views.mydata = async arg => {
    if (!ME) return signInFirst();
    document.title = W('MyData') + ' | ' + SITE.name;
    const chat = onOf(arg).intent;
    if (chat) {                                             // one conversation that was brought in, to read
      md.data = null;
      const c = await get('/api/mydata/chat?intent=' + encodeURIComponent(chat)).catch(e => ({ ok: false, error: e.message }));
      return c && c.ok ? mdReader(c) : appHead('MyData') + empty(Tx('SayThatConversationIsNotHere', "That {conversation} is not here"), (c && c.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    }
    md.tab = new URLSearchParams(location.search).get('tab') === 'out' ? 'out' : 'in';
    const [r, c] = await Promise.all([get('/api/mydata'), md.tab === 'out' ? get('/api/aichats?n=1').catch(() => null) : null]);
    if (!r || !r.ok || !r.providers) return appHead('MyData') + empty(Tx('SayThatDidNotLoad', "That did not load"), (r && r.error) || Tx('SayTryAgainInAMoment4vj6', "Try again in a moment."));
    md.data = r; if (c) md.chats = c.total || 0;
    setTimeout(mdMarks, 0);                                  // (a group that is ticked in part is marked so once it is drawn)
    if (!md.open && !r.imports.length && r.providers.length) md.open = r.providers[0].key;      // a first visit opens on the first service: one the member has connected, where there is one
    return mdHtml();
  };
