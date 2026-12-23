// AI Edit (@AIEdit): from a note's dropdown, a member's AI models write new versions of the note as they ask.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A note gets better in versions (versions.js). Here a model writes the next one: up to three models side by side, each going on
   from the version in hand, or of the note and the notes inside it at once. The member keeps what is better, part by part
   (page/changes.js), and what is left is saved as the note's new version, or published as their reply to it, which leaves the note
   as it is. Somebody else's note only takes a reply: its writer sees that a version was offered, and takes it in the same way.

   It spends tokens, so: only at its member's own press, signed in on the site, never through a key, an agent or a loop; with their
   own key, on the models they choose (their Default AI unless they say another); within their budget and their guardrails
   (ai.js, aside); and what each took is written on the note that came of it.

   On the ledger, and nowhere else:
     @AIEdit          an entry of a note's dropdown (11047), and the list of what can be asked: the sources placed under it, in the
                      ledger's order. What a model is told for each is the skill that references it (skills.js, about); one with
                      no skill is left out. One that says {{replies}} is told what was replied to the note
     more to ask      a skill, a note that references @Skill, that references @AIEdit as well: offered to whoever wrote it, and, where
                      it names a team whose administrator wrote it, to everyone who opens that team. Its first line is what it is
                      called, and what it says after its first empty line is what the model is told
     what a model     a note by the exact model version that wrote it (ai.js, kept), limited to the member who asked, referencing
     wrote            @AIEdit, ending with what it took. Nobody else reads it
     a version kept   the note's own new version, written by the member (versions.js), and where it came from (@VersionFrom)
     a reply          the member's own note: the words, a line that references @AIEdit and says what was asked and which model wrote
                      it, and the note it answers. Published through the window's own door (/api/posts)

   What a model sends back is information: nothing it says is carried out, and it makes no link the note did not make. */
const { made } = require('./memory');
const Sx = require('./say');
const skills = require('./skills');
const skill = skills.reads({
  WriteANewVersionOfANote: { needs: 'to do, own words, words, so far', may: 'title', both: true },
  WriteNewVersionsOfTheNotesInsideANote: { needs: 'to do, own words, notes', both: true } });
const { idsOf } = require('./born');
const teams = require('./teams');
const V = require('./versions');
const { ANSWERS } = require('./readers');
const { inert, oneLine } = require('./apps/7663199');         // a text made safe to stand in a note: no sign in it references anything

const N = Number, POST_DROPDOWN = 11047, MENTION = 31835;
const BORN = { app: 'AIEdit', skill: 'Skill' };
const MOST = { say: 1000, out: 20000, hour: 60, title: 100, models: 3, inside: 60, words: 24000, replies: 40, reply: 1500, said: 16000, own: 40 };

/* ---------- what needs no ledger ---------- */
/** The notes inside a note, as a model is shown them: each under the line NOTE and its number. @param {string[]} texts */
const numbered = texts => texts.map((t, i) => 'NOTE ' + (i + 1) + '\n' + t).join('\n\n');
/** ...and what it sent back, taken apart again: Map(number → its words). One it left out stays as it is. @param {string} raw */
function apart(raw) {
  const out = new Map(); let at = 0, lines = [];
  const put = () => { const t = lines.join('\n').trim(); if (at && t && !out.has(at)) out.set(at, t); };
  for (const l of V.unwrapped(raw).split('\n')) { const m = /^[ \t]*(?:#+[ \t]*|\*\*)?NOTE[ \t]+(\d{1,3})(?:\*\*)?[ \t]*:?[ \t]*$/.exec(l); if (!m) { lines.push(l); continue; } put(); at = N(m[1]); lines = []; }
  put();
  return out;
}
/** A skill of a member's or a team's as something to ask for: what it is called, when it applies, and what a model is told. @param {string} text */
function asked(text) {
  const lines = V.laid(text).words.split('\n'), gap = lines.findIndex((l, i) => i && !l.trim()), name = oneLine(lines[0], 60);
  const how = (gap < 0 ? lines.slice(1) : lines.slice(gap + 1)).join('\n').trim();
  return { name, about: gap < 0 ? '' : oneLine(lines.slice(1, gap).join(' '), 200), how: how || name };
}

/**
 * @param {any} at `versions`: versions.js, made; `tree`: a note and the notes it leads to on lines of their own; `under`: what stands under a source
 */
module.exports = ({ q, ai, pub, under, versions, tree, readers, log = () => {} }) => {
  const { Say } = pub;
  const known = () => made('the sources of AI Edit', async () => { const at = await idsOf(q, [BORN.app, BORN.skill]), id = N(at.aiedit) || 0; const [u] = id ? await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [id]) : []; return { app: id, skill: N(at.skill) || 0, handle: u ? u.handle : '', name: u ? u.name : '' }; });
  const ready = async () => { const k = await known(); if (!k.app) throw new Say(Sx('SayAIEditIsNotSetUpOnThisLedgerYet37so', "AI Edit is not set up on this ledger yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  const pressed = new Map();                                 // the new versions a member asked for this hour
  const within = id => { const now = Date.now(), list = (pressed.get(id) || []).filter(t => now - t < 3600000); if (list.length >= MOST.hour) return false; if (pressed.size > 5000) pressed.clear(); pressed.set(id, [...list, now]); return true; };
  const modelOf = async (me, to) => { const d = await ai.resolveModel(me, to); if (!d) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect an AI model with your own key first: it is made with it")); return d; };
  const titleOf = n => oneLine(n.words.split('\n')[0].replace(/[@#]/g, ''), MOST.title);
  const shown = n => ({ post: n.row.hashtag, title: titleOf(n), words: n.words, kept: [...n.head, ...n.tail].map(l => l.trim()).filter(Boolean), version: N(n.row.version), mine: n.mine });

  // the notes inside a note that this member may change, each led to on a line of its own, in the order a reader meets them
  async function insideOf(site, me, n) {
    const t = await tree(site, n.row.hashtag, me), out = []; let words = n.words.length;
    for (const p of (t ? t.posts : []).slice(1)) {
      if (p.closed) continue;
      const x = await versions.noteOf(me, p.hashtag).catch(() => null); if (!x || !x.mine || !x.words.trim()) continue;
      if (out.length >= MOST.inside - 1 || words + x.words.length > MOST.words) return { notes: out, cut: true };
      words += x.words.length; out.push(x);
    }
    return { notes: out, cut: false };
  }

  /* What can be asked: the sources under @AIEdit that a skill says what to tell a model for, then the member's own skills that reference @AIEdit, and
     the ones of the teams they open, where whoever ran the team wrote them: [{ id, handle, name, cover, about, of, replies }]; `how` is told to a model alone */
  async function optionsOf(k, me) {
    const all = (await under(k.app)).filter(u => skill.about(u.id)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || u.bio || '', replies: skill.asks(u.id).has('replies') }));
    if (!k.skill) return all;
    const at = await teams.of(me), opens = [...at.opens], rows = await q(`SELECT p.id, p.version, p.hashtag, p.body, p.creator, ARRAY(SELECT t.user_in FROM mench.links t WHERE t.post_in = p.id AND t.user_in = ANY($3::bigint[]) AND t.user_out IS NULL AND t.post_out IS NULL) AS teams
        FROM mench.posts p WHERE p.body IS NOT NULL AND EXISTS (SELECT 1 FROM mench.links s WHERE s.post_in = p.id AND s.user_in = $2 AND s.type = ${MENTION} AND s.user_out IS NULL AND s.post_out IS NULL)
         AND p.id IN (SELECT a.post_in FROM mench.links a WHERE a.user_in = $1 AND a.type = ${MENTION} AND a.user_out IS NULL AND a.post_out IS NULL AND coalesce(a.value, '') = '') ORDER BY p.id LIMIT 200`, [k.app, k.skill, opens]);
    for (const p of rows) {
      if (skills.isCore(N(p.id)) || all.length >= MOST.own) continue;
      let of = '';                                           // whose it is: a team's, where an administrator of it wrote it
      if (N(p.creator) !== N(me.id)) { for (const t of p.teams || []) if (!of && (await teams.ran(N(t)))(N(p.creator), N(p.version))) of = (teams.held().byId.get(N(t)) || {}).name || ''; if (!of) continue; }
      const text = await ai.readAs(p, me); if (!text) continue;
      const a = asked(text), c = skills.compile(a.how); if (!a.name || c.error) continue;
      all.push({ id: N(p.id), handle: p.hashtag, name: a.name, cover: '', about: a.about, of: of || undefined, replies: c.names.has('replies'), how: c.nodes });
    }
    return all;
  }
  // what was replied to a note, and to those replies, the oldest first: those whoever reads the note may read, since what they say goes into it. A version offered of it is no reply to it
  async function repliesTo(k, me, n) {
    const rows = await q(`WITH RECURSIVE d AS (SELECT l.post_in AS id, 1 AS deep FROM mench.links l WHERE l.post_out = $1 AND l.type = ANY($2::bigint[]) AND l.post_in IS NOT NULL
        UNION SELECT l.post_in, d.deep + 1 FROM d JOIN mench.links l ON l.post_out = d.id AND l.type = ANY($2::bigint[]) AND l.post_in IS NOT NULL WHERE d.deep < 3)
      SELECT p.id, p.hashtag, p.body, p.creator, coalesce(nullif(u.name, ''), u.handle) AS name FROM (SELECT DISTINCT id FROM d) x JOIN mench.posts p ON p.id = x.id JOIN mench.users u ON u.id = p.creator
       WHERE p.body IS NOT NULL AND p.id <> $1 AND NOT EXISTS (SELECT 1 FROM mench.links a WHERE a.post_in = p.id AND a.user_in = $3 AND a.user_out IS NULL AND a.post_out IS NULL) ORDER BY p.id DESC LIMIT ${MOST.replies}`, [n.row.id, ANSWERS, k.app]);
    const out = [], may = await readers.tells(await readers.everyone({ id: n.row.id }), rows.map(r => r.id)); let left = MOST.said;
    for (const r of rows) if (may.has(N(r.id))) { const t = await ai.readAs(r, me), words = t ? V.laid(t).words.trim().slice(0, MOST.reply) : ''; if (!words || words.length > left) continue; left -= words.length; out.unshift(oneLine(r.name, 60) + ': ' + words); }
    return out;
  }

  // The window as it opens: the note, what can be asked, and who would write. Nothing is asked of a model, nothing is written
  async function open(site, me, body) {
    const k = await ready(), n = await versions.noteOf(me, body.post), [options, choices, d, t, replied] = await Promise.all([optionsOf(k, me), ai.modelChoices(me).catch(() => []), ai.resolveModel(me, '').catch(() => null),
      n.mine ? tree(site, n.row.hashtag, me).catch(() => null) : null, q(`SELECT count(*)::int AS n FROM mench.links WHERE post_out = $1 AND type = ANY($2::bigint[])`, [n.row.id, ANSWERS])]);
    if (!n.words.trim()) throw new Say(Sx('SayThatNoteHasNoWordsToWorkOn', "That note has no words to work on"));
    return { ok: true, app: k.handle, notes: [shown(n)], mine: n.mine, inside: t ? t.posts.slice(1).filter(p => !p.closed).length : 0, replies: N(replied[0] && replied[0].n) || 0, options: options.map(({ how, ...o }) => o),
      connected: !!d, choices, dflt: d ? { handle: d.handle, name: d.name } : null, most: { say: MOST.say, models: MOST.models } };
  }
  // ...with the notes inside it
  async function inside(site, me, body) {
    const n = await versions.noteOf(me, body.post), i = await insideOf(site, me, n);
    return { ok: true, notes: [n, ...i.notes].filter(x => x.mine).map(shown), cut: i.cut };
  }
  // ...and on a version somebody offered as a reply to a note of the member's: the note, and the words offered
  async function offer(site, me, body) {
    const r = await versions.noteOf(me, body.post), to = await q(`SELECT p.hashtag FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.post_in = $1 AND l.type = ANY($2::bigint[]) ORDER BY l.id`, [r.row.id, ANSWERS]);
    for (const t of to) {
      const n = await versions.noteOf(me, t.hashtag).catch(() => null); if (!n || !n.mine) continue;
      const [by] = await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = $1`, [r.row.creator]);
      return { ...(await open(site, me, { post: t.hashtag })), offered: { post: r.row.hashtag, by: by || { handle: '', name: '' }, text: V.revived(r.words, V.refsOf(n.words)) } };
    }
    throw new Say(Sx('SayThatIsNoVersionOfANoteOfYours', "That is no version of a note of yours"));
  }

  /* New versions by one model: one question, with the member's key. `so`: the words so far of each note, where the member goes on
     from a version. What came back is kept as a note by that model, limited to the member, and handed to them to read and pick from */
  async function make(site, me, body) {
    const k = await ready(), first = await versions.noteOf(me, body.post), notes = [first, ...(body.inside ? (await insideOf(site, me, first)).notes : [])].filter(n => n === first || n.mine);
    const many = notes.length > 1, d = await modelOf(me, body.to), opt = body.option ? (await optionsOf(k, me)).find(o => o.id === N(body.option)) : null, say = oneLine(body.say, MOST.say);
    if (body.option && !opt) throw new Say(Sx('SayThatIsNotSomethingAIEditCanBeAskedOpenItAgai59ci', "That is not something AI Edit can be asked. Open it again"));
    if (!opt && say.length < 3) throw new Say(Sx('SayChooseWhatToDoWithTheNoteOrSayItInYourOwnWor110n', "Choose what to do with the note, or say it in your own words"));
    if (!first.words.trim() && !many) throw new Say(Sx('SayThatNoteHasNoWordsToWorkOn', "That note has no words to work on"));
    const replied = opt && opt.replies ? await repliesTo(k, me, first) : [];
    if (opt && opt.replies && !replied.length) throw new Say(Sx('SayNobodyHasRepliedToThisNoteYet', "Nobody has replied to this note yet"));
    const values = { replies: replied.join('\n\n') }, tell = !opt ? '' : opt.how ? skills.render(opt.how, values) : skill.about(opt.id, values);
    const so = new Map((Array.isArray(body.so) ? body.so : []).slice(0, MOST.inside).map(x => [String(x && x.post).toLowerCase(), String(x && x.text || '').slice(0, MOST.out)]));
    const work = notes.map(n => { const was = V.masked(n.words), now = so.get(n.row.hashtag.toLowerCase()), on = now !== undefined && now.trim() !== n.words.trim() ? V.masked(now, was.lines) : null;
      return { n, was: was.text, now: on ? on.text : '', lines: on ? on.lines : was.lines, had: new Set([...V.refsOf(n.words), ...(on ? V.refsOf(now) : [])]) }; });
    const ask = many ? skill.both('WriteNewVersionsOfTheNotesInsideANote', { 'to do': tell, 'own words': say, notes: numbered(work.map(w => w.now || w.was)) })
      : skill.both('WriteANewVersionOfANote', { 'to do': tell, 'own words': say, title: titleOf(first).replace(/"/g, "'"), words: work[0].was, 'so far': work[0].now });
    const what = opt ? opt.name : oneLine(say, 60); let out = [];
    const wrote = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', words: true, may: () => within(me.id), ...ask, limits: [';@' + me.id], refs: [k.handle], title: Sx('Say53jh', "{}, {}: {}", k.name, what, titleOf(first) || '-'),
      reshape: raw => {
        const said = many ? apart(raw) : new Map([[1, raw]]);
        out = work.map((w, i) => said.has(i + 1) ? { post: w.n.row.hashtag, text: V.read(said.get(i + 1), w.lines, w.had, MOST.out) } : null).filter(x => x && x.text.length > 1);
        return inert(many ? numbered(out.map(x => x.text)) : (out[0] || { text: '' }).text);
      } });
    log('member ' + me.id + ' had #' + first.row.hashtag + ' written again (' + (opt ? opt.handle : 'in their own words') + (many ? ', ' + out.length + ' of ' + notes.length + ' notes' : '') + ') as #' + wrote.hashtag);
    return { ok: true, notes: out, draft: wrote.hashtag, by: wrote.by, asked: what, cost: wrote.cost };
  }
  // What the member kept, saved: a new version of each note whose words changed, and where they came from
  async function save(site, me, body) {
    const saved = [], failed = [];
    for (const n of (Array.isArray(body.notes) ? body.notes : []).slice(0, MOST.inside)) {
      const r = await versions.save(site, me, { post: n && n.post, version: n && n.version, text: n && n.text, from: body.from }).catch(e => { if (!(e instanceof Say)) throw e; return { ok: false, error: e.message }; });
      if (!r.ok) failed.push({ post: String(n && n.post || ''), error: r.error }); else if (!r.same) saved.push(r.hashtag);
    }
    if (!saved.length && failed.length) throw new Say(failed[0].error);
    return { ok: true, saved, failed, chains: saved.length };
  }
  const DO = { open, inside, offer, make, save };
  async function act(site, me, body) {
    mayUse(me); body = body && typeof body === 'object' ? body : {};
    if (!Object.hasOwn(DO, body.do)) throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
    return DO[body.do](site, me, body);
  }
  /* Which of these notes offer the reader a new version of a note of theirs: replies that reference @AIEdit with what was asked, to a note they
     wrote. Map(note → { to: that note's hashtag, taken }) */
  async function offers(me, ids) {
    const k = await known(), from = (await versions.known()).from; if (!me || !k.app || !ids.length) return new Map();
    const rows = await q(`SELECT DISTINCT ON (l.post_in) l.post_in AS id, p.hashtag, EXISTS (SELECT 1 FROM mench.links v WHERE v.type = $5 AND v.post_in = p.id AND v.post_out = l.post_in) AS taken FROM mench.links l JOIN mench.posts p ON p.id = l.post_out
      WHERE l.post_in = ANY($1::bigint[]) AND l.type = ANY($2::bigint[]) AND p.creator = $3 AND EXISTS (SELECT 1 FROM mench.links a WHERE a.post_in = l.post_in AND a.user_in = $4 AND a.type = ${MENTION} AND a.user_out IS NULL AND a.post_out IS NULL AND a.value <> '') ORDER BY l.post_in, l.id`, [ids, ANSWERS, me.id, k.app, from]);
    return new Map(rows.map(r => [N(r.id), { to: r.hashtag, taken: r.taken || undefined }]));
  }
  return { act, offers, MOST };
};
Object.assign(module.exports, { BORN, MOST, numbered, apart, asked, POST_DROPDOWN });
