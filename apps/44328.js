// App 44328 on mench.com: Discovery Tree (@tree), as it was named on 15 December 2026. Until then this file was discover.js.
// Walking a tree of posts, one post at a time, and what the ledger keeps of it.
//
// A member who walks a tree leaves the links the ledger has always kept for it, written by the member:
//
//   Start    the member began the tree here        (user_in = member, post_in = post_out = the post they started at)
//   Next     the member went through a post        (user_in = member, post_in = the post, post_out = where they started)
//            what they wrote there, if it asked    value = the answer; a file they sent: user_out = the user that stands for it
//   Skip     the same shape, for a question they passed without answering
//   Choose   the member picked an answer           (user_in = member, post_in = the question, post_out = the post picked)
//
// Going back and answering differently voids the old link and writes the new one: nothing is edited. The sheet of a post
// reads these same links, which is how an author sees who went through and what each answered.
//
// Once or once per start (Shervin, 10 December). A post gone through in one tree counts as gone through in every other
// tree that leads to it: a profile filled in once is not filled in again. A post that references @ViewPerStart counts
// only in the tree it was gone through from, so every new start goes through it again (a cleaning's checklist is done
// at every cleaning). The links are the same either way; only what is read back as done differs.
'use strict';
const Sx = require('../say');
const { pack, unpack } = require('../answers');                 // several answers to one post, kept as one value                                  // what the server says in its own words: each text a user on the ledger

const TYPE = { next: 4228, mention: 31835, start: 4235, went: 4559, skip: 31022, choose: 7712 };
// What a post asks of whoever walks through it: each is a user the post mentions, as the ledger lists them under @PostType.
const ASKS = { 6684: 'single', 7231: 'multi', 6683: 'text', 30350: 'date', 31794: 'number', 42915: 'url', 7637: 'file' };
const PAY = [26560], INVOICE = 43758, REQUIRED = 28239;     // @Ticket takes a payment on the spot, which is not connected; @Required: no passing without an answer
// @PayPalInvoice starts the part of a tree an invoice is made from (apps/43758.js; Shervin, 12 December 2026): it is gone
// through like any post, and the invoice goes out once the member has finished that part
// @TextUpload (Shervin, 13 December 2026, 1:33 pm): "Text Upload can be achieved by selecting both File Upload and Text Answer
// together ... we can completely remove and delete Text Upload." It is off the list of forms; a post that still references it
// asks for what those two ask for together.
const BOTH = { 42994: ['file', 'text'] };
const WRITTEN = ['text', 'date', 'number', 'url'];            // the forms answered in writing
const MARKS = [...Object.keys(ASKS).map(Number), ...Object.keys(BOTH).map(Number), ...PAY, INVOICE, REQUIRED];
const VOID = 44395, N = Number, MOST = 5000;                // the longest written answer

// The marks of many posts at once: id → { input, required, pay }
// (`sign` is the id of @AgreementSign, a form written after this list was: a post that references it asks for a signature, apps/7660434.js)
async function marksOf(q, ids, sign = 0) {
  const out = new Map();
  if (!ids.length) return out;
  for (const r of await q(`SELECT post_in, user_in FROM mench.links WHERE type = $1 AND post_in = ANY($2) AND user_in = ANY($3) AND post_out IS NULL ORDER BY id`, [TYPE.mention, ids, sign ? [...MARKS, sign] : MARKS])) {
    const m = out.get(String(r.post_in)) || { input: null, inputs: [], required: false, pay: false, invoice: false }, u = N(r.user_in);
    // every form the post references is asked, together (Shervin, 13 December, 1:28 pm), in the order the post names them;
    // a post picks one or several, never both: the first of the two it names
    const ask = k => { if (m.inputs.includes(k) || ((k === 'single' || k === 'multi') && m.inputs.some(x => x === 'single' || x === 'multi'))) return; m.inputs.push(k); };
    if (sign && u === N(sign)) { ask('sign'); m.required = true; }      // a signature is never passed
    else if (ASKS[u]) ask(ASKS[u]);
    else if (BOTH[u]) BOTH[u].forEach(ask);
    m.input = m.inputs.includes('sign') ? 'sign' : m.inputs[0] || null;      // (what it asks first, for whoever reads one)
    if (u === REQUIRED) m.required = true;
    if (PAY.includes(u)) m.pay = true;
    if (u === INVOICE) m.invoice = true;
    out.set(String(r.post_in), m);
  }
  return out;
}
const clean = (input, raw) => {
  const v = String(raw ?? '').replace(/\r\n?/g, '\n').trim();
  if (!v) return { v: '' };
  if (v.length > MOST) return { bad: Sx('SayThatAnswerIsTooLongCharactersAtMost8u4c', "That answer is too long: {} characters at most", MOST.toLocaleString()) };
  if (input === 'number' && !/^-?\d{1,15}([.,]\d{1,6})?$/.test(v)) return { bad: Sx('SayThisStepAsksForANumber', "This step asks for a number") };
  if (input === 'date' && !(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2})?$/.test(v) && !isNaN(Date.parse(v.replace(' ', 'T'))))) return { bad: Sx('SayThisStepAsksForADate', "This step asks for a date") };
  if (input === 'url' && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v)) return { bad: Sx('SayThisStepAsksForAWebAddressThatStartsWithHttp2lye', "This step asks for a web address that starts with https://") };
  return { v };
};

const QUIET = /^\u2063[0-9a-f]{32}$/;      // the random value a hidden link carries (see noise in server.js): not an answer
module.exports = ({ pool, q, pub, LIMITS, OPEN, IS_FILE, GRANTED = () => 'false', noise = async () => null, perStart = async () => 0, sign = async () => 0, signature = () => ({ bad: 'x' }) }) => {
  const { Say } = pub;
  class Refuse extends Say {}
  const IS_OPEN = OPEN.replace('$L', '$2');
  const steps = new Map();                                   // 900 steps an hour for one member: a long tree walked twice, and then some
  function mayStep(id, now = Date.now()) {
    const log = (steps.get(id) || []).filter(t => now - t < 3600000);
    if (log.length >= 900) return false;
    if (steps.size > 5000) steps.clear();
    steps.set(id, [...log, now]);
    return true;
  }

  // What this member has already left in the tree that starts at `root`, among the posts `ids`:
  // { started, done: { postId: { value?, file?, skipped?, picks?: [postId] } } }. Their own answers, back to them alone.
  async function mine(me, root, ids) {
    const out = { started: false, done: {} };
    if (!me || !ids.length) return out;
    const rows = await q(`SELECT l.type, l.post_in, l.post_out, l.value, f.handle AS file FROM mench.links l LEFT JOIN mench.users f ON f.id = l.user_out
      WHERE l.user_in = $1 AND l.type = ANY($2) AND l.post_in = ANY($3) AND ((l.type = $4 AND l.post_out = ANY($3)) OR (l.type <> $4 AND l.post_out = $5)) ORDER BY l.id`,
      [me.id, [TYPE.start, TYPE.went, TYPE.skip, TYPE.choose], ids, TYPE.choose, root]);
    const walked = new Set();                                 // gone through from this start
    for (const r of rows) {
      const t = N(r.type), at = String(r.post_in), d = out.done[at] || (out.done[at] = {});
      if (t === TYPE.start) { out.started = true; continue; }
      if (t === TYPE.choose) { (d.picks = d.picks || []).includes(String(r.post_out)) || d.picks.push(String(r.post_out)); continue; }
      walked.add(at);
      d.skipped = t === TYPE.skip;
      const v = String(r.value || '');
      if (v && !QUIET.test(v)) d.value = v; else delete d.value;
      const parts = d.value ? unpack(d.value) : null; if (parts) d.values = parts; else delete d.values;      // several answers kept together (answers.js)
      if (r.file) d.file = r.file; else delete d.file;
    }
    // what was gone through from another start counts here too, for a post that does not reference @ViewPerStart
    // (and a choice made from another start, which the links do not tie to a start, does not count for one that does)
    const rest = ids.map(String).filter(id => !walked.has(id) && id !== String(root));
    if (rest.length) {
      const per = await perStart();
      const again = per ? new Set((await q(`SELECT DISTINCT post_in FROM mench.links WHERE user_in = $1 AND post_in = ANY($2) AND user_out IS NULL AND post_out IS NULL`, [per, rest])).map(r => String(r.post_in))) : new Set();
      for (const id of again) delete out.done[id];
      const once = rest.filter(id => !again.has(id));
      if (once.length) for (const r of await q(`SELECT l.type, l.post_in, l.value, f.handle AS file FROM mench.links l LEFT JOIN mench.users f ON f.id = l.user_out
          WHERE l.user_in = $1 AND l.type = ANY($2) AND l.post_in = ANY($3) AND l.post_out <> $4 ORDER BY l.id`, [me.id, [TYPE.went, TYPE.skip], once, root])) {
        const at = String(r.post_in), d = out.done[at] || (out.done[at] = {});
        d.skipped = N(r.type) === TYPE.skip; d.elsewhere = true;
        const v = String(r.value || '');
        if (v && !QUIET.test(v)) d.value = v; else delete d.value;
        if (r.file) d.file = r.file; else delete d.file;
      }
    }
    if (out.started && !out.done[String(root)]) out.done[String(root)] = {};
    return out;
  }

  // One step forward: the member went through `post` in the tree they started at `root`.
  //   picks   the posts picked, by hashtag, where the post is a choice
  //   value   what was written, where it asks for words, a number, a date or an address
  //   file    the handle of the user that stands for a file the member sent, where it asks for one
  //   value, drawn, agree   a signature, where it asks for one: the full name, the strokes of a drawn one, and the terms agreed to
  async function step(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!mayStep(me.id)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    const tag = s => String(s || '').replace(/^#/, '').toLowerCase();
    const client = await pool.connect();
    const run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const posts = await run(`SELECT p.id, p.hashtag, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.posts p WHERE lower(p.hashtag) = ANY($1)`, [[...new Set([tag(body.root), tag(body.post)])], LIMITS]);
      const root = posts.find(p => p.hashtag.toLowerCase() === tag(body.root)), post = posts.find(p => p.hashtag.toLowerCase() === tag(body.post));
      if (!root || !post) throw new Say(Sx('SayThatPostNoLongerExists', "That post no longer exists"));
      for (const p of [root, post]) if (!p.open && !p.granted && N(p.creator) !== me.id && !me.admin) throw new Refuse(Sx('SayThatPostIsNotOpenToYou', "That post is not open to you"));
      const isRoot = String(root.id) === String(post.id);
      if (!isRoot && !(await run(`WITH RECURSIVE t(id) AS (SELECT $1::bigint UNION SELECT l.post_out FROM t JOIN mench.links l ON l.post_in = t.id AND l.type = $2 AND l.post_out IS NOT NULL) SELECT 1 FROM t WHERE t.id = $3 LIMIT 1`, [root.id, TYPE.next, post.id])).length) throw new Say(Sx('SayThatPostIsNotPartOfThisTree', "That post is not part of this tree"));
      const m = (await marksOf(run, [String(post.id)], await sign())).get(String(post.id)) || { input: null, required: false, pay: false };
      if (m.pay) throw new Say(Sx('SayThisStepTakesAPaymentAndPaymentsAreNotConnec4qvl', "This step takes a payment, and payments are not connected yet"));
      const kids = await run(`SELECT p.id, p.hashtag, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.links l JOIN mench.posts p ON p.id = l.post_out WHERE l.type = $3 AND l.post_in = $1 AND l.user_in IS NULL AND l.user_out IS NULL`, [post.id, LIMITS, TYPE.next]);
      const open = kids.filter(k => k.open || k.granted || N(k.creator) === me.id || me.admin);
      let chains = 0;
      const add = async (type, c) => { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_post_in => $6, p_post_out => $7, p_value => $8)`, [site.id, me.id, type, me.id, c.user_out ?? null, c.post_in, c.post_out, c.value || await noise(type)]); chains++; };
      const gone = async ids => { for (const id of ids) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, id]); chains++; } };

      // what was answered. A post asks for whatever forms it references, all together: what it picks among, the file it is
      // sent, and each thing it is answered in writing. One written answer is kept as its words; several, as one value with
      // a part for each (answers.js). Where it asks for several, they are given together or not at all.
      const kinds = m.inputs && m.inputs.length ? m.inputs : m.input ? [m.input] : [], many = kinds.length > 1;
      const pickKind = kinds.find(k => k === 'single' || k === 'multi') || null, choice = !!pickKind, written = kinds.filter(k => WRITTEN.includes(k)), asksFile = kinds.includes('file'), asksSign = kinds.includes('sign');
      let picks = [], value = '', file = null; const parts = {}, missing = [];
      if (choice && open.length) {
        const want = [...new Set((Array.isArray(body.picks) ? body.picks : []).slice(0, 200).map(tag))];
        picks = open.filter(k => want.includes(k.hashtag.toLowerCase()));
        if (picks.length !== want.length) throw new Say(Sx('SayOneOfThoseAnswersIsNoLongerThereOpenTheTreeA7t3w', "One of those answers is no longer there. Open the tree again"));
        if (pickKind === 'single' && picks.length !== 1) { if (!many || picks.length > 1) throw new Say(Sx('SayPickOneToGoOn', "Pick one to go on")); missing.push(Sx('SayAChoice9jyv', "a choice")); }
        if (pickKind === 'multi' && !picks.length) { if (!many && m.required) throw new Say(Sx('SayPickAtLeastOneToGoOn', "Pick at least one to go on")); if (many) missing.push(Sx('SayAChoice9jyv', "a choice")); }
      }
      if (asksFile) {
        const h = String(body.file || '').replace(/^@/, '');
        if (h) { [file] = await run(`SELECT u.id FROM mench.users u WHERE lower(u.handle) = lower($1) AND ${IS_FILE('u')}`, [h]); if (!file) throw new Say(Sx('SayThatFileIsNotOnTheLedgerSendItAgain104a', "That file is not on the ledger. Send it again")); }
        else if (!many && m.required) throw new Say(Sx('SayThisStepAsksForAPhotoOrAVideo', "This step asks for a photo or a video"));
        else if (many) missing.push(Sx('SayAPhotoOrAVideo5d0s', "a photo or a video"));
      }
      if (asksSign) {                                       // a signature: the full name, the drawing where there is one, and the terms agreed to (apps/7660434.js)
        if (me.viaKey || me.viaLoop) throw new Refuse(Sx('SayASignatureIsGivenByTheMemberSignedInOnTheSit3rle', "A signature is given by the member, signed in on the site"));
        const c = signature(body);
        if (c.bad) throw new Say(c.bad);
        parts.sign = c.v;
      }
      for (const k of written) {
        const c = clean(k, many ? (body.values && typeof body.values === 'object' ? body.values[k] : '') : body.value);
        if (c.bad) throw new Say(c.bad);
        if (c.v) parts[k] = c.v;
        else if (!many && m.required) throw new Say(Sx('SayThisStepAsksForAnAnswer', "This step asks for an answer"));
        else if (many) missing.push(k === 'text' ? Sx('SayYourAnswerInWords8kad', "your answer in words") : k === 'date' ? Sx('SayADate8qf0', "a date") : k === 'number' ? Sx('SayANumber5ci0', "a number") : Sx('SayAWebAddress6v3w', "a web address"));
      }
      const inWriting = [...written, ...(asksSign ? ['sign'] : [])];
      value = inWriting.length > 1 ? pack(parts) : parts[inWriting[0]] || '';
      if (value.length > 2 * MOST) throw new Say(Sx('SayThoseAnswersAreTooLongTogetherCharactersAtMo96xw', "Those answers are too long together: {} characters at most", (2 * MOST).toLocaleString()));
      const any = picks.length > 0 || !!file || !!value;
      // several things asked: all of them, or (where it may be passed) none
      if (many && missing.length && (any || m.required || (pickKind === 'single' && open.length > 0)))
        throw new Say(Sx('SayThisStepAsksForAllOfItsAnswersTogetherStillM5wgp', "This step asks for all of its answers together. Still missing: {}", missing.join(', ')));
      const skipped = kinds.length > 0 && (many ? !any : choice ? open.length > 0 && !picks.length : asksFile ? !file : !value);

      // the tree is started once, at its first post
      if (!(await run(`SELECT 1 FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND post_out = $3 LIMIT 1`, [TYPE.start, me.id, root.id])).length) await add(TYPE.start, { post_in: root.id, post_out: root.id });
      // going through the post: one link, of the type that says whether it was answered or passed. The first post is
      // marked by Start already, and gets a link of its own only when it asked something.
      const had = await run(`SELECT id, type, value, user_out FROM mench.links WHERE type = ANY($1) AND user_in = $2 AND post_in = $3 AND post_out = $4 ORDER BY id`, [[TYPE.went, TYPE.skip], me.id, post.id, root.id]);
      const type = skipped ? TYPE.skip : TYPE.went, need = !isRoot || !!value || !!file || skipped;
      const same = had.find(h => N(h.type) === type && String(QUIET.test(h.value || '') ? '' : h.value || '') === value && String(h.user_out || '') === String(file ? file.id : ''));
      await gone(had.filter(h => h !== same || !need).map(h => h.id));
      if (need && !same) await add(type, { post_in: post.id, post_out: root.id, value, user_out: file ? file.id : null });
      // the picks: the ones no longer picked are voided, the new ones written
      if (choice) {
        const was = await run(`SELECT id, post_out FROM mench.links WHERE type = $1 AND user_in = $2 AND post_in = $3 AND post_out = ANY($4)`, [TYPE.choose, me.id, post.id, kids.map(k => k.id)]);
        const keep = new Set(picks.map(k => String(k.id)));
        await gone(was.filter(w => !keep.has(String(w.post_out))).map(w => w.id));
        for (const k of picks) if (!was.some(w => String(w.post_out) === String(k.id))) await add(TYPE.choose, { post_in: post.id, post_out: k.id });
      }
      await client.query('COMMIT');
      return { ok: true, chains, post: post.hashtag, skipped };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }

  return { TYPE, ASKS, Refuse, marksOf: async ids => marksOf(q, ids, await sign()), mine, step };
};
