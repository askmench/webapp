// App 7660434 on mench.com: Agreements (@Agreements).
'use strict';
// Agreements: "a new app called Agreements, where every time an intent that's of a type "agreement sign" which is a new form type
// that we need to add, which indicates that it's a signature, that way, when that intent wants to be discovered, similar to the
// other form inputs, this one would offer a signature box where the full name of the entity is written in an appropriate font
// that represents a signature, or they can draw manually, and they must agree to our terms of signing. ... that signature of
// that intent would be accessible in the Agreements app for that entity (who's the creator or the administrator of that intent), so
// they can view their agreements and manage all the signatures they collected."
//
// On the ledger, and nowhere else:
//   @AgreementSign   a form, listed with the others under @HumanReplies: an intent that references it asks whoever walks through
//                    it to sign. Signing is never passed: the walk goes on only once it is signed.
//   a signature      is the link the walk has always written for an answer (apps/44328.js): Next, by the member, at the intent,
//                    from the intent they started at. Its value is the full name they signed with; where they drew the
//                    signature, the drawing follows on a second line, as the strokes of the pen (M x y L x y ...) on a
//                    600 by 200 sheet. Its time is when they signed. Nothing is kept beside it: no picture, no file.
//   taken back       a signature the intent's author or an administrator takes back is voided, like any link, and the member
//                    can sign again. A member who signs again voids their own earlier one the same way.
//   the agreement    is the whole tree after the intent that asks for the signature: "the entire
//                    tree after that would be part of that agreement. And once that whole agreement is discovered, that
//                    agreement essentially would be ready and complete and finalized". A member's agreement is complete
//                    once they have signed and gone through every intent their way through the tree leads to, to its end
//                    (a choice leads to what was picked). That moment is written once as the member's Drive shortcut at
//                    the intent, its number @Agreements (apps/5990204.js, keep): the agreement is then in their Drive, and marked
//                    complete in Agreements. Taking the signature back voids it.
//   @Agreements      the app: the intents that ask for a signature which the member wrote or administers, with every
//                    signature collected on each, and the agreements the member signed themselves.
// The terms of signing are a text of the site (an entity under @Words), shown in the box and agreed to before the signature is
// taken: no signature is written without that agreement.
const together = require('../together');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on the ledger
const { idsOf } = require('../born');
const answers = require('../answers');                         // an intent that asks for a signature and for other things keeps them in one value

const { MENTION, VOID, WENT, GRANT, INCLUDES_ANY, INCLUDES_ALL } = require('../ids');
const BORN = { app: 'Agreements', form: 'AgreementSign' };
const N = Number;

const SIGNS = require('../numbers')({ name: 'CharactersInASignature', drawn: 'CharactersOfADrawnSignature' });
// ----- the signature as the ledger keeps it: one value, the name, and the drawing after it where there is one -----
const SHEET = { w: 600, h: 200 };
const DRAWN = /^(?:M\d{1,3} \d{1,3}(?:L\d{1,3} \d{1,3})*){1,200}$/;
// what a member sent, made ready to be kept, or why it is not a signature
function compose(body) {
  const name = String((body && body.value) ?? '').replace(/\s+/g, ' ').trim(), drawn = String((body && body.drawn) ?? '').trim();
  if (!name) return { bad: Sx('SayWriteYourFullNameToSign', "Write your full name to sign") };
  if (name.length > SIGNS.name) return { bad: Sx('SayThatNameIsTooLongCharactersAtMost5jjr', "That name is too long: {} characters at most", SIGNS.name) };
  if (!/\p{L}/u.test(name) || /[<>\n]/.test(name)) return { bad: Sx('SayWriteYourFullNameToSign', "Write your full name to sign") };
  if (!body || body.agree !== true) return { bad: Sx('SayAgreeToTheTermsOfSigningToSign', "Agree to the terms of signing to sign") };
  if (!drawn) return { v: name };
  if (drawn.length > SIGNS.drawn || !DRAWN.test(drawn)) return { bad: Sx('SayThatDrawingCouldNotBeReadDrawYourSignatureAg2pto', "That drawing could not be read. Draw your signature again") };
  const pts = drawn.match(/\d{1,3} \d{1,3}/g).map(s => s.split(' ').map(Number));
  if (pts.length < 8 || pts.some(([x, y]) => x > SHEET.w || y > SHEET.h)) return { bad: Sx('SayDrawYourWholeSignatureInTheBoxOrWriteYourNam4flj', "Draw your whole signature in the box, or write your name instead") };
  return { v: name + '\n' + drawn };
}
// what the ledger keeps, read back: { name, drawn }
function parse(value) {
  const v = answers.unpack(value) ? answers.partOf(value, 'sign') : String(value || ''), at = v.indexOf('\n'), name = (at < 0 ? v : v.slice(0, at)).trim(), rest = at < 0 ? '' : v.slice(at + 1).trim();
  return { name, drawn: DRAWN.test(rest) ? rest : '' };
}
const isSigned = value => !!parse(value).name;

// A member's way through an agreement, from what the walk reads (api.discover): the intents in the order they are gone
// through, and whether the way was gone to its end. A choice leads to what was picked; an answer that was picked and has
// nothing more to it is passed through, as the walk itself does.
function wayOf(walk) {
  const out = { signed: false, complete: false, steps: [] };
  if (!walk || !walk.intents || !walk.intents[walk.root]) return out;
  const intents = walk.intents, done = walk.done || {}, seen = new Set(), picked = new Set();
  out.signed = isSigned((done[walk.root] || {}).value);
  if (!out.signed) return out;
  let cur = { tag: walk.root, pending: [] };
  for (let i = 0; i < 5000 && cur; i++) {
    const p = intents[cur.tag], d = done[cur.tag], choice = !!(p.options && p.options.length);
    const echo = picked.has(cur.tag) && !String(p.text || '').trim() && !(p.files || []).length && !p.input && !p.pay && !p.next.length;
    if (!d && !echo) return out;                                // the way stops here: not gone through yet
    if ((p.inputs || [p.input]).includes('sign') && !isSigned((d || {}).value)) return out;      // a further signature in the tree, not given yet
    seen.add(cur.tag); out.steps.push(cur.tag);
    const picks = choice ? ((d || {}).picks || []).filter(t => p.next.includes(t)) : [];
    if (choice && p.input === 'single' && !picks.length) return out;
    for (const t of picks) picked.add(t);
    const line = [...(choice ? picks : p.next), ...cur.pending].filter((t, j, all) => intents[t] && !seen.has(t) && all.indexOf(t) === j);
    cur = line.length ? { tag: line[0], pending: line.slice(1) } : null;
  }
  out.complete = !cur;
  return out;
}

module.exports = ({ pool, q, pub, LIMITS, OPEN, GRANTED = () => 'false', TITLE, isAdmin = () => false, manages = async () => false, walkOf = async () => null, drive = () => null, log = () => {} }) => {
  // A title names an entity or an intent by its id, as the ledger keeps it: the name it goes by now is put back
  const nameTitles = async rows => { if (!pub || !pub.lookup || !rows.length) return rows; const names = await pub.lookup(q, rows.map(r => r.title || '')); for (const r of rows) if (r.title) r.title = pub.named(r.title, names); return rows; };
  const { Refuse } = pub;
  async function write(work) {                               // one change, under the ledger's writer lock
    return together(pool, work);
  }
  const IS_OPEN = OPEN.replace('$L', '$2');

  // The app and the form, as the ledger has them now.
  const known = () => made('the entities of signatures', async () => {
    const at = await idsOf(q, [BORN.app, BORN.form]), v = { app: N(at[BORN.app.toLowerCase()] || at[BORN.app]) || 0, form: N(at[BORN.form.toLowerCase()] || at[BORN.form]) || 0 };
    return v;
  });
  const formId = async () => (await known()).form;

  // the intents that ask for a signature: the ones that reference the form
  const ASKS = (alias, form) => `EXISTS (SELECT 1 FROM mench.links s WHERE s.intent_in = ${alias}.id AND s.type = ${MENTION} AND s.entity_in = ${N(form)} AND s.intent_out IS NULL)`;
  // the signatures that stand on an intent: each member's latest Next there that carries a name
  const SIGNED = `l.type = ${WENT} AND l.entity_in IS NOT NULL AND l.value IS NOT NULL AND l.value <> '' AND (left(l.value, 1) <> E'\\u2063' OR left(l.value, 2) = E'\\u2063{')`;      // (words, or several answers kept together; never the random value of a link with none)
  const lineOf = r => { const s = parse(r.value); return { id: String(r.id), uid: String(r.entity_in), by: { handle: r.handle, name: r.uname || r.handle, cover: r.cover || '' }, name: s.name, drawn: s.drawn || undefined, at: r.at }; };
  async function signaturesOf(intentIds) {
    const out = new Map(intentIds.map(id => [String(id), []]));
    if (!intentIds.length) return out;
    const rows = await q(`SELECT DISTINCT ON (l.intent_in, l.entity_in) l.id, l.intent_in, l.entity_in, l.value, u.handle, u.name AS uname, u.cover, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at
      FROM mench.links l JOIN mench.entities u ON u.id = l.entity_in WHERE l.intent_in = ANY($1) AND ${SIGNED} ORDER BY l.intent_in, l.entity_in, l.id DESC`, [intentIds]);
    for (const r of rows) if (isSigned(r.value)) out.get(String(r.intent_in)).push(lineOf(r));
    for (const list of out.values()) list.sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : -1));
    return out;
  }

  // What an intent that asks for a signature shows under it: whether this reader signed it, and, to who manages it, how many did.
  async function at(me, p) {
    const form = await formId();
    if (!form || !(await q(`SELECT 1 FROM mench.links WHERE intent_in = $1 AND type = $2 AND entity_in = $3 AND intent_out IS NULL LIMIT 1`, [p.id, MENTION, form])).length) return null;
    const out = { asks: true };
    if (!me) return out;
    const [own] = await q(`SELECT l.id, l.value, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.intent_in = $1 AND l.entity_in = $2 AND ${SIGNED} ORDER BY l.id + 0 DESC LIMIT 1`, [p.id, me.id]);
    if (own && isSigned(own.value)) { out.signed = own.at; const kept = drive() ? await drive().keptAt('agreements', [p.id], [me.id]).catch(() => new Map()) : new Map(); if (kept.size) out.complete = [...kept.values()][0]; }
    if (N(p.creator) === me.id || isAdmin(me) || await manages(me, p)) { out.manage = true; out.count = (await signaturesOf([p.id])).get(String(p.id)).length; }
    return out;
  }
  // The agreements that name this member, written by somebody else, which they have not signed: [{ intent, at }]
  async function waiting(me) {
    const k = await known(); if (!k.form || !me || !me.id) return [];
    return (await q(`SELECT p.id AS intent, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS at FROM mench.links s JOIN mench.intents p ON p.id = s.intent_in WHERE s.entity_in = $2 AND s.type = ${MENTION} AND s.entity_out IS NULL AND s.intent_out IS NULL AND p.body IS NOT NULL AND p.creator <> $1
      AND EXISTS (SELECT 1 FROM mench.links w WHERE w.intent_in = p.id AND w.entity_in = $1 AND w.entity_out IS NULL AND w.intent_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = $1 AND ${SIGNED}) ORDER BY p.id DESC LIMIT 20`, [me.id, k.form])).map(r => ({ intent: N(r.intent), at: new Date(r.at).getTime() }));
  }

  // A member's Agreements. `tab` is collected (the intents they wrote or administer, with their signatures) or signed (what
  // they signed themselves); an administrator of the site may ask for every intent of the site with `all`.
  async function mine(site, me, { tab = '', before = '', all = false, n = 20 } = {}) {
    const k = await known(), most = Math.min(Math.max(N(n) || 20, 1), 50), from = /^\d{1,18}$/.test(String(before || '')) ? N(before) : 0, admin = isAdmin(me);
    const want = String(tab || '').toLowerCase() === 'signed' ? 'signed' : 'collected', every = !!all && admin;
    if (!k.form) return { ok: true, tab: want, tabs: [{ key: 'collected', n: 0 }, { key: 'signed', n: 0 }], rows: [], more: null, total: 0, admin };
    // the intents this member manages: the ones they wrote, and the ones that grant them the intent (then asked one by one)
    const MINE = `(p.creator = $1 OR EXISTS (SELECT 1 FROM mench.links g WHERE g.intent_in = p.id AND g.type = ${GRANT} AND g.entity_in = $1 AND g.entity_out IS NULL AND g.intent_out IS NULL))`;
    const mineIds = async () => {
      const rows = await q(`SELECT p.id, p.creator, p.hashtag FROM mench.intents p WHERE p.body IS NOT NULL AND ${ASKS('p', k.form)} AND ${MINE} ORDER BY p.id DESC LIMIT 2000`, [me.id]), keep = [];
      for (const p of rows) if (N(p.creator) === me.id || admin || await manages(me, p)) keep.push(String(p.id));
      return keep;
    };
    await settle(site, me).catch(e => log('[agreements] an agreement was not settled: ' + e.message));      // what became whole since is kept now
    const own = await mineIds();
    const [sg] = await q(`SELECT count(DISTINCT l.intent_in)::int AS n FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.entity_in = $1 AND ${SIGNED} AND ${ASKS('p', k.form)}`, [me.id]);
    const tabs = [{ key: 'collected', n: own.length }, { key: 'signed', n: N(sg.n) }];
    let rows = [];
    if (want === 'collected') {
      const intents = every
        ? await q(`SELECT p.id, p.hashtag, p.creator, ${TITLE('p.body')} AS title, (SELECT c.time FROM mench.chains c WHERE c.id = p.version) AS changed FROM mench.intents p WHERE p.body IS NOT NULL AND ${ASKS('p', k.form)} AND ($1::bigint = 0 OR p.id < $1) ORDER BY p.id DESC LIMIT $2`, [from, most + 1])
        : await q(`SELECT p.id, p.hashtag, p.creator, ${TITLE('p.body')} AS title, (SELECT c.time FROM mench.chains c WHERE c.id = p.version) AS changed FROM mench.intents p WHERE p.id = ANY($1) AND ($2::bigint = 0 OR p.id < $2) ORDER BY p.id DESC LIMIT $3`, [own, from, most + 1]);
      const page = await nameTitles(intents.slice(0, most)), sigs = await signaturesOf(page.map(p => p.id)), kept = drive() ? await drive().keptAt('agreements', page.map(p => p.id), null) : new Map();
      rows = page.map(p => { const list = sigs.get(String(p.id)) || [], changed = p.changed ? Date.parse(p.changed) : 0;
        return { id: String(p.id), hashtag: p.hashtag, title: p.title || '#' + p.hashtag, mine: N(p.creator) === me.id, changed: p.changed,
          signatures: list.map(s => ({ ...s, complete: kept.get(p.id + ':' + s.uid) || undefined, uid: undefined, before: changed && Date.parse(s.at) < changed || undefined })) }; });      // before: signed before the intent's words last changed
      return { ok: true, tab: want, tabs, total: tabs[0].n + tabs[1].n, admin, all: every || undefined, rows, more: intents.length > most ? String(page[page.length - 1].id) : null };
    }
    const signed = await q(`SELECT * FROM (SELECT DISTINCT ON (l.intent_in) l.id, l.value, p.id AS pid, p.hashtag, ${TITLE('p.body')} AS title, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS at, (SELECT c.time FROM mench.chains c WHERE c.id = p.version) AS changed,
        a.handle, a.name AS uname, a.cover, (${IS_OPEN}) AS open, ${GRANTED('p', me.id)} AS granted, p.creator
        FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in JOIN mench.entities a ON a.id = p.creator WHERE l.entity_in = $1 AND ${SIGNED} AND ${ASKS('p', k.form)} ORDER BY l.intent_in, l.id DESC) x
      WHERE ($3::bigint = 0 OR x.id < $3) ORDER BY x.id DESC LIMIT $4`, [me.id, LIMITS, from, most + 1]);
    const page = await nameTitles(signed.slice(0, most)), keptMine = drive() ? await drive().keptAt('agreements', page.map(r => r.pid), [me.id]) : new Map();
    rows = page.filter(r => isSigned(r.value)).map(r => { const s = parse(r.value), may = r.open || r.granted || N(r.creator) === me.id || admin;
      return { id: String(r.id), hashtag: r.hashtag, title: may ? r.title || '#' + r.hashtag : '#' + r.hashtag, author: { handle: r.handle, name: r.uname || r.handle, cover: r.cover || '' }, name: s.name, drawn: s.drawn || undefined, at: r.at, complete: keptMine.get(r.pid + ':' + me.id) || undefined,
        before: r.changed && Date.parse(r.at) < Date.parse(r.changed) || undefined }; });
    return { ok: true, tab: want, tabs, total: tabs[0].n + tabs[1].n, admin, rows, more: signed.length > most ? String(page[page.length - 1].id) : null };
  }
  const total = async (site, me) => { const d = await mine(site, me, { n: 1 }); return d.tabs[0].n; };

  // Drive's Agreements folder: every agreement the member wrote, every one they signed, and every one that names them and
  // still waits for their signature, each with how it stands for them. An agreement they wrote waits until somebody signed
  // it; one of somebody else's, until they did. → { n, own, rows }: `own` of them are intents of theirs, which Drive counts
  // among their intents too.
  async function folder(me, { from = 0, most = 0 } = {}) {
    const k = await known(); if (!k.form || !me) return { n: 0, own: 0, rows: [] };
    const OWN_SIGN = `EXISTS (SELECT 1 FROM mench.links l WHERE l.intent_in = p.id AND l.entity_in = $1 AND ${SIGNED})`;
    const NAMES = `(EXISTS (SELECT 1 FROM mench.links a WHERE a.intent_in = p.id AND a.entity_in = $1 AND a.type = ANY('{${MENTION},${GRANT},${INCLUDES_ANY},${INCLUDES_ALL}}'::bigint[]) AND a.entity_out IS NULL AND a.intent_out IS NULL) AND ((${IS_OPEN}) OR ${GRANTED('p', me.id)}))`;
    const FROM = `FROM mench.intents p WHERE p.body IS NOT NULL AND p.id IN (SELECT s.intent_in FROM mench.links s WHERE s.entity_in = ${N(k.form)} AND s.type = ${MENTION} AND s.intent_in IS NOT NULL AND s.intent_out IS NULL) AND (p.creator = $1 OR ${OWN_SIGN} OR ${NAMES})`;
    const [c] = await q(`SELECT count(*)::int AS n, count(*) FILTER (WHERE p.creator = $1)::int AS own ${FROM}`, [me.id, LIMITS]);
    if (!most || !c.n) return { n: c.n, own: c.own, rows: [] };
    const rows = await nameTitles(await q(`SELECT p.id, p.hashtag, p.creator, ${TITLE('p.body')} AS title, (SELECT time FROM mench.chains c WHERE c.id = p.id) AS at ${FROM} AND ($3::bigint = 0 OR p.id < $3) ORDER BY p.id DESC LIMIT $4`, [me.id, LIMITS, N(from) || 0, most]));
    const ids = rows.map(r => r.id), sigs = await signaturesOf(ids), kept = drive() ? await drive().keptAt('agreements', ids, [me.id]).catch(() => new Map()) : new Map();
    return { n: c.n, own: c.own, rows: rows.map(r => { const all = sigs.get(String(r.id)) || [], own = N(r.creator) === me.id, mineToo = all.some(s => s.uid === String(me.id));
      return { id: String(r.id), hashtag: r.hashtag, title: r.title || '#' + r.hashtag, at: r.at, own, signatures: own ? all.length : undefined,
        state: kept.has(r.id + ':' + me.id) ? 'whole' : mineToo ? 'signed' : own && all.length ? 'collected' : 'waiting' }; }) };
  }

  // Where a member stands in one agreement: signed, and gone through to its end or not, with the way they went.
  async function standing(site, member, tag) {
    const walk = await walkOf(site, tag, { id: N(member) }).catch(() => null);
    // Signed on the way through a larger tree (a form that starts earlier and reaches this intent): the signature stands here
    // as it does there, and the tree after this intent is the agreement. The walk reads a first intent only from its own
    // start, so the member's signature at this intent is read from the ledger itself.
    if (walk && walk.intents && walk.intents[walk.root] && !isSigned(((walk.done || {})[walk.root] || {}).value)) {
      const [r] = await q(`SELECT l.value FROM mench.links l WHERE l.entity_in = $1 AND l.intent_in = $2 AND ${SIGNED} ORDER BY l.id + 0 DESC LIMIT 1`, [N(member), walk.intents[walk.root].id]);
      if (r && isSigned(r.value)) { const u = answers.unpack(r.value); walk.done = { ...(walk.done || {}), [walk.root]: { ...((walk.done || {})[walk.root] || {}), value: r.value, values: u || undefined, skipped: false, elsewhere: true } }; }
    }
    return { walk, ...wayOf(walk) };
  }
  // The agreements a member signed that are not kept as whole yet: each is looked at, and kept the moment it is whole.
  // Called after a step of a walk and when Agreements is read; with nothing waiting it is one short question to the ledger.
  async function settle(site, me) {
    const k = await known(), d = drive(), dk = d ? await d.known() : null, app = dk ? dk.byKey.get('agreements') : null;
    if (!k.form || !app || !dk.type || !me) return 0;
    const waiting = await q(`SELECT DISTINCT p.id, p.hashtag FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.entity_in = $1 AND ${SIGNED} AND p.body IS NOT NULL AND ${ASKS('p', k.form)}
      AND NOT EXISTS (SELECT 1 FROM mench.links s WHERE s.type = $2 AND s.entity_in = $1 AND s.intent_in = p.id AND s.num = $3 AND s.entity_out IS NULL AND s.intent_out IS NULL) ORDER BY p.id DESC LIMIT 12`, [me.id, dk.type, app.id]);
    let made = 0;
    for (const p of waiting) { const st = await standing(site, me.id, p.hashtag); if (st.complete) made += await d.keep(site, me.id, p.id, 'agreements'); }
    return made;
  }

  // One agreement, whole: the intent that asks for the signature and the tree after it as its signer went through it, what
  // they answered on the way, their signature, and whether it is complete. Read by its signer, and by who manages the
  // intent for any of its signers (`by`, a handle).
  async function one(site, me, tag, by = '') {
    const form = await formId();
    const [p] = form ? await q(`SELECT p.id, p.hashtag, p.creator, ${TITLE('p.body')} AS title, (SELECT c.time FROM mench.chains c WHERE c.id = p.version) AS changed FROM mench.intents p WHERE lower(p.hashtag) = lower($1) AND p.body IS NOT NULL AND ${ASKS('p', form)}`, [String(tag || '').replace(/^#/, '')]) : [];
    if (!p) return null;
    await nameTitles([p]);
    await settle(site, me).catch(() => 0);
    const manage = N(p.creator) === me.id || isAdmin(me) || await manages(me, p);
    const sigs = (await signaturesOf([p.id])).get(String(p.id)), kept = drive() ? await drive().keptAt('agreements', [p.id], null) : new Map();
    const want = String(by || '').replace(/^@/, '').toLowerCase();
    const sig = want ? sigs.find(s => s.by.handle.toLowerCase() === want) : sigs.find(s => s.uid === String(me.id)) || (manage ? sigs[0] : null);
    if (sig && sig.uid !== String(me.id) && !manage) return { locked: true, hashtag: p.hashtag };
    const out = { ok: true, hashtag: p.hashtag, title: p.title || '#' + p.hashtag, manage: manage || undefined,
      signers: manage ? sigs.map(s => ({ handle: s.by.handle, name: s.by.name, cover: s.by.cover, at: s.at, complete: kept.get(p.id + ':' + s.uid) || undefined })) : undefined };
    if (!sig) return { ...out, signed: false };
    const st = await standing(site, sig.uid, p.hashtag), intents = (st.walk || {}).intents || {}, done = (st.walk || {}).done || {};
    return { ...out, signed: true, mine: sig.uid === String(me.id) || undefined, by: sig.by, signature: { id: sig.id, name: sig.name, drawn: sig.drawn, at: sig.at },
      complete: kept.get(p.id + ':' + sig.uid) || (st.complete ? sig.at : undefined), whole: st.complete, before: p.changed && Date.parse(sig.at) < Date.parse(p.changed) || undefined,
      steps: st.steps.map(t => { const x = intents[t], d = done[t] || {}, kinds = x.inputs && x.inputs.length ? x.inputs : x.input ? [x.input] : [], s = kinds.includes('sign') ? parse(d.value) : null, u = answers.unpack(d.value);
        // what was written at the step: the words of one answer, or each part of several (the signature apart)
        const said = u ? answers.PARTS.filter(k => k !== 'sign' && u[k]).map(k => u[k]) : !s && d.value ? [d.value] : [];
        return { hashtag: x.hashtag, title: x.title, text: x.text, known: x.known, files: x.files, input: x.input || undefined,
          sign: s && s.name ? { name: s.name, drawn: s.drawn || undefined } : undefined, value: said.length === 1 ? said[0] : undefined, values: said.length > 1 ? said : undefined, file: d.file || undefined, skipped: d.skipped || undefined,
          picks: d.picks && x.options ? x.options.filter(o => d.picks.includes(o.hashtag)).map(o => o.title) : undefined }; }) };
  }

  // Taking a signature back: the author of the intent or one of its administrators voids it, and so may the member who signed.
  // Every Next of that member at that intent that carries a name goes with it, so an earlier signature does not stand in its place.
  async function remove(site, me, id) {
    if (!me || me.viaKey) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const form = await formId(), none = () => new Refuse(Sx('SayThatSignatureIsNotYoursToTakeBack', "That signature is not yours to take back"));
    if (!/^\d{1,18}$/.test(String(id || '')) || !form) throw none();
    const [l] = await q(`SELECT l.id, l.entity_in, l.intent_in, p.creator, p.id AS pid FROM mench.links l JOIN mench.intents p ON p.id = l.intent_in WHERE l.id = $1 AND ${SIGNED} AND ${ASKS('p', form)}`, [N(id)]);
    if (!l) throw none();
    if (N(l.entity_in) !== me.id && N(l.creator) !== me.id && !isAdmin(me) && !(await manages(me, { id: l.pid, creator: l.creator }))) throw none();
    return write(async run => {
      const all = await run(`SELECT l.id FROM mench.links l WHERE l.intent_in = $1 AND l.entity_in = $2 AND ${SIGNED} ORDER BY l.id`, [l.intent_in, l.entity_in]);
      for (const x of all) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, x.id]);
      const gone = drive() ? await drive().unkeep(site, me.id, N(l.entity_in), l.intent_in, 'agreements', run) : 0;      // and it is no longer a whole agreement in their Drive
      return { ok: true, chains: all.length + gone };
    });
  }

  return { BORN, known, formId, compose, parse, at, mine, waiting, total, folder, remove, signaturesOf, standing, settle, one };
};
require('../numbers').live(module.exports, { BORN, compose, parse, isSigned, wayOf, SHEET, get NAME_MOST() { return SIGNS.name; }, get DRAWN_MOST() { return SIGNS.drawn; } });
