/* Mench protocol engine: the grammar, the ledger and the reader, with no DOM.
   The hash and the four tables follow db/schema.sql exactly. Runs in a browser and in Node.
   A chain's kind is never stored or hashed: it follows from its type. */
const Mench = (() => {
  'use strict';

  /* ---------- SHA-256 (synchronous) ---------- */
  const K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const enc = new TextEncoder();
  function sha256(text) {
    const data = enc.encode(text), l = data.length;
    const size = ((l + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(size); buf.set(data); buf[l] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(size - 8, Math.floor(l / 0x20000000)); dv.setUint32(size - 4, (l << 3) >>> 0);
    let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19;
    const w = new Uint32Array(64);
    for (let i = 0; i < size; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4);
      for (let t = 16; t < 64; t++) {
        const a = w[t-15], b = w[t-2];
        w[t] = (w[t-16] + ((a>>>7|a<<25)^(a>>>18|a<<14)^(a>>>3)) + w[t-7] + ((b>>>17|b<<15)^(b>>>19|b<<13)^(b>>>10))) >>> 0;
      }
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let t = 0; t < 64; t++) {
        const t1 = (h + ((e>>>6|e<<26)^(e>>>11|e<<21)^(e>>>25|e<<7)) + ((e&f)^(~e&g)) + K[t] + w[t]) >>> 0;
        const t2 = (((a>>>2|a<<30)^(a>>>13|a<<19)^(a>>>22|a<<10)) + ((a&b)^(a&c)^(b&c))) >>> 0;
        h=g; g=f; f=e; e=(d+t1)>>>0; d=c; c=b; b=a; a=(t1+t2)>>>0;
      }
      h0=(h0+a)>>>0; h1=(h1+b)>>>0; h2=(h2+c)>>>0; h3=(h3+d)>>>0; h4=(h4+e)>>>0; h5=(h5+f)>>>0; h6=(h6+g)>>>0; h7=(h7+h)>>>0;
    }
    return [h0,h1,h2,h3,h4,h5,h6,h7].map(x => x.toString(16).padStart(8, '0')).join('');
  }

  /* ---------- the seven kinds ---------- */
  const KINDS = [null,
    { id: 1, key: 'user',    name: 'User',    shape: 'at',       says: 'creates a @user' },
    { id: 2, key: 'post',    name: 'Post',    shape: 'hash',     says: 'creates a #post' },
    { id: 3, key: 'follow',  name: 'Follow',  shape: 'circle',   says: '@ to @' },
    { id: 4, key: 'view',    name: 'View',    shape: 'triangle', says: '@ to #' },
    { id: 5, key: 'mention', name: 'Mention', shape: 'diamond',  says: '# to @' },
    { id: 6, key: 'idea',    name: 'Idea',    shape: 'square',   says: '# to #' },
    { id: 7, key: 'void',    name: 'Void',    shape: 'void',     says: 'cancels a chain' }];

  /* ---------- the type catalogue ----------
     [handle, kind, prefix, label, group, effect, live chains on mench.com on 3 Dec 2026]
     prefix: '' = bare @ or #, null = written by an action, never by markup */
  const TYPES = [
    ['User', 1, null, 'User', 'Nodes', 'A person, agent, place, app, setting or link type', 17325],
    ['Post', 2, null, 'Post', 'Nodes', 'A statement, question, step or answer', 46842],

    ['ViewUser', 3, null, 'View user', 'User impressions', 'A profile was viewed', 56100],
    ['ListUser', 3, null, 'List user', 'User impressions', 'A user was listed', 4887],
    ['Include', 3, '', 'Include', 'User followers', 'Puts the user under that user: a group, a field, a label', 105454],
    ['LocateUser', 3, '~', 'Locate user', 'User followers', 'Places the user at that entity', 294],
    ['Admin', 3, '_', 'Admin', 'User followers', 'Makes that user an admin of this one', 0],
    ['PinUser', 3, '^', 'Pin', 'User followers', 'Pins that user to the profile', 58],
    ['Subscribe', 3, '*', 'Subscribe', 'User followers', 'Follow with every notification', 2],
    ['Follow', 3, '+', 'Follow', 'User followers', 'Follow', 0],
    ['Mute', 3, '-', 'Mute', 'User followers', 'Follow quietly', 0],
    ['Block', 3, '!', 'Block', 'User followers', 'Blocks that user', 0],
    ['IncludedAll', 3, ':', 'Included all', 'User limitations', 'Visible to people under every user marked this way', 0],
    ['IncludedAny', 3, ';', 'Included any', 'User limitations', 'Visible to people under at least one', 27],
    ['ExcludedAll', 3, '.', 'Excluded all', 'User limitations', 'Hidden from people under all of them', 0],
    ['ExcludedAny', 3, ',', 'Excluded any', 'User limitations', 'Hidden from people under any of them', 0],

    ['ViewPost', 4, null, 'View post', 'Post impressions', 'A post was opened', 180],
    ['ListPost', 4, null, 'List post', 'Post impressions', 'A post was shown in a list', 964],
    ['Email', 4, null, 'Email', 'Post impressions', 'A post was emailed to someone', 189374],
    ['SMS', 4, null, 'SMS', 'Post impressions', 'A post was texted to someone', 69302],
    ['PinPost', 4, null, 'Pin post', 'Post reactions', 'Pinned', 99],
    ['VoteUp', 4, null, 'Vote up', 'Post reactions', 'Voted up', 138],
    ['VoteDown', 4, null, 'Vote down', 'Post reactions', 'Voted down', 10],
    ['Save', 4, null, 'Save', 'Post reactions', 'Saved for later', 2055],
    ['start', 4, null, 'Start', 'Post interactions', 'Began a conversation', 13380],
    ['Next', 4, null, 'Next', 'Post interactions', 'Read a post and moved on', 175403],
    ['Choose', 4, null, 'Choose', 'Post interactions', 'Picked a next post', 108559],
    ['Reply', 4, null, 'Reply', 'Post interactions', 'Replied', 0],
    ['Invoice', 4, null, 'Invoice', 'Post interactions', 'Was invoiced', 120],
    ['Pay', 4, null, 'Pay', 'Post interactions', 'Paid', 2590],
    ['Skip', 4, null, 'Skip', 'Post interactions', 'Skipped a post', 16144],

    ['Mention', 5, '', 'Mention', 'User permissions', 'References the user. Some users turn the post into a form', 16284],
    ['LocatePost', 5, '~', 'Locate post', 'User permissions', 'Places the post at that entity', 119],
    ['AdminUser', 5, '_', 'Admin user', 'User permissions', 'Lets that user see private replies', 0],
    ['BlockUser', 5, '!', 'Block user', 'User permissions', 'Blocks that user from the post', 0],
    ['ReportUser', 5, '?', 'Report user', 'User permissions', 'Flags that user', 0],
    ['IncludesAll', 5, ':', 'Includes all', 'User restrictions', 'Opens when the reader is under every user marked this way', 179],
    ['IncludesAny', 5, ';', 'Includes any', 'User restrictions', 'Opens when the reader is under at least one', 378],
    ['ExcludesAll', 5, '.', 'Excludes all', 'User restrictions', 'Opens unless the reader is under all of them', 148],
    ['ExcludesAny', 5, ',', 'Excludes any', 'User restrictions', 'Opens only when the reader is under none of them', 77],
    ['UserInclude', 5, '+', 'User include', 'User automations', 'On discovery, puts the reader under that user', 3104],
    ['UserExclude', 5, '-', 'User exclude', 'User automations', 'On discovery, removes the reader from under that user', 55],
    ['UserNotify', 5, '*', 'User notify', 'User automations', 'On discovery, notifies that user', 762],

    ['NextPost', 6, '', 'Next', 'Post replies', 'Sequences that post after this one', 31065],
    ['PublicReply', 6, '+', 'Public reply', 'Post replies', 'Replies to that post without sequencing', 16],
    ['CommunityNote', 6, '!', 'Community note', 'Post replies', 'Adds context to that post', 0],
    ['ReportPost', 6, '?', 'Report post', 'Post replies', 'Flags that post for review', 0],
    ['PrivateReply', 6, '-', 'Private reply', 'Post restrictions', 'Replies privately', 0],
    ['ViewedAll', 6, ':', 'Viewed all', 'Post restrictions', 'Opens when the reader has viewed every post marked this way', 8],
    ['ViewedAny', 6, ';', 'Viewed any', 'Post restrictions', 'Opens when the reader has viewed at least one', 67],
    ['UnviewedAll', 6, '.', 'Unviewed all', 'Post restrictions', 'Opens unless the reader has viewed all of them', 4],
    ['UnviewedAny', 6, ',', 'Unviewed any', 'Post restrictions', 'Opens only when the reader has viewed none of them', 7],
    ['PostUnview', 6, '|', 'Post unview', 'Post automations', 'On discovery, forgets an earlier discovery so it can be repeated', 7],
    ['PostCopy', 6, '=', 'Post copy', 'Post automations', 'On discovery, copies that post for the reader', 0],
    ['PostAdmin', 6, '_', 'Post admin', 'Post automations', 'Shares admin rights with that post', 0],

    ['Void', 7, null, 'Void', 'Void', 'Cancels an earlier chain', 487236]
  ].map(([handle, kind, prefix, label, group, effect, live]) => ({ handle, kind, prefix, label, group, effect, live }));

  /* users that change how a post behaves when it mentions them */
  const SETTINGS = [
    ['SingleChoice', 'Single choice', 'The posts it references become options. The reader picks one'],
    ['MultipleChoice', 'Multiple choice', 'The reader picks one or more'],
    ['LongText', 'Text', 'The reader types an answer'],
    ['InputNumber', 'Number', 'The reader enters a number'],
    ['InputDate', 'Date', 'The reader picks a date'],
    ['required', 'Required', 'The reader cannot skip this post'],
    ['MinSelection', 'Minimum selection', 'The rest of the line is the fewest options allowed'],
    ['MaxSelection', 'Maximum selection', 'The rest of the line is the most options allowed']
  ].map(([handle, label, effect]) => ({ handle, label, effect }));

  const PREFIXES = '+-!?:;.,|=_~^*';
  const NAME = /^[A-Za-z0-9]{1,55}$/;                             // a #hashtag: one global namespace
  const HANDLE = /^[A-Za-z0-9]{1,55}(\.[A-Za-z0-9_]+)*$/;         // an @handle, or @Scope.handle for a user of another platform
  const ZERO = '0'.repeat(64);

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

    const line = (c, vhash) => [c.id, c.time, c.domain, c.creator, c.type,
      c.user_in ?? '', c.user_out ?? '', c.post_in ?? '', c.post_out ?? '', c.num ?? '', c.voids ?? '', vhash].join('|');
    const valueHash = v => (v === null || v === undefined) ? '' : sha256(v);
    const hashOf = (c, vhash, before) => sha256(before + '\n' + line(c, vhash));   // before: the hash of the chain before, or 64 zeros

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
        kind: input.kind, hash: '', value: input.value ?? null
      };
      if (c.kind === 1 && c.user_in === null) c.user_in = c.id;      // a new node points at itself
      if (c.kind === 2 && c.post_in === null) c.post_in = c.id;
      check(c);
      if (c.kind === 1 || c.kind === 2) guardName(c);
      c.hash = hashOf(c, valueHash(c.value), chains.length ? chains[chains.length - 1].hash : ZERO);
      seq = c.id;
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

    /* recompute every hash and every link to the chain before */
    function verify() {
      const bad = []; let before = ZERO;
      for (const c of chains) {
        let vhash = valueHash(c.value);
        if (c.value === null) {                                   // blanked by a takedown: use the receipt
          const r = chains.find(x => x.kind === 7 && x.voids === c.id && /^[0-9a-f]{64}/.test(x.value || ''));
          if (r) vhash = r.value.slice(0, 64);
        }
        if (hashOf(c, vhash, before) !== c.hash) bad.push(c.id);
        before = c.hash;
      }
      return { chains: chains.length, bad };
    }

    const user = ref => typeof ref === 'number' ? users.get(ref) : users.get(byHandle.get(String(ref).replace(/^@/, '').toLowerCase()));
    const post = ref => typeof ref === 'number' ? posts.get(ref) : posts.get(byHashtag.get(String(ref).replace(/^#/, '').toLowerCase()));
    const type = handle => typeId[handle];
    const typeOf = id => { const u = users.get(id); return u ? TYPES.find(t => t.handle === u.handle) || { handle: u.handle, label: u.name, kind: 0 } : null; };

    return { chains, users, posts, links, byChain, typeId, append, verify, user, post, type, typeOf, line, valueHash, hashOf,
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
    if (base.length < 3 || !/[A-Za-z]/.test(base)) base = 'Post' + base;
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
    if (!edit) hashtag = hashtag || suggestHashtag(ledger, title || 'Post');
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
      const s = { start: false, input: null, required: false, min: null, max: null };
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
        else if (h === 'MinSelection') s.min = parseInt(m.value, 10) || null;
        else if (h === 'MaxSelection') s.max = parseInt(m.value, 10) || null;
      }
      return s;
    }
    const nexts = p => p.ideas.filter(i => i.type === T('NextPost')).map(i => ledger.posts.get(i.post)).filter(x => x && !x.voided_by);
    const viewTypes = () => [T('start'), T('Next'), T('Skip')];
    const viewChains = (who, id) => live().filter(l => l.kind === 4 && l.creator === who && l.post_in === id && viewTypes().includes(l.type));
    const viewed = (who, id) => viewChains(who, id).length > 0;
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
      if (!viewed(who, root.id)) return root;
      const seen = new Set();
      return (function walk(p) {
        if (seen.has(p.id)) return null; seen.add(p.id);
        const s = settings(p), picks = chosen(who, p.id);
        for (const n of nexts(p)) {
          if ((s.input === 'single' || s.input === 'multi') && !picks.includes(n.id)) continue;
          if (!gate(who, n).open) continue;
          if (!viewed(who, n.id)) return n;
          const deeper = walk(n); if (deeper) return deeper;
        }
        return null;
      })(root);
    }

    function progress(who, root) {
      const t = tree(root), seen = t.ids.filter(id => viewed(who, id)).length;
      const picks = t.ids.reduce((n, id) => n + chosen(who, id).length, 0);
      return { ...t, viewed: seen, picks, started: viewed(who, root.id), next: nextStep(who, root) };
    }

    /* Take one step. Returns the chains written, or throws with what the reader must fix. */
    function step(who, domain, root, p, { skip = false, picks = [], answer = '' } = {}) {
      const s = settings(p), options = nexts(p), written = [];
      const put = c => { const x = ledger.append({ domain, creator: who, ...c }); written.push(x); return x; };
      if (viewed(who, p.id)) return written;
      if (!gate(who, p).open) throw new Error(gate(who, p).why[0]);
      const isChoice = (s.input === 'single' || s.input === 'multi') && options.length > 0;
      const isInput = s.input === 'text' || s.input === 'number' || s.input === 'date';
      answer = String(answer || '').trim();
      if (skip || (isChoice && !picks.length) || (isInput && !answer)) {
        if (s.required) throw new Error(isChoice ? 'Pick an option to continue' : isInput ? 'Answer to continue' : 'This post cannot be skipped');
        put({ kind: 4, type: T('Skip'), user_in: who, post_in: p.id });              // a skipped post fires no automations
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
      put({ kind: 4, type: T(p.id === root.id ? 'start' : 'Next'), user_in: who, post_in: p.id, value: isInput ? answer : null });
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
          if (o && !nexts(o).length && !bodyLines(o).length && !viewed(who, id) && gate(who, o).open) written.push(...step(who, domain, root, o));
        });
        return written;
      }
    }

    /* forget this reader's path through a conversation */
    function restart(who, domain, root) {
      const ids = tree(root).ids, written = [];
      live().filter(l => l.kind === 4 && l.creator === who && ids.includes(l.post_in) && [...viewTypes(), T('Choose')].includes(l.type))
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

    return { settings, nexts, viewed, chosen, under, gate, tree, nextStep, progress, step, restart, bodyLines, viewChains, choiceChains, membership };
  }

  /* ---------- a fresh ledger with its types ---------- */
  function genesis() {
    const L = createLedger();
    const node = (domain, creator, type, value) => L.append({ domain, creator, kind: 1, type, value }).user_in;
    const userType = node(1, 1, 1, '@User\n@\nUser\n' + TYPES[0].effect);            // chain 1 types itself
    L.typeId.User = userType;
    L.typeId.Post = node(1, 1, userType, '@Post\n#\nPost\n' + TYPES[1].effect);
    const home = node(1, 1, userType, '@mench\nM\nMench\nThe home domain. Every chain records the domain it was written on.');
    const sys = (handle, name, cover, bio) => (L.typeId[handle] = node(home, home, userType, '@' + handle + '\n' + cover + '\n' + name + '\n' + bio));
    TYPES.slice(2).forEach(t => sys(t.handle, t.label, t.prefix === null ? '>' : (t.prefix + (t.kind === 6 ? '#' : '@')), t.effect));
    SETTINGS.forEach(s => sys(s.handle, s.label, '=', s.effect));
    sys('Private', 'Private', '*', 'Fields and types under this user are stored as ciphertext and sealed in the open copy.');
    sys('ApiKey', 'API key', 'K', 'An API key is a private chain from this user to its owner. The value is the SHA-256 of the key.');
    L.append({ domain: home, creator: home, kind: 3, type: L.type('Include'), user_in: L.type('Private'), user_out: L.type('ApiKey') });
    L.home = home;
    return L;
  }

  return { sha256, KINDS, TYPES, SETTINGS, PREFIXES, ZERO, createLedger, genesis, tokenize, read, canonical, display, publish, reader, suggestHashtag };
})();
if (typeof module !== 'undefined') module.exports = Mench;
