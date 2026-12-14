// Names that follow a rename (Shervin, 14 December 2026, 1:44 am: "every time a handle or a hashtag is changed ... update
// ... to reflect the new handle or hashtag ... On chain, all the user and post references would use hashtag ID and @ ID
// ... Changing the handle text or the hashtag text would not change the ID ... This process needs to happen every time an
// edit happens across the board ... Go through all the posts right now and make sure all the user and handle, user and
// post references are reflecting live handles.")
//
// How a reference is kept. A post written through the engine (publish.js) stores each reference as an id, @123 or #456,
// in its body on the chain and in mench.posts, and the name is put back whenever the post is shown: a rename needs nothing
// there. The cache tables follow a rename in the same transaction (mench.project writes the new handle or hashtag into
// mench.users or mench.posts). What does not follow by itself is a name kept as text:
//   - a post written by other code, or brought in from the earlier platform, that names a user or a post by its name;
//   - a user's description (bio), where names are kept as written, since everything that shows a description shows it
//     as it is.
// This module finds those and writes them again, as a new version of the post or the user (the old one is voided,
// nothing is edited in place):
//   - in a post, a name becomes the id of the user or post it stood for, as the engine would have written it. Only where
//     the post holds a link to that user or post: a name with no link is not a reference on the ledger (an Instagram
//     handle in a guest's words, "@media screen" in CSS) and stays as it was written;
//   - in a description, a name becomes the name its user or post goes by now (a name that differs only in capitals is left:
//     it still leads there).
// Which user or post a name stood for: in a post, the one it links to that ever went by that name; in a description, the
// one that held that name when the description was written (every chain of a user or a post is still on the ledger under
// the name it had then). A name nobody held then is left alone.
'use strict';
const Mench = require('./engine/mench.js');
const USER = 12274, POST = 12273, N = Number;
const ANY_NAMED = `(^|[[:space:](\\[{"'])[-+!?:;.,|=_~^*]?[@#][0-9]*[A-Za-z]`;          // a reference by name, as SQL finds it first (the engine's tokenizer decides)
const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A text's references by name, rewritten: `to(sign, name)` returns what to write instead, or null to keep it. Lines in a
// code block or a code span stay as written, as the engine leaves them.
function rewrite(text, to) {
  const src = String(text || '');
  if (src.includes('\r')) return { text: src, changed: 0 };                                     // the tokenizer drops it: such a text is left alone
  let changed = 0;
  const out = Mench.tokenize(src).map(ln => ln.code ? ln.raw : ln.segs.map(s => {
    if (!s.ref) return s.text;
    if (/^\d+$/.test(s.name)) return s.prefix + s.sign + s.name;
    const now = to(s.sign, s.name);
    if (now === null || now === undefined || now === s.name) return s.prefix + s.sign + s.name;
    changed++; return s.prefix + s.sign + now;
  }).join(''));
  return { text: out.join('\n'), changed };
}
const namesIn = text => Mench.tokenize(String(text || '')).flatMap(ln => ln.code ? [] : ln.segs.filter(s => s.ref && !/^\d+$/.test(s.name)).map(s => s.sign + s.name.toLowerCase()));

module.exports = function refnames({ q, pool, log = () => {} }) {
  // Who held each of these names, and when: [{ t, from, to }] for each '@name' or '#name' (lower case). A user or post
  // holds a name from the chain that wrote it under that name to the next chain that wrote it under another.
  async function holders(keys) {
    const out = new Map();
    for (const sign of ['@', '#']) {
      const mine = [...new Set(keys.filter(k => k[0] === sign))];
      if (!mine.length) continue;
      const type = sign === '@' ? USER : POST, col = sign === '@' ? 'user_in' : 'post_in';
      // (the same expression as the index chains_old_name, so the lookup is by index)
      const hit = await q(`SELECT DISTINCT coalesce(c.${col}, c.id) AS t FROM mench.chains c WHERE c.type = $2 AND c.type IN (12273, 12274)
        AND lower(left(split_part(c.value, E'\\n', 1), 130)) = ANY($1)`, [mine, type]);
      const ts = hit.map(r => N(r.t));
      if (!ts.length) continue;
      const rows = await q(`SELECT coalesce(c.${col}, c.id) AS t, c.id, lower(substr(split_part(left(c.value, 200), E'\\n', 1), 2)) AS n FROM mench.chains c
        WHERE c.type = $2 AND (c.${col} = ANY($1::bigint[]) OR c.id = ANY($1::bigint[])) AND c.user_out IS NULL AND c.post_out IS NULL AND (c.value LIKE '@%' OR c.value LIKE '#%') ORDER BY c.id`, [ts, type]);
      const by = new Map();
      for (const r of rows) { const t = N(r.t); if (!by.has(t)) by.set(t, []); by.get(t).push({ id: N(r.id), n: r.n }); }
      for (const [t, list] of by) list.forEach((c, i) => {
        const key = sign + c.n, next = list.slice(i + 1).find(x => x.n !== c.n);
        if (i && list[i - 1].n === c.n) return;                                                  // the same name written again: one stretch
        if (!out.has(key)) out.set(key, []);
        out.get(key).push({ t, from: c.id, to: next ? next.id : Infinity });
      });
    }
    return out;
  }
  const holderAt = (held, sign, name, at) => { const h = (held.get(sign + String(name).toLowerCase()) || []).find(x => x.from <= at && at < x.to); return h ? h.t : 0; };

  // What would be written, for the texts that name by text (`names`: only these names, or every one): nothing is written here
  async function plan(names = null) {
    const only = names && names.length ? `(^|[[:space:](\\[{"'])[-+!?:;.,|=_~^*]?(${names.map(k => esc(k[0]) + esc(k.slice(1))).join('|')})([^A-Za-z0-9]|$)` : null;
    const posts = await q(`SELECT id, version, hashtag, body FROM mench.posts WHERE body ~ $1 ${only ? 'AND body ~* $2' : ''}`, only ? [ANY_NAMED, only] : [ANY_NAMED]);
    const bios = await q(`SELECT id, version, handle, name, cover, bio FROM mench.users WHERE bio ~ $1 ${only ? 'AND bio ~* $2' : ''}`, only ? [ANY_NAMED, only] : [ANY_NAMED]);
    const want = names && names.length ? new Set(names.map(k => k.toLowerCase())) : null;
    const keys = [...new Set([...posts.map(p => p.body), ...bios.map(u => u.bio)].flatMap(namesIn))].filter(k => !want || want.has(k));
    const held = await holders(keys);
    const ts = { '@': new Set(), '#': new Set() };
    for (const [key, list] of held) for (const h of list) ts[key[0]].add(h.t);
    const nowU = new Map(ts['@'].size ? (await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[...ts['@']]])).map(r => [N(r.id), r.handle]) : []);
    const nowP = new Map(ts['#'].size ? (await q(`SELECT id, hashtag FROM mench.posts WHERE id = ANY($1::bigint[])`, [[...ts['#']]])).map(r => [N(r.id), r.hashtag]) : []);
    const current = (sign, t) => (sign === '@' ? nowU : nowP).get(t);
    // a post's links to the users and posts it named by text, which say the name was a reference
    const linked = new Set();
    if (posts.length) for (const r of await q(`SELECT post_in, user_in, post_out FROM mench.links WHERE post_in = ANY($1::bigint[]) AND (user_in = ANY($2::bigint[]) OR post_out = ANY($3::bigint[]))`,
      [posts.map(p => p.id), [...ts['@']], [...ts['#']]])) linked.add(N(r.post_in) + (r.user_in ? '@' + N(r.user_in) : '#' + N(r.post_out)));
    const out = { posts: [], bios: [], unlinked: 0, nobody: 0, gone: 0 };
    for (const p of posts) {
      const at = N(p.version);
      // In a post the link says which: the one user or post it links to that ever went by this name. (Not who held the name
      // when the post was written: a tree brought in from the earlier platform was written top down, its post before the
      // posts it names.)
      const r = rewrite(p.body, (sign, name) => {
        if (want && !want.has(sign + name.toLowerCase())) return null;
        const ever = [...new Set((held.get(sign + name.toLowerCase()) || []).map(h => h.t))];
        if (!ever.length) { out.nobody++; return null; }
        const mine = ever.filter(t => linked.has(N(p.id) + sign + t));
        if (mine.length !== 1) { out.unlinked++; return null; }
        if (!current(sign, mine[0])) { out.gone++; return null; }
        return String(mine[0]);                                                                 // the id, as the engine writes it
      });
      if (r.changed) out.posts.push({ id: N(p.id), version: at, hashtag: p.hashtag, was: p.body, body: r.text, changed: r.changed });
    }
    for (const u of bios) {
      const at = N(u.version);
      const r = rewrite(u.bio, (sign, name) => {
        if (want && !want.has(sign + name.toLowerCase())) return null;
        const t = holderAt(held, sign, name, at);
        if (!t) { out.nobody++; return null; }
        const now = current(sign, t);
        if (!now) { out.gone++; return null; }
        if (now.toLowerCase() === name.toLowerCase()) return null;                             // the same name in other letters still leads there: left as written
        return now;                                                                             // the name it goes by now
      });
      if (r.changed) out.bios.push({ id: N(u.id), version: at, handle: u.handle, name: u.name, cover: u.cover, was: u.bio, bio: r.text, changed: r.changed });
    }
    return out;
  }

  // Write what `plan` found, as `by`, in batches under the ledger's lock. A text that changed meanwhile is left for the next run.
  async function write(found, { domain, by }) {
    let posts = 0, bios = 0;
    const all = [...found.posts.map(x => ({ ...x, kind: 'post' })), ...found.bios.map(x => ({ ...x, kind: 'bio' }))];
    for (let i = 0; i < all.length; i += 100) {
      const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(64167)');
        for (const x of all.slice(i, i + 100)) {
          if (x.kind === 'post') {
            const [p] = await run(`SELECT version, hashtag, body FROM mench.posts WHERE id = $1`, [x.id]);
            if (!p || N(p.version) !== x.version || p.body !== x.was) continue;
            await run(`SELECT mench.append($1, $2, $3, p_post_in => $4, p_voids => $5, p_value => $6)`, [domain, by, POST, x.id, x.version, '#' + p.hashtag + '\n' + x.body]);
            posts++;
          } else {
            const [u] = await run(`SELECT version, handle, name, cover, bio FROM mench.users WHERE id = $1`, [x.id]);
            if (!u || N(u.version) !== x.version || u.bio !== x.was) continue;
            await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_voids => $5, p_value => $6)`, [domain, by, USER, x.id, x.version, '@' + u.handle + '\n' + (u.cover || '') + '\n' + (u.name || '') + (x.bio ? '\n' + x.bio : '')]);
            bios++;
          }
        }
        await client.query('COMMIT');
      } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    }
    return { posts, bios };
  }

  // Every post and description, once: what would be written, and, under `most` texts, written. More than `most` is
  // written by nobody: the counts are said and a person decides.
  async function sweep({ domain, by, most = 5000, dry = false }) {
    const t0 = Date.now(), found = await plan(), n = found.posts.length + found.bios.length;
    const said = 'posts naming a user or a post by text that it links to: ' + found.posts.length + '; descriptions naming one by a name it no longer goes by: ' + found.bios.length
      + '; names left as written: ' + found.unlinked + ' in posts with no link to what they name, ' + found.nobody + ' that nobody held when written, ' + found.gone + ' of a user or post since removed';
    if (dry || n > most) { log('[refs] ' + (n > most ? 'NOT written, more than ' + most + ': ' : 'would write: ') + said + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); return { ...found, written: null }; }
    const w = n ? await write(found, { domain, by }) : { posts: 0, bios: 0 };
    log('[refs] ' + said + '. Written as member ' + by + ': ' + w.posts + ' posts, ' + w.bios + ' descriptions (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
    return { ...found, written: w };
  }

  // The renames since `last`: a new version of a user or a post written under another name than the version it voids
  async function renames(last, upto) {
    return (await q(`SELECT c.id, c.domain, c.creator, c.type, split_part(left(c.value, 200), E'\\n', 1) AS now, split_part(left(v.value, 200), E'\\n', 1) AS was
      FROM mench.chains c JOIN mench.chains v ON v.id = c.voids
      WHERE c.id > $1 AND c.id <= $2 AND c.type IN (12273, 12274) AND c.voids IS NOT NULL AND c.user_out IS NULL AND c.post_out IS NULL
        AND split_part(left(c.value, 200), E'\\n', 1) <> split_part(left(v.value, 200), E'\\n', 1) ORDER BY c.id`, [last, upto]))
      .filter(r => /^[@#][A-Za-z0-9]/.test(r.was) && r.was[0] === r.now[0] && r.was.toLowerCase() !== r.now.toLowerCase()).map(r => ({ id: N(r.id), domain: N(r.domain), by: N(r.creator), was: r.was, now: r.now }));
  }
  // After a rename, the texts that named the old name are written again, as whoever renamed (it follows from their edit)
  async function follow(list) {
    let posts = 0, bios = 0;
    for (const r of list) {
      const found = await plan([r.was.toLowerCase()]);
      if (!found.posts.length && !found.bios.length) continue;
      const w = await write(found, { domain: r.domain, by: r.by });
      posts += w.posts; bios += w.bios;
      log('[refs] ' + r.was + ' is ' + r.now + ' now: ' + w.posts + ' posts and ' + w.bios + ' descriptions that named it by text written again, as member ' + r.by);
    }
    return { posts, bios };
  }
  return { rewrite, namesIn, holders, plan, write, sweep, renames, follow };
};
