// App 44328 on mench.com: Discovery Tree (@DiscoveryTree). Walking a tree of intents, one intent at a time, and what the ledger keeps of it.
//
// A member who walks a tree leaves the links the ledger has always kept for it, written by the member:
//
//   Start    the member began the tree here        (entity_in = member, intent_in = intent_out = the intent they started at)
//   Next     the member went through an intent        (entity_in = member, intent_in = the intent, intent_out = where they started)
//            what they wrote there, if it asked    value = the answer; a file they sent: entity_out = the entity that stands for it
//   Skip     the same shape, for a question they passed without answering
//   Choose   the member picked an answer           (entity_in = member, intent_in = the question, intent_out = the intent picked)
//
// Going back and answering differently voids the old link and writes the new one: nothing is edited. The sheet of an intent
// reads these same links, which is how an author sees who went through and what each answered.
//
// Once or once per start. An intent gone through in one tree counts as gone through in every other tree that leads to it: a
// profile filled in once is not filled in again. An intent that references @ViewPerStart counts only in the tree it was gone
// through from, so every new start goes through it again (a cleaning's checklist is done at every cleaning). The links are the
// same either way; only what is read back as done differs.
'use strict';
const often = require('../often');
const together = require('../together');
const Sx = require('../say');
const { pack, unpack } = require('../answers');                 // several answers to one intent, kept as one value                                  // what the server says in its own words: each text an entity on the ledger

const TYPE = { next: 4228, mention: 31835, start: 4235, went: 4559, skip: 31022, choose: 7712 };
// What an intent asks of whoever walks through it: each is an entity the intent mentions, as the ledger lists them under @HumanReplies.
const ASKS = { 6684: 'single', 7231: 'multi', 6683: 'text', 30350: 'date', 31794: 'number', 42915: 'url', 7637: 'file' };
const PAY = [26560], INVOICE = 43758, REQUIRED = 28239;     // @Ticket took a payment on the spot on the earlier platform: on sale only in a part that makes an invoice (apps/43758.js); @Required: no passing without an answer
const MOST_EACH = 29651, LEAST_EACH = 31008, STOCK = 26189;  // @MaxperCart and @MinperCart: how many of a ticket one member may take, asked for as a number where it is more than one; @TotalAvailable: how many there are
// @PayPalInvoice starts the part of a tree an invoice is made from (apps/43758.js): it is gone through like any intent, and the
// invoice goes out once the member has finished that part
// @TextUpload: "Text Upload can be achieved by selecting both File Upload and Text Answer together ... we can completely
// remove and delete Text Upload." It is off the list of forms; an intent that still references it asks for what those two ask for
// together.
const BOTH = { 42994: ['file', 'text'] };
const WRITTEN = ['text', 'date', 'number', 'url'];            // the forms answered in writing
const MARKS = [...Object.keys(ASKS).map(Number), ...Object.keys(BOTH).map(Number), ...PAY, INVOICE, REQUIRED, MOST_EACH, LEAST_EACH, STOCK];
const whole = v => { const m = /^\s*(\d{1,3})\s*$/.exec(String(v ?? '')); return m ? Number(m[1]) : 0; };
const VOID = 44395, N = Number, MOST = 5000;                // the longest written answer

// The marks of many intents at once: id → { input, required, pay }
// (`sign` is the id of @AgreementSign, a form written after this list was: an intent that references it asks for a signature, apps/7660434.js)
async function marksOf(q, ids, sign = 0) {
  const out = new Map();
  if (!ids.length) return out;
  for (const r of await q(`SELECT intent_in, entity_in, value FROM mench.links WHERE type = $1 AND intent_in = ANY($2) AND entity_in = ANY($3) AND intent_out IS NULL ORDER BY id`, [TYPE.mention, ids, sign ? [...MARKS, sign] : MARKS])) {
    const m = out.get(String(r.intent_in)) || { input: null, inputs: [], required: false, pay: false, invoice: false }, u = N(r.entity_in);
    // every form the intent references is asked, together, in the order the intent names them; an intent picks one or several,
    // never both: the first of the two it names
    const ask = k => { if (m.inputs.includes(k) || ((k === 'single' || k === 'multi') && m.inputs.some(x => x === 'single' || x === 'multi'))) return; m.inputs.push(k); };
    if (sign && u === N(sign)) { ask('sign'); m.required = true; }      // a signature is never passed
    else if (ASKS[u]) ask(ASKS[u]);
    else if (BOTH[u]) BOTH[u].forEach(ask);
    m.input = m.inputs.includes('sign') ? 'sign' : m.inputs[0] || null;      // (what it asks first, for whoever reads one)
    if (u === REQUIRED) m.required = true;
    if (PAY.includes(u)) m.pay = true;
    if (u === INVOICE) m.invoice = true;
    if (u === MOST_EACH) m.most = whole(r.value); if (u === LEAST_EACH) m.least = whole(r.value); if (u === STOCK && String(r.value ?? '').trim()) m.stock = whole(r.value);
    out.set(String(r.intent_in), m);
  }
  for (const m of out.values()) { if (!m.pay) delete m.stock; if (!m.pay || !(m.most > 1)) { delete m.most; delete m.least; continue; } if (!m.inputs.length) { m.inputs = ['number']; m.input = 'number'; m.required = true; } }
  return out;
}
const clean = (input, raw) => {
  const v = String(raw ?? '').replace(/\r\n?/g, '\n').trim();
  if (!v) return { v: '' };
  if (v.length > MOST) return { bad: Sx('SayThatAnswerIsTooLongCharactersAtMost8u4c', "That answer is too long: {} characters at most", MOST.toLocaleString()) };
  if (input === 'number' && !/^-?\d{1,15}([.,]\d{1,6})?$/.test(v)) return { bad: Sx('SayThisStepAsksForANumber', "This {step} asks for a number") };
  if (input === 'date' && !(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2})?$/.test(v) && !isNaN(Date.parse(v.replace(' ', 'T'))))) return { bad: Sx('SayThisStepAsksForADate', "This {step} asks for a date") };
  if (input === 'url' && !/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v)) return { bad: Sx('SayThisStepAsksForAWebAddressThatStartsWithHttp2lye', "This {step} asks for a web address that starts with https://") };
  return { v };
};

const QUIET = /^\u2063[0-9a-f]{32}$/;      // the random value a hidden link carries (see noise in server.js): not an answer
module.exports = ({ pool, q, pub, LIMITS, OPEN, IS_FILE, GRANTED = () => 'false', noise = async () => null, perStart = async () => 0, sign = async () => 0, signature = () => ({ bad: 'x' }), onSale = async () => false }) => {
  const { Say, Refuse } = pub;
  const IS_OPEN = OPEN.replace('$L', '$2');
  const mayStep = often(900);                                // steps an hour for one member: a long tree walked twice, and then some

  // What this member has already left in the tree that starts at `root`, among the intents `ids`:
  // { started, done: { intentId: { value?, file?, skipped?, picks?: [intentId] } } }. Their own answers, back to them alone.
  async function mine(me, root, ids) {
    const out = { started: false, done: {} };
    if (!me || !ids.length) return out;
    const rows = await q(`SELECT l.type, l.intent_in, l.intent_out, l.value, f.handle AS file FROM mench.links l LEFT JOIN mench.entities f ON f.id = l.entity_out
      WHERE l.entity_in = $1 AND l.type = ANY($2) AND l.intent_in = ANY($3) AND ((l.type = $4 AND l.intent_out = ANY($3)) OR (l.type <> $4 AND l.intent_out = $5)) ORDER BY l.id`,
      [me.id, [TYPE.start, TYPE.went, TYPE.skip, TYPE.choose], ids, TYPE.choose, root]);
    const walked = new Set();                                 // gone through from this start
    for (const r of rows) {
      const t = N(r.type), at = String(r.intent_in), d = out.done[at] || (out.done[at] = {});
      if (t === TYPE.start) { out.started = true; continue; }
      if (t === TYPE.choose) { (d.picks = d.picks || []).includes(String(r.intent_out)) || d.picks.push(String(r.intent_out)); continue; }
      walked.add(at);
      d.skipped = t === TYPE.skip;
      const v = String(r.value || '');
      if (v && !QUIET.test(v)) d.value = v; else delete d.value;
      const parts = d.value ? unpack(d.value) : null; if (parts) d.values = parts; else delete d.values;      // several answers kept together (answers.js)
      if (r.file) d.file = r.file; else delete d.file;
    }
    // what was gone through from another start counts here too, for an intent that does not reference @ViewPerStart
    // (and a choice made from another start, which the links do not tie to a start, does not count for one that does)
    const rest = ids.map(String).filter(id => !walked.has(id) && id !== String(root));
    if (rest.length) {
      const per = await perStart();
      const again = per ? new Set((await q(`SELECT DISTINCT intent_in FROM mench.links WHERE entity_in = $1 AND intent_in = ANY($2) AND entity_out IS NULL AND intent_out IS NULL`, [per, rest])).map(r => String(r.intent_in))) : new Set();
      for (const id of again) delete out.done[id];
      const once = rest.filter(id => !again.has(id));
      if (once.length) for (const r of await q(`SELECT l.type, l.intent_in, l.value, f.handle AS file FROM mench.links l LEFT JOIN mench.entities f ON f.id = l.entity_out
          WHERE l.entity_in = $1 AND l.type = ANY($2) AND l.intent_in = ANY($3) AND l.intent_out <> $4 ORDER BY l.id`, [me.id, [TYPE.went, TYPE.skip], once, root])) {
        const at = String(r.intent_in), d = out.done[at] || (out.done[at] = {});
        d.skipped = N(r.type) === TYPE.skip; d.elsewhere = true;
        const v = String(r.value || '');
        if (v && !QUIET.test(v)) d.value = v; else delete d.value;
        if (r.file) d.file = r.file; else delete d.file;
      }
    }
    if (out.started && !out.done[String(root)]) out.done[String(root)] = {};
    return out;
  }

  // One step forward: the member went through `intent` in the tree they started at `root`.
  //   picks   the intents picked, by hashtag, where the intent is a choice
  //   value   what was written, where it asks for words, a number, a date or an address
  //   file    the handle of the entity that stands for a file the member sent, where it asks for one
  //   value, drawn, agree   a signature, where it asks for one: the full name, the strokes of a drawn one, and the terms agreed to
  async function step(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!mayStep(me.id)) throw new Say(Sx('SayThatIsALotInOneHourTryAgainALittleLater3xb3', "That is a lot in one hour. Try again a little later"));
    const tag = s => String(s || '').replace(/^#/, '').toLowerCase();
    return together(pool, async run => {
      const intents = await run(`SELECT p.id, p.hashtag, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.intents p WHERE lower(p.hashtag) = ANY($1)`, [[...new Set([tag(body.root), tag(body.intent)])], LIMITS]);
      const root = intents.find(p => p.hashtag.toLowerCase() === tag(body.root)), intent = intents.find(p => p.hashtag.toLowerCase() === tag(body.intent));
      if (!root || !intent) throw new Say(Sx('SayThatIntentNoLongerExists', "That {intent} no longer exists"));
      for (const p of [root, intent]) if (!p.open && !p.granted && N(p.creator) !== me.id && !me.admin) throw new Refuse(Sx('SayThatIntentIsNotOpenToYou', "That {intent} is not open to you"));
      const isRoot = String(root.id) === String(intent.id);
      if (!isRoot && !(await run(`WITH RECURSIVE t(id) AS (SELECT $1::bigint UNION SELECT l.intent_out FROM t JOIN mench.links l ON l.intent_in = t.id AND l.type = $2 AND l.intent_out IS NOT NULL) SELECT 1 FROM t WHERE t.id = $3 LIMIT 1`, [root.id, TYPE.next, intent.id])).length) throw new Say(Sx('SayThatIntentIsNotPartOfThisTree', "That {intent} is not part of this tree"));
      const m = (await marksOf(run, [String(intent.id)], await sign())).get(String(intent.id)) || { input: null, required: false, pay: false };
      if (m.pay && !(await onSale(run, root.id, intent.id))) throw new Say(Sx('SayThisIsNotOnSaleNow', "This is not on sale now"));
      const kids = await run(`SELECT p.id, p.hashtag, p.creator, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted FROM mench.links l JOIN mench.intents p ON p.id = l.intent_out WHERE l.type = $3 AND l.intent_in = $1 AND l.entity_in IS NULL AND l.entity_out IS NULL`, [intent.id, LIMITS, TYPE.next]);
      const open = kids.filter(k => k.open || k.granted || N(k.creator) === me.id || me.admin);
      let chains = 0;
      const add = async (type, c) => { await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_in => $6, p_intent_out => $7, p_value => $8)`, [site.id, me.id, type, me.id, c.entity_out ?? null, c.intent_in, c.intent_out, c.value || await noise(type)]); chains++; };
      const gone = async ids => { for (const id of ids) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, id]); chains++; } };

      // what was answered. An intent asks for whatever forms it references, all together: what it picks among, the file it is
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
        if (h) { [file] = await run(`SELECT u.id FROM mench.entities u WHERE lower(u.handle) = lower($1) AND ${IS_FILE('u')}`, [h]); if (!file) throw new Say(Sx('SayThatFileIsNotOnTheLedgerSendItAgain104a', "That file is not on the {ledger}. Send it again")); }
        else if (!many && m.required) throw new Say(Sx('SayThisStepAsksForAPhotoOrAVideo', "This {step} asks for a photo or a video"));
        else if (many) missing.push(Sx('SayAPhotoOrAVideo5d0s', "a photo or a video"));
      }
      if (asksSign) {                                       // a signature: the full name, the drawing where there is one, and the terms agreed to (apps/7660434.js)
        if (me.viaKey || me.viaLoop) throw new Refuse(Sx('SayASignatureIsGivenByTheMemberSignedInOnTheSit3rle', "A signature is given by the {member}, signed in on the {site}"));
        const c = signature(body);
        if (c.bad) throw new Say(c.bad);
        parts.sign = c.v;
      }
      for (const k of written) {
        const c = clean(k, many ? (body.values && typeof body.values === 'object' ? body.values[k] : '') : body.value);
        if (c.bad) throw new Say(c.bad);
        if (c.v && k === 'number' && m.most && !(/^\d+$/.test(c.v) && Number(c.v) >= Math.max(1, m.least || 1) && Number(c.v) <= m.most)) throw new Say(Sx('SayTakeFromTo9f6o', "Take from {} to {}", Math.max(1, m.least || 1), m.most));
        if (c.v) parts[k] = c.v;
        else if (!many && m.required) throw new Say(Sx('SayThisStepAsksForAnAnswer', "This {step} asks for an answer"));
        else if (many) missing.push(k === 'text' ? Sx('SayYourAnswerInWords8kad', "your answer in words") : k === 'date' ? Sx('SayADate8qf0', "a date") : k === 'number' ? Sx('SayANumber5ci0', "a number") : Sx('SayAWebAddress6v3w', "a web address"));
      }
      const inWriting = [...written, ...(asksSign ? ['sign'] : [])];
      value = inWriting.length > 1 ? pack(parts) : parts[inWriting[0]] || '';
      if (value.length > 2 * MOST) throw new Say(Sx('SayThoseAnswersAreTooLongTogetherCharactersAtMo96xw', "Those answers are too long together: {} characters at most", (2 * MOST).toLocaleString()));
      const any = picks.length > 0 || !!file || !!value;
      // several things asked: all of them, or (where it may be passed) none
      if (many && missing.length && (any || m.required || (pickKind === 'single' && open.length > 0)))
        throw new Say(Sx('SayThisStepAsksForAllOfItsAnswersTogetherStillM5wgp', "This {step} asks for all of its answers together. Still missing: {}", missing.join(', ')));
      const skipped = kinds.length > 0 && (many ? !any : choice ? open.length > 0 && !picks.length : asksFile ? !file : !value);

      // the tree is started once, at its first intent
      if (!(await run(`SELECT 1 FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_in = $3 AND intent_out = $3 LIMIT 1`, [TYPE.start, me.id, root.id])).length) await add(TYPE.start, { intent_in: root.id, intent_out: root.id });
      // going through the intent: one link, of the type that says whether it was answered or passed. The first intent is
      // marked by Start already, and gets a link of its own only when it asked something.
      const had = await run(`SELECT id, type, value, entity_out FROM mench.links WHERE type = ANY($1) AND entity_in = $2 AND intent_in = $3 AND intent_out = $4 ORDER BY id`, [[TYPE.went, TYPE.skip], me.id, intent.id, root.id]);
      const type = skipped ? TYPE.skip : TYPE.went, need = !isRoot || !!value || !!file || skipped;
      const same = had.find(h => N(h.type) === type && String(QUIET.test(h.value || '') ? '' : h.value || '') === value && String(h.entity_out || '') === String(file ? file.id : ''));
      await gone(had.filter(h => h !== same || !need).map(h => h.id));
      if (need && !same) await add(type, { intent_in: intent.id, intent_out: root.id, value, entity_out: file ? file.id : null });
      // the picks: the ones no longer picked are voided, the new ones written
      if (choice) {
        const was = await run(`SELECT id, intent_out FROM mench.links WHERE type = $1 AND entity_in = $2 AND intent_in = $3 AND intent_out = ANY($4)`, [TYPE.choose, me.id, intent.id, kids.map(k => k.id)]);
        const keep = new Set(picks.map(k => String(k.id)));
        await gone(was.filter(w => !keep.has(String(w.intent_out))).map(w => w.id));
        for (const k of picks) if (!was.some(w => String(w.intent_out) === String(k.id))) await add(TYPE.choose, { intent_in: intent.id, intent_out: k.id });
      }
      return { ok: true, chains, intent: intent.hashtag, skipped };
    });
  }

  return { TYPE, ASKS, marksOf: async ids => marksOf(q, ids, await sign()), mine, step };
};
