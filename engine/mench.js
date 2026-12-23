/* Mench protocol engine: the grammar, the ledger and the reader, with no DOM.
   The four tables follow db/schema.sql exactly. Runs in a browser and in Node.
   A chain's kind is never stored: it follows from its type. No chain carries a hash (Shervin, 10 December 2026): a
   chain, once written, is never changed (here it is frozen; in the database a guard refuses the change). */
const Mench = (() => {
  'use strict';

  /* ---------- SHA-256 (synchronous) ---------- */
  /* ---------- the seven kinds ---------- */
  const KINDS = [null,
    { id: 1, key: 'user',    name: 'Source',  shape: 'at',       says: 'creates a @source' },
    { id: 2, key: 'post',    name: 'Note',    shape: 'hash',     says: 'creates a #note' },
    { id: 3, key: 'follow',  name: 'Follow',  shape: 'circle',   says: '@ to @' },
    { id: 4, key: 'view',    name: 'View',    shape: 'triangle', says: '@ to #' },
    { id: 5, key: 'mention', name: 'Mention', shape: 'diamond',  says: '# to @' },
    { id: 6, key: 'idea',    name: 'Idea',    shape: 'square',   says: '# to #' },
    { id: 7, key: 'void',    name: 'Void',    shape: 'void',     says: 'cancels a chain' }];

  /* ---------- the type catalogue ----------
     [handle, kind, prefix, label, group, effect, live chains on mench.com on 3 Dec 2026]
     prefix: '' = bare @ or #, null = written by an action, never by markup */
  const TYPES = [
    ['User', 1, null, 'Source', 'Nodes', 'A person, agent, place, app, setting or link type', 17325],
    ['Post', 2, null, 'Note', 'Nodes', 'A statement, question, step or answer', 46842],

    ['ViewUser', 3, null, 'View source', 'Source impressions', 'A profile was viewed', 56100],
    ['ListUser', 3, null, 'List source', 'Source impressions', 'A source was listed', 4887],
    ['Include', 3, '', 'Include', 'Source followers', 'Puts the source under that source: a group, a field, a label', 105454],
    ['LocateUser', 3, '~', 'Locate source', 'Source followers', 'Places the source at that entity', 294],
    ['Admin', 3, '_', 'Admin', 'Source followers', 'Makes that source an admin of this one', 0],
    ['PinUser', 3, '^', 'Pin', 'Source followers', 'Pins that source to the profile', 58],
    ['Subscribe', 3, '*', 'Subscribe', 'Source followers', 'Follow with every notification', 2],
    ['Follow', 3, '+', 'Follow', 'Source followers', 'Follow', 0],
    ['Mute', 3, '-', 'Mute', 'Source followers', 'Follow quietly', 0],
    ['Block', 3, '!', 'Block', 'Source followers', 'Blocks that source', 0],
    ['IncludedAll', 3, ':', 'Included all', 'Source limitations', 'Visible to people under every source marked this way', 0],
    ['IncludedAny', 3, ';', 'Included any', 'Source limitations', 'Visible to people under at least one', 27],
    ['ExcludedAll', 3, '.', 'Excluded all', 'Source limitations', 'Hidden from people under all of them', 0],
    ['ExcludedAny', 3, ',', 'Excluded any', 'Source limitations', 'Hidden from people under any of them', 0],

    ['ViewPost', 4, null, 'View note', 'Note impressions', 'A note was opened', 180],
    ['ListPost', 4, null, 'List note', 'Note impressions', 'A note was shown in a list', 964],
    ['Email', 4, null, 'Email', 'Note impressions', 'A note was emailed to someone', 189374],
    ['SMS', 4, null, 'SMS', 'Note impressions', 'A note was texted to someone', 69302],
    ['PinPost', 4, null, 'Pin note', 'Note reactions', 'Pinned', 99],
    ['VoteUp', 4, null, 'Vote up', 'Note reactions', 'Voted up', 138],
    ['VoteDown', 4, null, 'Vote down', 'Note reactions', 'Voted down', 10],
    ['Save', 4, null, 'Save', 'Note reactions', 'Saved for later', 2055],
    ['start', 4, null, 'Start', 'Note interactions', 'Began a conversation', 13380],
    ['Next', 4, null, 'Next', 'Note interactions', 'Read a note and moved on', 175403],
    ['Choose', 4, null, 'Choose', 'Note interactions', 'Picked a next note', 108559],
    ['Reply', 4, null, 'Reply', 'Note interactions', 'Replied', 0],
    ['Invoice', 4, null, 'Invoice', 'Note interactions', 'Was invoiced', 120],
    ['Pay', 4, null, 'Pay', 'Note interactions', 'Paid', 2590],
    ['Skip', 4, null, 'Skip', 'Note interactions', 'Skipped a note', 16144],

    ['Mention', 5, '', 'Mention', 'Source permissions', 'References the source. Some sources turn the note into a form', 16284],
    ['LocatePost', 5, '~', 'Locate note', 'Source permissions', 'Places the note at that entity', 119],
    ['AdminUser', 5, '_', 'Admin source', 'Source permissions', 'Lets that source see private replies', 0],
    ['GivenTo', 5, '=', 'Given to', 'Source permissions', 'Gives that source the work of the note: they do it, and do not rewrite it', 0],
    ['BlockUser', 5, '!', 'Block source', 'Source permissions', 'Blocks that source from the note', 0],
    ['ReportUser', 5, '?', 'Report source', 'Source permissions', 'Flags that source', 0],
    ['IncludesAll', 5, ':', 'Includes all', 'Source restrictions', 'Opens when the reader is under every source marked this way', 179],
    ['IncludesAny', 5, ';', 'Includes any', 'Source restrictions', 'Opens when the reader is under at least one', 378],
    ['ExcludesAll', 5, '.', 'Excludes all', 'Source restrictions', 'Opens unless the reader is under all of them', 148],
    ['ExcludesAny', 5, ',', 'Excludes any', 'Source restrictions', 'Opens only when the reader is under none of them', 77],
    ['UserInclude', 5, '+', 'Source include', 'Source automations', 'On discovery, puts the reader under that source', 3104],
    ['UserExclude', 5, '-', 'Source exclude', 'Source automations', 'On discovery, removes the reader from under that source', 55],
    ['UserNotify', 5, '*', 'Source notify', 'Source automations', 'On discovery, notifies that source', 762],

    ['NextPost', 6, '', 'Next', 'Note replies', 'Sequences that note after this one', 31065],
    ['PublicReply', 6, '+', 'Public reply', 'Note replies', 'Replies to that note without sequencing', 16],
    ['CommunityNote', 6, '!', 'Community note', 'Note replies', 'Adds context to that note', 0],
    ['ReportPost', 6, '?', 'Report note', 'Note replies', 'Flags that note for review', 0],
    ['PrivateReply', 6, '-', 'Private reply', 'Note restrictions', 'Replies privately', 0],
    ['ViewedAll', 6, ':', 'Viewed all', 'Note restrictions', 'Opens when the reader has viewed every note marked this way', 8],
    ['ViewedAny', 6, ';', 'Viewed any', 'Note restrictions', 'Opens when the reader has viewed at least one', 67],
    ['UnviewedAll', 6, '.', 'Unviewed all', 'Note restrictions', 'Opens unless the reader has viewed all of them', 4],
    ['UnviewedAny', 6, ',', 'Unviewed any', 'Note restrictions', 'Opens only when the reader has viewed none of them', 7],
    ['PostUnview', 6, '|', 'Note unview', 'Note automations', 'On discovery, forgets an earlier discovery so it can be repeated', 7],
    ['PostCopy', 6, '=', 'Note copy', 'Note automations', 'On discovery, copies that note for the reader', 0],
    ['PostAdmin', 6, '_', 'Note admin', 'Note automations', 'Shares admin rights with that note', 0],

    ['Void', 7, null, 'Void', 'Void', 'Cancels an earlier chain', 487236]
  ].map(([handle, kind, prefix, label, group, effect, live]) => ({ handle, kind, prefix, label, group, effect, live }));

  /* sources that change how a note behaves when it mentions them */
  const SETTINGS = [
    ['SingleChoice', 'Single choice', 'The notes it references become options. The reader picks one'],
    ['MultipleChoice', 'Multiple choice', 'The reader picks one or more'],
    ['LongText', 'Text', 'The reader types an answer'],
    ['InputNumber', 'Number', 'The reader enters a number'],
    ['InputDate', 'Date', 'The reader picks a date'],
    ['required', 'Required', 'The reader cannot skip this note'],
    ['MinSelection', 'Minimum selection', 'The rest of the line is the fewest options allowed'],
    ['MaxSelection', 'Maximum selection', 'The rest of the line is the most options allowed']
  ].map(([handle, label, effect]) => ({ handle, label, effect }));

  const PREFIXES = '+-!?:;.,|=_~^*';
  const NAME = /^[A-Za-z0-9]{1,55}$/;                             // a #hashtag: one global namespace
  const HANDLE = /^[A-Za-z0-9]{1,55}(\.[A-Za-z0-9_]+)*$/;         // an @handle, or @Scope.handle for a user of another platform

  /* ---------- a ledger ---------- */
  function createLedger() {
    const chains = [];                      // mench.chains
    const users = new Map();                // mench.users
    const posts = new Map();                // mench.posts
    const links = new Map();                // mench.links (live only)
    const byHandle = new Map(), byHashtag = new Map(), byChain = new Map();
    const typeId = {};                      // handle -> user id, for the catalogue and settings
    let seq = 0, clock = 0;
    const listeners = [];


    function check(c) {
      const has = k => c[k] !== null && c[k] !== undefined;
      const ok = [null,
        has('user_in') && !has('post_in') && !has('post_out'),
        has('post_in') && !has('user_in') && !has('user_out'),
        has('user_in') && has('user_out'),
        (has('user_in') || has('user_out')) && (has('post_in') || has('post_out')),
        has('post_in') && has('user_in'),
        has('post_in') && has('post_out'),
        has('voids')][c.kind];
      if (!ok) throw new Error('A ' + (KINDS[c.kind] ? KINDS[c.kind].key : 'kind ' + c.kind) + ' chain is missing a slot it must fill');
      if (has('voids') && !byChain.has(c.voids)) throw new Error('Chain ' + c.voids + ' does not exist');
    }

    function append(input) {
      const now = Date.now() * 1000;
      clock = Math.max(clock + 1, now);
      const c = {
        id: seq + 1, time: clock, domain: input.domain, creator: input.creator, type: input.type,
        user_in: input.user_in ?? null, user_out: input.user_out ?? null,
        post_in: input.post_in ?? null, post_out: input.post_out ?? null,
        num: input.num ?? null, voids: input.voids ?? null,
        kind: input.kind, value: input.value ?? null
      };
      if (c.kind === 1 && c.user_in === null) c.user_in = c.id;      // a new node points at itself
      if (c.kind === 2 && c.post_in === null) c.post_in = c.id;
      check(c);
      if (c.kind === 1 || c.kind === 2) guardName(c);
      seq = c.id;
      Object.freeze(c);                                          // written once, never changed
      chains.push(c); byChain.set(c.id, c);
      project(c);
      listeners.forEach(fn => fn(c));
      return c;
    }

    function guardName(c) {
      const first = (c.value || '').split('\n')[0];
      const name = first.slice(1);
      if (!(c.kind === 1 ? HANDLE : NAME).test(name) || !/[A-Za-z]/.test(name)) throw new Error('"' + name + '" is not a valid name: letters and digits only, with at least one letter, 55 at most');
      const map = c.kind === 1 ? byHandle : byHashtag, self = c.kind === 1 ? c.user_in : c.post_in;
      const taken = map.get(name.toLowerCase());
      if (taken !== undefined && taken !== self) throw new Error((c.kind === 1 ? '@' : '#') + name + ' is taken');
    }

    function refreshPost(id) {
      const p = posts.get(id); if (!p) return;
      const mine = [...links.values()].filter(l => l.post_in === id).sort((a, b) => (a.num ?? 1e9) - (b.num ?? 1e9) || a.id - b.id);
      p.mentions = mine.filter(l => l.kind === 5).map(l => ({ type: l.type, user: l.user_in, value: l.value, chain: l.id }));
      p.ideas = mine.filter(l => l.kind === 6).map(l => ({ type: l.type, post: l.post_out, chain: l.id }));
    }
    function count(l, delta) {
      const node = l.kind === 4 && l.post_in !== null ? posts.get(l.post_in) : l.kind === 3 ? users.get(l.user_in) : null;
      if (!node) return;
      const n = (node.stats[l.type] || 0) + delta;
      if (n > 0) node.stats[l.type] = n; else delete node.stats[l.type];
    }

    function project(c) {
      if (c.voids !== null) {
        const t = byChain.get(c.voids);
        if (t.kind >= 3 && t.kind <= 6) {
          if (links.delete(t.id)) { count(t, -1); if (t.kind >= 5) refreshPost(t.post_in); }
        } else if (c.kind === 7 && t.kind === 1) {
          const u = users.get(t.user_in); if (u && u.version === t.id) { u.voided_by = c.id; byHandle.delete(u.handle.toLowerCase()); }
        } else if (c.kind === 7 && t.kind === 2) {
          const p = posts.get(t.post_in); if (p && p.version === t.id) { p.voided_by = c.id; byHashtag.delete(p.hashtag.toLowerCase()); }
        }
      }
      if (c.kind === 1) {
        const [first, cover, name, ...bio] = (c.value || '').split('\n');      // @handle, cover, title, bio
        const old = users.get(c.user_in);
        if (old) byHandle.delete(old.handle.toLowerCase());
        const u = old || { id: c.user_in, creator: c.creator, created: c.time, stats: {}, voided_by: null };
        Object.assign(u, { version: c.id, updated: c.time, handle: first.slice(1), name: name || '', cover: cover || '', bio: bio.join('\n') });
        users.set(u.id, u); byHandle.set(u.handle.toLowerCase(), u.id);
      } else if (c.kind === 2) {
        const [first, ...message] = (c.value || '').split('\n');
        const old = posts.get(c.post_in);
        if (old) byHashtag.delete(old.hashtag.toLowerCase());
        const p = old || { id: c.post_in, creator: c.creator, created: c.time, mentions: [], ideas: [], stats: {}, voided_by: null };
        Object.assign(p, { version: c.id, updated: c.time, hashtag: first.slice(1), title: message[0] || '', body: message.join('\n') });
        posts.set(p.id, p); byHashtag.set(p.hashtag.toLowerCase(), p.id);
      } else if (c.kind >= 3 && c.kind <= 6) {
        links.set(c.id, c); count(c, 1);
        if (c.kind >= 5) refreshPost(c.post_in);
      }
    }

    /* every chain after the one before it, and a void only of a chain written before it */
    function verify() {
      const bad = []; let before = 0;
      for (const c of chains) {
        if (!(c.id > before) || (c.voids !== null && !(c.voids < c.id)) || !Object.isFrozen(c)) bad.push(c.id);
        before = c.id;
      }
      return { chains: chains.length, bad };
    }

    const user = ref => typeof ref === 'number' ? users.get(ref) : users.get(byHandle.get(String(ref).replace(/^@/, '').toLowerCase()));
    const post = ref => typeof ref === 'number' ? posts.get(ref) : posts.get(byHashtag.get(String(ref).replace(/^#/, '').toLowerCase()));
    const type = handle => typeId[handle];
    const typeOf = id => { const u = users.get(id); return u ? TYPES.find(t => t.handle === u.handle) || { handle: u.handle, label: u.name, kind: 0 } : null; };

    return { chains, users, posts, links, byChain, typeId, append, verify, user, post, type, typeOf,
             onAppend: fn => listeners.push(fn) };
  }

  /* ---------- the grammar ---------- */
  /* A reference is a whole word: optional one-character prefix, @ or #, then letters and digits.
     It is found before any Markdown is read, and never inside `code`. */
  const REF = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)(?:(@)([A-Za-z0-9]{1,55}(?:\.[A-Za-z0-9_]+)*)|(#)([A-Za-z0-9]{1,55}))/g;

  function tokenize(text) {
    // returns lines of segments: {text} | {ref, prefix, sign, name, start}
    let inFence = false;
    return String(text).replace(/\r/g, '').split('\n').map(raw => {
      if (/^\s*(```|~~~)/.test(raw)) { inFence = !inFence; return { raw, segs: [{ text: raw }], code: true }; }
      if (inFence) return { raw, segs: [{ text: raw }], code: true };
      const mask = raw.replace(/`[^`]*`/g, m => '\u0000'.repeat(m.length));   // hide code spans from the matcher
      const segs = []; let at = 0, m; REF.lastIndex = 0;
      while ((m = REF.exec(mask))) {
        const start = m.index + m[1].length;
        if (start > at) segs.push({ text: raw.slice(at, start) });
        const sign = m[3] || m[5], name = m[4] || m[6];
        segs.push({ ref: true, prefix: m[2], sign, name, start });
        at = start + m[2].length + 1 + name.length;
      }
      if (at < raw.length) segs.push({ text: raw.slice(at) });
      return { raw, segs };
    });
  }

  /* Read a post's text against a ledger. Nothing is written. */
  function read(ledger, text) {
    const lines = tokenize(text), refs = [], problems = [];
    lines.forEach((ln, i) => {
      const plain = s => { s.ref = false; s.text = s.prefix + s.sign + s.name; };
      ln.segs.forEach(s => {
        if (!s.ref) return;
        const kind = s.sign === '@' ? 5 : 6;
        s.type = TYPES.find(x => x.kind === kind && x.prefix === s.prefix);
        if (!s.type) return plain(s);                                                  // the prefix has no meaning here
        const byId = /^[0-9]+$/.test(s.name);                                          // the stored form: an id
        const node = s.sign === '@' ? (byId ? ledger.users.get(+s.name) : ledger.user(s.name)) : (byId ? ledger.posts.get(+s.name) : ledger.post(s.name));
        s.node = node && !node.voided_by ? node : null;
        if (!s.node && s.sign === '@') { if (!byId) problems.push('@' + s.name + ' does not exist, so it stays as plain text'); return plain(s); }
        if (!s.node && byId) return plain(s);
        s.creates = !s.node;                                                           // an unknown #hashtag becomes a new post
      });
      // a line whose first word is a reference is structural: it wires the post and is not shown in its body
      const first = ln.segs.findIndex(s => s.ref);
      ln.structural = !ln.code && first >= 0 && ln.segs.slice(0, first).every(s => !(s.text || '').trim());
      ln.segs.forEach((s, at) => {
        if (!s.ref) return;
        // ...and if that first word is an @reference, the rest of the line is its value
        s.value = (ln.structural && at === first && s.sign === '@') ? (ln.raw.slice(s.start + s.prefix.length + 1 + s.name.length).trim() || null) : null;
        s.line = i;
        refs.push(s);
      });
    });
    return { lines, refs, problems };
  }

  /* the stored form: every name replaced by its id */
  function canonical(parsed, idOf) {
    return parsed.lines.map(ln => ln.segs.map(s => s.ref ? s.prefix + s.sign + idOf(s) : s.text).join('')).join('\n');
  }
  /* back to names, for showing and editing */
  function display(ledger, body) {
    return read(ledger, body).lines.map(ln => ln.segs.map(s => s.ref && s.node ? s.prefix + s.sign + (s.sign === '@' ? s.node.handle : s.node.hashtag) : (s.text ?? s.prefix + s.sign + s.name)).join('')).join('\n');
  }

  function suggestHashtag(ledger, title) {
    let base = String(title).replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('').slice(0, 40);
    if (base.length < 3 || !/[A-Za-z]/.test(base)) base = 'Note' + base;
    let name = base, n = 1;
    while (ledger.post(name)) name = base + (++n);
    return name;
  }

  /* Publish a post: one post chain, one link chain per reference, stubs for unknown hashtags. */
  function publish(ledger, { domain, creator, text, hashtag, edit = null }) {
    const written = [];
    const put = c => { const x = ledger.append(c); written.push(x); return x; };
    const parsed = read(ledger, text);
    const title = (parsed.lines.find(l => !l.structural && l.raw.trim()) || { raw: '' }).raw.trim();
    if (!edit) hashtag = hashtag || suggestHashtag(ledger, title || 'Note');
    for (const r of parsed.refs) {
      if (r.creates) {                                         // make the referenced post exist
        const again = ledger.post(r.name);
        r.node = again || ledger.posts.get(put({ domain, creator, kind: 2, type: ledger.type('Post'), value: '#' + r.name + '\n' + r.name.replace(/([a-z0-9])([A-Z])/g, '$1 $2') }).post_in);
      }
    }
    const body = canonical(parsed, s => s.node.id);
    const current = edit ? ledger.posts.get(edit) : null;
    const chain = put({ domain, creator, kind: 2, type: ledger.type('Post'),
      post_in: current ? current.id : null, voids: current ? current.version : null,
      value: '#' + (current ? current.hashtag : hashtag) + '\n' + body });
    const id = chain.post_in;
    // links: keep the ones that still stand, void the ones that left, add the new ones
    const before = [...ledger.links.values()].filter(l => l.post_in === id && (l.kind === 5 || l.kind === 6));
    const key = l => l.kind + ':' + l.type + ':' + (l.kind === 5 ? l.user_in : l.post_out) + ':' + (l.value ?? '');
    const kept = new Set();
    parsed.refs.forEach((r, i) => {
      const want = { domain, creator, kind: r.sign === '@' ? 5 : 6, type: ledger.type(r.type.handle), post_in: id, num: i,
                     user_in: r.sign === '@' ? r.node.id : null, post_out: r.sign === '#' ? r.node.id : null, value: r.value };
      const same = before.find(l => !kept.has(l.id) && key(l) === key(want));
      if (same) { kept.add(same.id); if (same.num !== i) put({ ...want, voids: same.id }); }
      else put(want);
    });
    before.filter(l => !kept.has(l.id)).forEach(l => put({ domain, creator, kind: 7, type: ledger.type('Void'), voids: l.id }));
    return { post: ledger.posts.get(id), written, parsed };
  }

  /* ---------- reading a conversation ---------- */
  function reader(ledger) {
    const T = h => ledger.type(h);
    const live = () => [...ledger.links.values()];
    const handleOf = id => (ledger.users.get(id) || {}).handle;

    function settings(p) {
      const s = { start: false, input: null, required: false, min: null, max: null, perStart: false };
      for (const m of p.mentions) {
        if (m.type !== T('Mention')) continue;
        const h = handleOf(m.user);
        if (h === 'start') s.start = true;
        else if (h === 'SingleChoice') s.input = 'single';
        else if (h === 'MultipleChoice') s.input = 'multi';
        else if (h === 'LongText') s.input = 'text';
        else if (h === 'InputNumber') s.input = 'number';
        else if (h === 'InputDate') s.input = 'date';
        else if (h === 'required') s.required = true;
        else if (h === 'ViewPerStart') s.perStart = true;           // done again from every start (Shervin, 10 December)
        else if (h === 'MinSelection') s.min = parseInt(m.value, 10) || null;
        else if (h === 'MaxSelection') s.max = parseInt(m.value, 10) || null;
      }
      return s;
    }
    const nexts = p => p.ideas.filter(i => i.type === T('NextPost')).map(i => ledger.posts.get(i.post)).filter(x => x && !x.voided_by);
    const viewTypes = () => [T('start'), T('Next'), T('Skip')];
    const viewChains = (who, id) => live().filter(l => l.kind === 4 && l.creator === who && l.post_in === id && viewTypes().includes(l.type));
    const viewed = (who, id) => viewChains(who, id).length > 0;
    // viewed within a conversation: a view carries where it started (post_out). A post viewed from one start counts in
    // every other that leads to it, unless it references @ViewPerStart: then only the views from this start count.
    const viewedIn = (who, p, root) => { const ls = viewChains(who, p.id); return settings(p).perStart ? ls.some(l => l.post_out === root.id) : ls.length > 0; };
    const choiceChains = (who, id) => live().filter(l => l.kind === 4 && l.creator === who && l.post_in === id && l.type === T('Choose'));
    const chosen = (who, id) => choiceChains(who, id).map(l => l.post_out);
    const membership = (who, group) => live().filter(l => l.kind === 3 && l.user_in === group && l.user_out === who);
    const under = (who, group) => who === group || membership(who, group).length > 0;

    /* the four gates, for posts viewed and for users followed */
    function gate(who, p) {
      const why = [];
      const test = (list, has, label, noun) => {
        const all = ['ViewedAll', 'IncludesAll'], any = ['ViewedAny', 'IncludesAny'], notAll = ['UnviewedAll', 'ExcludesAll'], none = ['UnviewedAny', 'ExcludesAny'];
        const group = names => list.filter(x => names.map(T).includes(x.type)).map(x => x.user ?? x.post);
        const a = group(all), b = group(any), c = group(notAll), d = group(none);
        if (a.length && !a.every(has)) why.push('Opens when you ' + noun + ' all of ' + a.map(label).join(', '));
        if (b.length && !b.some(has)) why.push('Opens when you ' + noun + ' ' + (b.length > 1 ? 'one of ' : '') + b.map(label).join(', '));
        if (c.length && c.every(has)) why.push('Closed once you ' + noun + ' all of ' + c.map(label).join(', '));
        if (d.length && d.some(has)) why.push('Closed once you ' + noun + ' any of ' + d.map(label).join(', '));
      };
      test(p.ideas, id => viewed(who, id), id => '#' + (ledger.posts.get(id) || {}).hashtag, 'have viewed');
      test(p.mentions, id => under(who, id), id => '@' + handleOf(id), 'are under');
      return { open: why.length === 0, why };
    }

    /* every post a conversation can reach */
    function tree(root) {
      const seen = new Map(); let choices = 0, depth = 0;
      (function walk(p, d) {
        if (seen.has(p.id) || d > 64) return;
        seen.set(p.id, d); depth = Math.max(depth, d);
        const s = settings(p);
        if ((s.input === 'single' || s.input === 'multi') && nexts(p).length) choices++;
        nexts(p).forEach(n => walk(n, d + 1));
      })(root, 0);
      return { ids: [...seen.keys()], posts: seen.size, choices, depth };
    }

    /* the next post this reader has not viewed, walking the tree the way they chose */
    function nextStep(who, root) {
      if (!viewedIn(who, root, root)) return root;
      const seen = new Set();
      return (function walk(p) {
        if (seen.has(p.id)) return null; seen.add(p.id);
        const s = settings(p), picks = chosen(who, p.id);
        for (const n of nexts(p)) {
          if ((s.input === 'single' || s.input === 'multi') && !picks.includes(n.id)) continue;
          if (!gate(who, n).open) continue;
          if (!viewedIn(who, n, root)) return n;
          const deeper = walk(n); if (deeper) return deeper;
        }
        return null;
      })(root);
    }

    function progress(who, root) {
      const t = tree(root), seen = t.ids.filter(id => viewedIn(who, ledger.posts.get(id), root)).length;
      const picks = t.ids.reduce((n, id) => n + chosen(who, id).length, 0);
      return { ...t, viewed: seen, picks, started: viewedIn(who, root, root), next: nextStep(who, root) };
    }

    /* Take one step. Returns the chains written, or throws with what the reader must fix. */
    function step(who, domain, root, p, { skip = false, picks = [], answer = '' } = {}) {
      const s = settings(p), options = nexts(p), written = [];
      const put = c => { const x = ledger.append({ domain, creator: who, ...c }); written.push(x); return x; };
      if (viewedIn(who, p, root)) return written;
      if (!gate(who, p).open) throw new Error(gate(who, p).why[0]);
      const isChoice = (s.input === 'single' || s.input === 'multi') && options.length > 0;
      const isInput = s.input === 'text' || s.input === 'number' || s.input === 'date';
      answer = String(answer || '').trim();
      if (skip || (isChoice && !picks.length) || (isInput && !answer)) {
        if (s.required) throw new Error(isChoice ? 'Pick an option to continue' : isInput ? 'Answer to continue' : 'This note cannot be skipped');
        put({ kind: 4, type: T('Skip'), user_in: who, post_in: p.id, post_out: root.id });              // a skipped post fires no automations
        return written;
      }
      if (isChoice) {
        if (s.input === 'single' && picks.length > 1) throw new Error('Pick one option');
        if (s.min && picks.length < s.min) throw new Error('Pick at least ' + s.min);
        if (s.max && picks.length > s.max) throw new Error('Pick no more than ' + s.max);
        picks.forEach((id, i) => put({ kind: 4, type: T('Choose'), user_in: who, post_in: p.id, post_out: id, num: i }));
      }
      if (isInput) {
        if (s.input === 'number' && !/^-?\d+(\.\d+)?$/.test(answer)) throw new Error('Enter a number');
        if (s.input === 'date' && isNaN(Date.parse(answer))) throw new Error('Enter a date');
      }
      put({ kind: 4, type: T(p.id === root.id ? 'start' : 'Next'), user_in: who, post_in: p.id, post_out: root.id, value: isInput ? answer : null });      // where it started
      return after();

      function after() {
        // automations fire when the post is discovered
        for (const m of p.mentions) {
          if (m.type === T('UserInclude') && !under(who, m.user)) put({ kind: 3, type: T('Include'), user_in: m.user, user_out: who });
          if (m.type === T('UserExclude')) membership(who, m.user).forEach(l => put({ kind: 7, type: T('Void'), voids: l.id }));
          if (m.type === T('UserNotify')) put({ kind: 4, type: T('Email'), user_out: m.user, post_in: p.id });   // the fact, never the message
        }
        for (const i of p.ideas) {
          if (i.type === T('PostUnview')) [...viewChains(who, i.post), ...choiceChains(who, i.post)].forEach(l => put({ kind: 7, type: T('Void'), voids: l.id }));
        }
        // an option with nothing to read and nowhere to go is complete the moment it is picked
        if (isChoice) picks.forEach(id => {
          const o = ledger.posts.get(id);
          if (o && !nexts(o).length && !bodyLines(o).length && !viewedIn(who, o, root) && gate(who, o).open) written.push(...step(who, domain, root, o));
        });
        return written;
      }
    }

    /* forget this reader's path through a conversation (a post done per start keeps what other starts left on it) */
    function restart(who, domain, root) {
      const ids = tree(root).ids, written = [], other = l => viewTypes().includes(l.type) && l.post_out !== root.id && settings(ledger.posts.get(l.post_in)).perStart;
      live().filter(l => l.kind === 4 && l.creator === who && ids.includes(l.post_in) && [...viewTypes(), T('Choose')].includes(l.type) && !other(l))
        .forEach(l => written.push(ledger.append({ domain, creator: who, kind: 7, type: T('Void'), voids: l.id })));
      return written;
    }

    /* the lines of a post a reader sees: everything but the title and the structural lines */
    function bodyLines(p) {
      const parsed = read(ledger, p.body);
      let titleSeen = false;
      return parsed.lines.filter(ln => {
        if (ln.structural) return false;
        if (!titleSeen && ln.raw.trim()) { titleSeen = true; return false; }
        return titleSeen;
      }).filter((ln, i, all) => ln.raw.trim() || (i > 0 && i < all.length - 1));
    }

    return { settings, nexts, viewed, viewedIn, chosen, under, gate, tree, nextStep, progress, step, restart, bodyLines, viewChains, choiceChains, membership };
  }

  /* ---------- a fresh ledger with its types ---------- */
  function genesis() {
    const L = createLedger();
    const node = (domain, creator, type, value) => L.append({ domain, creator, kind: 1, type, value }).user_in;
    const userType = node(1, 1, 1, '@User\n@\nSource\n' + TYPES[0].effect);            // chain 1 types itself
    L.typeId.User = userType;
    L.typeId.Post = node(1, 1, userType, '@Post\n#\nNote\n' + TYPES[1].effect);
    const home = node(1, 1, userType, '@mench\nM\nMench\nThe home domain. Every chain records the domain it was written on.');
    const sys = (handle, name, cover, bio) => (L.typeId[handle] = node(home, home, userType, '@' + handle + '\n' + cover + '\n' + name + '\n' + bio));
    TYPES.slice(2).forEach(t => sys(t.handle, t.label, t.prefix === null ? '>' : (t.prefix + (t.kind === 6 ? '#' : '@')), t.effect));
    SETTINGS.forEach(s => sys(s.handle, s.label, '=', s.effect));
    sys('Private', 'Private', '*', 'Fields and types under this source hold private values: never shown in a list, read only by the member they belong to.');
    sys('ApiKey', 'API key', 'K', 'An API key is a private chain from this source to its owner. The value is the SHA-256 of the key.');
    L.append({ domain: home, creator: home, kind: 3, type: L.type('Include'), user_in: L.type('Private'), user_out: L.type('ApiKey') });
    L.home = home;
    return L;
  }

  return { KINDS, TYPES, SETTINGS, PREFIXES, createLedger, genesis, tokenize, read, canonical, display, publish, reader, suggestHashtag };
})();
if (typeof module !== 'undefined') module.exports = Mench;
