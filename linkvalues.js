// Mass Edit Links (Shervin, 14 December 2026, 4:20 pm): "When I go on a certain user and that user is referenced in many
// posts, as long as I'm the admin of that user and also the admin of the posts, I should be given an option to mass edit
// ... that would open up a modal of that user and all the posts that that user has been explicitly referenced in. A text
// field with their value showing would allow me to quickly edit those values in one go and then save them all."
//
// A link from a post to a user carries a value only when the post names the user at the start of a line: the rest of that
// line is the value ("@FixedPayoutCAD 90"). A value is changed where it is written, in the post's words, so saving here is
// an edit of each post, by the member, through the same publishing as the Post Editor: the line keeps its reference and
// takes the new value, and nothing else in the post changes. A post whose edit would change anything but those values is
// left as it was and named, with the reason.
//
// Who: the member may change the user (an administrator, the user itself, the maker of a workspace: the User Editor's rule)
// and may change the post (its author, an administrator, a task's admins: the Post Editor's rule, asked again by
// publishing). A limited post is listed only for a reader who may open it.
'use strict';
const Sx = require('./say');
const Mench = require('./engine/mench.js');

const MOST = 200;                                            // posts listed at once; the next ones a press away
const SAVE_MOST = 200;                                       // posts changed by one save
const VALUE_MOST = 4000;

// A value as one line: what a line can hold
const clean = v => String(v ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim().slice(0, VALUE_MOST);

// The lines of a post's words that give this user a value, in order: the k-th is the one a change names. A reference to it
// anywhere else (inside a sentence) gives no value and is counted as `inline`. `typed(sign, prefix)` says whether the
// ledger has a type for a reference written that way; one it has none for is words. `names`: its line names another user
// or post after it, which a new value would take away, so it is not changed here.
function valueLines(text, handle, typed) {
  const want = String(handle).toLowerCase(), lines = [];
  let inline = 0;
  Mench.tokenize(String(text)).forEach((ln, at) => {
    if (ln.code) return;
    const real = s => !!s.ref && typed(s.sign, s.prefix);
    const first = ln.segs.findIndex(real);
    if (first < 0) return;
    const structural = ln.segs.slice(0, first).every(s => !s.ref && !(s.text || '').trim());
    ln.segs.forEach((s, i) => {
      if (!real(s) || s.sign !== '@' || s.name.toLowerCase() !== want) return;
      if (!structural || i !== first) { inline++; return; }
      const cut = s.start + s.prefix.length + 1 + s.name.length;
      lines.push({ line: at, prefix: s.prefix, head: ln.raw.slice(0, cut), value: ln.raw.slice(cut).trim(), names: ln.segs.slice(i + 1).some(real) });
    });
  });
  return { lines, inline };
}

// The words with new values on the lines named: { text, changed }, or { stale } when a line no longer says what the change
// was made against, or { names } when the line names more than this user.
function rewrite(text, handle, typed, edits) {
  const { lines } = valueLines(text, handle, typed), rows = String(text).replace(/\r/g, '').split('\n');
  let changed = 0;
  for (const e of edits) {
    const at = lines[e.k];
    if (!at || at.value !== clean(e.was)) return { stale: true };
    const value = clean(e.value);
    if (value === at.value) continue;
    if (at.names) return { names: true };
    rows[at.line] = at.head + (value ? ' ' + value : '');
    changed++;
  }
  return { text: rows.join('\n'), changed };
}

module.exports = ({ pool, q, pub, Refuse, source, read, named, lookup, TITLE_PLAIN, owns = async () => false, adminOf = async () => false, GRANT, log = () => {} }) => {
  const N = Number, { Say } = pub;
  const typing = async () => {
    const t = await pub.types(q);
    return { typed: (sign, prefix) => !!t.ref[sign] && t.ref[sign].has(prefix), at: [...t.ref['@'].values()].map(x => x.id) };
  };
  const findUser = async handle => {
    const h = String(handle ?? '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9]{1,55}$/.test(h)) return null;
    const [u] = await q(`SELECT id, handle, name, cover FROM mench.users WHERE lower(handle) = lower($1)`, [h]);
    return u || null;
  };
  // the User Editor's rule: an administrator, the user itself, or the maker of a workspace
  const mayUser = async (me, u) => !!me && (!!me.admin || me.id === N(u.id) || !!(await owns(me, u).catch(() => false)));
  // the posts that reference it that this member may change, as SQL: an administrator any; anyone else their own and those
  // that name them with _@ (a task's admins, asked again for each). $1 the user, $2 the reference types, $3 administrator,
  // $4 the member, $5 the _@ type
  const MINE = `($3 OR p.creator = $4 OR EXISTS (SELECT 1 FROM mench.links g WHERE g.post_in = p.id AND g.type = $5 AND g.user_in = $4 AND g.user_out IS NULL AND g.post_out IS NULL))`;
  const REFS = `SELECT l.post_in FROM mench.links l WHERE l.user_in = $1 AND l.type = ANY($2) AND l.user_out IS NULL AND l.post_out IS NULL`;

  // Whether the dropdown offers it on this user's page: the member may change the user and at least one post references it
  // that they may change.
  async function any(me, u) {
    if (!me || me.viaKey) return false;
    const { at } = await typing();
    const [r] = await q(`SELECT EXISTS (SELECT 1 FROM mench.posts p WHERE p.id IN (${REFS}) AND ${MINE}) AS yes`, [N(u.id), at, !!me.admin, me.id, GRANT]);
    return !!(r && r.yes) && await mayUser(me, u);
  }

  // The window: the user, and each post that references it, newest first, with the value of every line that gives it one.
  async function list(site, me, handle, before) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const u = await findUser(handle);
    if (!u) return null;
    if (!(await mayUser(me, u))) throw new Refuse(Sx('SayOnlyAnAdministratorOfChangesTheValuesOfItsLi6ft6', "Only an administrator of @{} changes the values of its links", u.handle));
    const { typed, at } = await typing();
    const cut = /^\d{1,18}$/.test(String(before || '')) ? ` AND p.id < ${N(before)}` : '';
    const rows = await q(`SELECT p.id, p.hashtag, p.body, p.creator, ${TITLE_PLAIN('p.body')} AS title FROM mench.posts p
      WHERE p.id IN (${REFS}) AND ${MINE}${cut} ORDER BY p.id DESC LIMIT ${MOST + 1}`, [N(u.id), at, !!me.admin, me.id, GRANT]);
    const more = rows.length > MOST ? String(rows[MOST - 1].id) : null, page = rows.slice(0, MOST);
    // a post this member did not write and is not an administrator of is theirs to change only as a task's admin
    const keep = [];
    for (const p of page) if (me.admin || N(p.creator) === me.id || await adminOf(me, p).catch(() => false)) keep.push(p);
    const { bodies, limited } = await read(keep, me);
    const open = keep.filter(p => bodies.get(String(p.id)) !== null && bodies.get(String(p.id)) !== undefined);      // limited and not this reader's to open: not listed
    const names = await lookup([...open.map(p => bodies.get(String(p.id))), ...open.map(p => p.title || '')]);
    const posts = open.map(p => {
      const text = named(bodies.get(String(p.id)), names).replace(/^\n+/, ''), v = valueLines(text, u.handle, typed);
      return { hashtag: p.hashtag, title: named(p.title || '', names).slice(0, 160), limited: limited.has(String(p.id)) || undefined, mine: N(p.creator) === me.id || undefined,
        lines: v.lines.map((l, k) => ({ k, mark: l.prefix + '@', value: l.value, names: l.names || undefined })), inline: v.inline || undefined };
    });
    const out = { ok: true, user: { handle: u.handle, name: u.name || '', cover: u.cover || '' }, posts, more, most: SAVE_MOST };
    if (!cut) {
      const [all] = await q(`SELECT count(DISTINCT l.post_in) AS n FROM mench.links l WHERE l.user_in = $1 AND l.type = ANY($2) AND l.user_out IS NULL AND l.post_out IS NULL`, [N(u.id), at]);
      out.total = N(all.n);                                    // every post that references it, whoever may change it
    }
    return out;
  }

  // Saving: { changes: [{ post, k, was, value }] }. Each post is edited once, with all of its changes, as the member.
  async function save(site, me, handle, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const u = await findUser(handle);
    if (!u) throw new Say(Sx('SayNoLongerExists75oh', "@{} no longer exists", String(handle || '').replace(/^@/, '')));
    if (!(await mayUser(me, u))) throw new Refuse(Sx('SayOnlyAnAdministratorOfChangesTheValuesOfItsLi6ft6', "Only an administrator of @{} changes the values of its links", u.handle));
    const { typed } = await typing();
    const byPost = new Map();
    for (const c of Array.isArray(body && body.changes) ? body.changes : []) {
      const tag = String((c && c.post) ?? '').replace(/^#/, ''), k = N(c && c.k);
      if (!/^[A-Za-z0-9]{1,55}$/.test(tag) || !Number.isInteger(k) || k < 0 || k > 999) continue;
      const value = clean(c.value);
      // a value is words: one that names a user or a post would add a link, which is the Post Editor's to do
      if (Mench.tokenize(' ' + value)[0].segs.some(s => s.ref && typed(s.sign, s.prefix))) throw new Say(Sx('SayAValueHereCannotNameASourceOrANoteChangeThat5u07', "A value here cannot name a source or a note: \"{}\". Change that line in the Note Editor", value.slice(0, 80)));
      const key = tag.toLowerCase();
      if (!byPost.has(key)) byPost.set(key, { tag, edits: new Map() });
      byPost.get(key).edits.set(k, { k, was: String(c.was ?? ''), value });
    }
    if (!byPost.size) throw new Say(Sx('SayNothingWasChanged', "Nothing was changed"));
    if (byPost.size > SAVE_MOST) throw new Say(Sx('SayThatIsMoreThanAtOnceDoItInParts3e9s', "That is more than {} at once. Do it in parts", SAVE_MOST));
    const out = { ok: true, done: 0, values: 0, same: 0, chains: 0, skipped: [] };
    const skip = (tag, why) => out.skipped.push({ post: tag, why });
    const differ = Sx('SayItsTextAndItsLinksDifferOpenItInTheNoteEdito85e1', "Its text and its links differ. Open it in the Note Editor");
    const mine = x => x.sign === '@' && String(x.name).toLowerCase() === u.handle.toLowerCase();
    for (const { tag, edits } of byPost.values()) {
      try {
        const s = await source(site, tag, me);                // its author, an administrator or a task's admin, who may open it
        if (!s) { skip(tag, Sx('SayNotYoursToChange', "Not yours to change")); continue; }
        const r = rewrite(s.text, u.handle, typed, [...edits.values()]);
        if (r.stale) { skip(tag, Sx('SayItChangedSinceThisWindowOpenedOpenItAgain6bo0', "It changed since this window opened. Open it again")); continue; }
        if (r.names) { skip(tag, Sx('SayItsLineNamesMoreThanChangeItInTheNoteEditor3uet', "Its line names more than @{}. Change it in the Note Editor", u.handle)); continue; }
        if (!r.changed) { out.same++; continue; }
        // the edit may change these values and nothing else: as many of its links taken away as written again, all of them this user's
        const pv = await pub.preview(q, r.text, me, String(s.id)), fresh = pv.refs.filter(x => x.state === 'new');
        const was = pv.problems.length ? await pub.preview(q, s.text, me, String(s.id)) : null;      // a word that is no reference was there before: it is not this change's
        if (!pv.editing || pv.language || (pv.problems.length && (!was || was.problems.join('\n') !== pv.problems.join('\n')))
          || pv.removes.length !== r.changed || fresh.length !== r.changed || !pv.removes.every(mine) || !fresh.every(mine)) { skip(tag, differ); continue; }
        const w = await pub.publish(pool, q, { site, me, text: r.text, edit: String(s.id) });
        out.done++; out.values += r.changed; out.chains += w.chains || 0;
      } catch (e) {
        if (!(e instanceof Say)) throw e;
        skip(tag, e.message);
      }
    }
    log('member ' + me.id + ' changed ' + out.values + ' values of @' + u.handle + ' in ' + out.done + ' posts (' + out.chains + ' chains), ' + out.skipped.length + ' left as they were');
    return out;
  }

  return { any, list, save, MOST, SAVE_MOST };
};
Object.assign(module.exports, { valueLines, rewrite, clean, MOST, SAVE_MOST });
