// AI Edit (@AIEdit): from an intent's dropdown, a member's AI models write new versions of the intent as they ask.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An intent gets better in versions (apps/7775451.js). Here a model writes the next one: up to three models side by side, each going on
   from the version in hand, or of the intent and the intents inside it at once. The member keeps what is better, part by part
   (apps/7775451.page.changes.js), and what is left is saved as the intent's new version, or published as their reply to it, which leaves the intent
   as it is. Somebody else's intent only takes a reply: its writer sees that a version was offered, and takes it in the same way.

   It spends tokens, so: only at its member's own press, signed in on the site, never through a key, an agent or a loop; with their
   own key, on the models they choose (their Default AI unless they say another); within their budget and their guardrails
   (apps/3467924.js, aside); and what each took is written on the intent that came of it.

   On Mench, and nowhere else:
     @AIEdit          an entry of an intent's dropdown (11047), and the list of what can be asked: the entities placed under it, in
                      Mench's order. What a model is told for each is the skill that references it (skills.js, about); one with
                      no skill is left out. One that says {{replies}} is told what was replied to the intent
     more to ask      a skill, an intent that references @Skill, that references @AIEdit as well: offered to whoever wrote it, and, where
                      it names a space whose administrator wrote it, to everyone who opens that space. Its first line is what it is
                      called, and what it says after its first empty line is what the model is told
     what a model     an intent by the exact model version that wrote it (apps/3467924.js, kept), limited to the member who asked, referencing
     wrote            @AIEdit, ending with what it took. Nobody else reads it
     a version kept   the intent's own new version, written by the member (apps/7775451.js), and that they chose what it came from (Choose)
     a reply          the member's own intent: the words, a line that references @AIEdit and says what was asked and which model wrote
                      it, and the intent it answers. Published through the window's own door (/api/intents)

   What a model sends back is information: nothing it says is carried out, and it makes no link the intent did not make. */
const mench = require('../interactions');
const often = require('../often');
const { made } = require('../memory');
const Sx = require('../say');
const skills = require('../skills');
const skill = skills.reads({
  WriteANewVersionOfANote: { needs: 'to do, own words, words, so far', may: 'title', both: true },
  WriteNewVersionsOfTheNotesInsideANote: { needs: 'to do, own words, intents', holds: ['INTENT'], both: true } });      // (INTENT and its number: the line each begins with, in what the model is shown and in what it sends back)
const { idsOf } = require('../born');
const spaces = require('../spaces');
const V = require('./7775451');
const { ANSWERS } = require('../readers');
const { inert, oneLine } = require('./7663199');         // a text made safe to stand in an intent: no sign in it references anything

const { INTENT_DROPDOWN, MENTION } = require('../ids');
const N = Number;
const BORN = { app: 'AIEdit', skill: 'Skill' };
const MOST = require('../numbers')({ hour: 'AIEditsAnHour', say: 'CharactersAskedOfAIEdit', out: 'CharactersInANewVersion', title: 'CharactersInTheTitleOfAnEdit',
  models: 'ModelsForOneEdit', inside: 'IntentsEditedAtOnce', words: 'CharactersEditedAtOnce', replies: 'RepliesReadForAnEdit',
  reply: 'CharactersOfAReplyInAnEdit', said: 'CharactersOfAllRepliesInAnEdit', own: 'SkillsOfferedForAnEdit' });

/* ---------- what needs no database ---------- */
/** The intents inside an intent, as a model is shown them: each under the line INTENT and its number. @param {string[]} texts */
const numbered = texts => texts.map((t, i) => 'INTENT ' + (i + 1) + '\n' + t).join('\n\n');
/** ...and what it sent back, taken apart again: Map(number → its words). One it left out stays as it is. @param {string} raw */
function apart(raw) {
  const out = new Map(); let at = 0, lines = [];
  const put = () => { const t = lines.join('\n').trim(); if (at && t && !out.has(at)) out.set(at, t); };
  for (const l of V.unwrapped(raw).split('\n')) { const m = /^[ \t]*(?:#+[ \t]*|\*\*)?INTENT[ \t]+(\d{1,3})(?:\*\*)?[ \t]*:?[ \t]*$/.exec(l); if (!m) { lines.push(l); continue; } put(); at = N(m[1]); lines = []; }
  put();
  return out;
}
/** A skill of a member's or a space's as something to ask for: what it is called, when it applies, and what a model is told. @param {string} text */
function asked(text) {
  const lines = V.laid(text).words.split('\n'), gap = lines.findIndex((l, i) => i && !l.trim()), name = oneLine(lines[0], 60);
  const how = (gap < 0 ? lines.slice(1) : lines.slice(gap + 1)).join('\n').trim();
  return { name, about: gap < 0 ? '' : oneLine(lines.slice(1, gap).join(' '), 200), how: how || name };
}

/**
 * @param {any} at `versions`: apps/7775451.js, made; `offers`: what others propose (apps/7775451.offers.js); `tree`: an intent and the intents it leads to on lines of their own; `under`: what stands under an entity
 */
module.exports = ({ q, ai, pub, under, versions, tree, readers, offers: proposed = { words: async () => null, among: async () => new Map() }, log = () => {} }) => {
  const { Say } = pub;
  const known = () => made('the entities of AI Edit', async () => { const at = await idsOf(q, [BORN.app, BORN.skill]), id = N(at.aiedit) || 0; const [u] = id ? await mench.entities(q, { id }, `handle, coalesce(nullif(name, ''), handle) AS name`) : []; return { app: id, skill: N(at.skill) || 0, handle: u ? u.handle : '', name: u ? u.name : '' }; });
  const ready = async () => { const k = await known(); if (!k.app) throw new Say(Sx('SayAIEditIsNotSetUpOnThisMenchYet597k', "{AI Edit} is not set up on this {Mench} yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  const pressed = often(() => MOST.hour);                                 // the new versions a member asked for this hour
  const modelOf = async (me, to) => { const d = await ai.resolveModel(me, to); if (!d) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItIsMadeW24n6', "Connect {an AI model} with your own key first: it is made with it")); return d; };
  const titleOf = n => oneLine(n.words.split('\n')[0].replace(/[@#]/g, ''), MOST.title);
  const shown = n => ({ intent: n.row.hashtag, title: titleOf(n), words: n.words, kept: [...n.head, ...n.tail].map(l => l.trim()).filter(Boolean), version: N(n.row.version), mine: n.mine });

  // the intents inside an intent that this member may change, each led to on a line of its own, in the order a reader meets them
  async function insideOf(site, me, n) {
    const t = await tree(site, n.row.hashtag, me), out = []; let words = n.words.length;
    for (const p of (t ? t.intents : []).slice(1)) {
      if (p.closed) continue;
      const x = await versions.intentOf(me, p.hashtag).catch(() => null); if (!x || !x.mine || !x.words.trim()) continue;
      if (out.length >= MOST.inside - 1 || words + x.words.length > MOST.words) return { intents: out, cut: true };
      words += x.words.length; out.push(x);
    }
    return { intents: out, cut: false };
  }

  /* What can be asked: the entities under @AIEdit that a skill says what to tell a model for, then the member's own skills that reference @AIEdit, and
     the ones of the spaces they open, where whoever ran the space wrote them: [{ id, handle, name, cover, about, of, replies }]; `how` is told to a model alone */
  async function optionsOf(k, me) {
    const all = (await under(k.app)).filter(u => skill.about(u.id)).map(u => ({ id: N(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '', about: u.about || u.bio || '', replies: skill.asks(u.id).has('replies') }));
    if (!k.skill) return all;
    const at = await spaces.of(me), opens = [...at.opens], rows = await mench.intents(q, { body: mench.SOME, if: `EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = :skill AND s.entity_type = ${MENTION} AND s.entity_out IS NULL AND s.intent_out IS NULL) AND p.id IN (SELECT a.intent_in FROM mench.active_links a WHERE a.entity_in = :app AND a.entity_type = ${MENTION} AND a.entity_out IS NULL AND a.intent_out IS NULL AND coalesce(a.value, '') = '')`, given: { skill: k.skill, app: k.app, opens } }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, ARRAY(SELECT t.entity_in FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = ANY(:opens::bigint[]) AND t.entity_out IS NULL AND t.intent_out IS NULL) AS spaces', 'p.id', 200);
    for (const p of rows) {
      if (skills.isCore(N(p.id)) || all.length >= MOST.own) continue;
      let of = '';                                           // whose it is: a space's, where an administrator of it wrote it
      if (N(p.creator) !== N(me.id)) { for (const t of p.spaces || []) if (!of && (await spaces.ran(N(t)))(N(p.creator), N(p.version))) of = (spaces.held().byId.get(N(t)) || {}).name || ''; if (!of) continue; }
      const text = await ai.readAs(p, me); if (!text) continue;
      const a = asked(text), c = skills.compile(a.how); if (!a.name || c.error) continue;
      all.push({ id: N(p.id), handle: p.hashtag, name: a.name, cover: '', about: a.about, of: of || undefined, replies: c.names.has('replies'), how: c.nodes });
    }
    return all;
  }
  // what was replied to an intent, and to those replies, the oldest first: those whoever reads the intent may read, since what they say goes into it. A version offered of it is no reply to it
  async function repliesTo(k, me, n) {
    const rows = await q(`WITH RECURSIVE d AS (SELECT l.intent_in AS id, 1 AS deep FROM mench.active_links l WHERE l.intent_out = $1 AND l.entity_type = ANY($2::bigint[]) AND l.intent_in IS NOT NULL
        UNION SELECT l.intent_in, d.deep + 1 FROM d JOIN mench.active_links l ON l.intent_out = d.id AND l.entity_type = ANY($2::bigint[]) AND l.intent_in IS NOT NULL WHERE d.deep < 3)
      SELECT p.id, p.hashtag, p.body, p.entity_creator AS creator, coalesce(nullif(u.name, ''), u.handle) AS name FROM (SELECT DISTINCT id FROM d) x JOIN mench.active_intents p ON p.id = x.id JOIN mench.active_entities u ON u.id = p.entity_creator
       WHERE p.body IS NOT NULL AND p.id <> $1 AND NOT EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_in = $3 AND a.entity_out IS NULL AND a.intent_out IS NULL) ORDER BY p.id DESC LIMIT ${MOST.replies}`, [n.row.id, ANSWERS, k.app]);
    const out = [], may = await readers.tells(await readers.everyone({ id: n.row.id }), rows.map(r => r.id)); let left = MOST.said;
    for (const r of rows) if (may.has(N(r.id))) { const t = await ai.readAs(r, me), words = t ? V.laid(t).words.trim().slice(0, MOST.reply) : ''; if (!words || words.length > left) continue; left -= words.length; out.unshift(oneLine(r.name, 60) + ': ' + words); }
    return out;
  }

  // The window as it opens: the intent, what can be asked, and who would write. Nothing is asked of a model, nothing is written
  async function open(site, me, body) {
    const k = await ready(), n = await versions.intentOf(me, body.intent), [options, choices, d, t, replied] = await Promise.all([optionsOf(k, me), ai.modelChoices(me).catch(() => []), ai.resolveModel(me, '').catch(() => null),
      n.mine ? tree(site, n.row.hashtag, me).catch(() => null) : null, mench.links(q, { intent_out: n.row.id, entity_type: ANSWERS }, 'count(*)::int AS n')]);
    if (!n.words.trim()) throw new Say(Sx('SayThatIntentHasNoWordsToWorkOn', "That {intent} has no words to work on"));
    return { ok: true, app: k.handle, intents: [shown(n)], mine: n.mine, inside: t ? t.intents.slice(1).filter(p => !p.closed).length : 0, replies: N(replied[0] && replied[0].n) || 0, options: options.map(({ how, ...o }) => o),
      connected: !!d, choices, dflt: d ? { handle: d.handle, name: d.name } : null, most: { say: MOST.say, models: MOST.models } };
  }
  // ...with the intents inside it
  async function inside(site, me, body) {
    const n = await versions.intentOf(me, body.intent), i = await insideOf(site, me, n);
    return { ok: true, intents: [n, ...i.intents].filter(x => x.mine).map(shown), cut: i.cut };
  }
  // ...and on a version somebody offered as a reply to an intent of the member's: the intent, and the words offered
  async function offer(site, me, body) {
    const r = await versions.intentOf(me, body.intent), to = await mench.links(q, { with: { p: 'intent_out' }, intent_in: r.row.id, entity_type: ANSWERS }, 'p.hashtag', 'l.id');
    for (const t of to) {
      const n = await versions.intentOf(me, t.hashtag).catch(() => null); if (!n || !n.mine) continue;
      const [by] = await mench.entities(q, { id: r.row.creator }, `handle, coalesce(nullif(name, ''), handle) AS name`);
      const its = await proposed.words(r.row.id, r.text); return { ...(await open(site, me, { intent: t.hashtag })), offered: { intent: r.row.hashtag, by: by || { handle: '', name: '' }, text: its !== null ? its : V.revived(r.words, V.refsOf(n.words)) } };      // (what a person proposes may name more than the intent does now: whoever says yes to it reads it first)
    }
    throw new Say(Sx('SayThatIsNoVersionOfAnIntentOfYours', "That is no {version} of {an intent} of yours"));
  }

  /* New versions by one model: one question, with the member's key. `so`: the words so far of each intent, where the member goes on
     from a version. What came back is kept as an intent by that model, limited to the member, and handed to them to read and pick from */
  async function make(site, me, body) {
    const k = await ready(), first = await versions.intentOf(me, body.intent), intents = [first, ...(body.inside ? (await insideOf(site, me, first)).intents : [])].filter(n => n === first || n.mine);
    const many = intents.length > 1, d = await modelOf(me, body.to), opt = body.option ? (await optionsOf(k, me)).find(o => o.id === N(body.option)) : null, say = oneLine(body.say, MOST.say);
    if (body.option && !opt) throw new Say(Sx('SayThatIsNotSomethingAIEditCanBeAskedOpenItAgai59ci', "That is not something {AI Edit} can be asked. Open it again"));
    if (!opt && say.length < 3) throw new Say(Sx('SayChooseWhatToDoWithTheIntentOrSayItInYourOwnW94dm', "Choose what to do with the {intent}, or say it in your own words"));
    if (!first.words.trim() && !many) throw new Say(Sx('SayThatIntentHasNoWordsToWorkOn', "That {intent} has no words to work on"));
    const replied = opt && opt.replies ? await repliesTo(k, me, first) : [];
    if (opt && opt.replies && !replied.length) throw new Say(Sx('SayNobodyHasRepliedYet', "Nobody has replied yet"));
    const values = { replies: replied.join('\n\n') }, tell = !opt ? '' : opt.how ? skills.render(opt.how, values) : skill.about(opt.id, values);
    const so = new Map((Array.isArray(body.so) ? body.so : []).slice(0, MOST.inside).map(x => [String(x && x.intent).toLowerCase(), String(x && x.text || '').slice(0, MOST.out)]));
    const work = intents.map(n => { const was = V.masked(n.words), now = so.get(n.row.hashtag.toLowerCase()), on = now !== undefined && now.trim() !== n.words.trim() ? V.masked(now, was.lines) : null;
      return { n, was: was.text, now: on ? on.text : '', lines: on ? on.lines : was.lines, had: new Set([...V.refsOf(n.words), ...(on ? V.refsOf(now) : [])]) }; });
    const ask = many ? skill.both('WriteNewVersionsOfTheNotesInsideANote', { 'to do': tell, 'own words': say, intents: numbered(work.map(w => w.now || w.was)) })
      : skill.both('WriteANewVersionOfANote', { 'to do': tell, 'own words': say, title: titleOf(first).replace(/"/g, "'"), words: work[0].was, 'so far': work[0].now });
    const what = opt ? opt.name : oneLine(say, 60); let out = [];
    const wrote = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', words: true, may: () => pressed(me.id), ...ask, limits: [';@' + me.id], refs: [k.handle], title: Sx('Say53jh', "{}, {}: {}", k.name, what, titleOf(first) || '-'),
      reshape: raw => {
        const said = many ? apart(raw) : new Map([[1, raw]]);
        out = work.map((w, i) => said.has(i + 1) ? { intent: w.n.row.hashtag, text: V.read(said.get(i + 1), w.lines, w.had, MOST.out) } : null).filter(x => x && x.text.length > 1);
        return inert(many ? numbered(out.map(x => x.text)) : (out[0] || { text: '' }).text);
      } });
    log('member ' + me.id + ' had #' + first.row.hashtag + ' written again (' + (opt ? opt.handle : 'in their own words') + (many ? ', ' + out.length + ' of ' + intents.length + ' intents' : '') + ') as #' + wrote.hashtag);
    return { ok: true, intents: out, draft: wrote.hashtag, by: wrote.by, asked: what, cost: wrote.cost };
  }
  // What the member kept, saved: a new version of each intent whose words changed, and where they came from
  async function save(site, me, body) {
    const saved = [], failed = [];
    for (const n of (Array.isArray(body.intents) ? body.intents : []).slice(0, MOST.inside)) {
      const r = await versions.save(site, me, { intent: n && n.intent, version: n && n.version, text: n && n.text, from: body.from }).catch(e => { if (!(e instanceof Say)) throw e; return { ok: false, error: e.message }; });
      if (!r.ok) failed.push({ intent: String(n && n.intent || ''), error: r.error }); else if (!r.same) saved.push(r.hashtag);
    }
    if (!saved.length && failed.length) throw new Say(failed[0].error);
    return { ok: true, saved, failed, interactions: saved.length };
  }
  const DO = { open, inside, offer, make, save };
  async function act(site, me, body) {
    mayUse(me); body = body && typeof body === 'object' ? body : {};
    if (!Object.hasOwn(DO, body.do)) throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
    return DO[body.do](site, me, body);
  }
  /* Which of these intents offer the reader a new version of an intent of theirs: replies that reference @AIEdit with what was asked, to an intent they
     wrote. Map(intent → { to: that intent's hashtag, taken }) */
  async function offers(me, ids) {
    const k = await known(); if (!me || !k.app || !ids.length) return new Map();
    const rows = await mench.links(q, { with: { p: 'intent_out' }, intent_in: ids, entity_type: ANSWERS, 'p.entity_creator': me.id, if: `EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = l.intent_in AND a.entity_in = :app AND a.entity_type = ${MENTION} AND a.entity_out IS NULL AND a.intent_out IS NULL AND a.value <> '')`, given: { app: k.app, chose: V.CHOSE } }, 'DISTINCT ON (l.intent_in) l.intent_in AS id, p.hashtag, EXISTS (SELECT 1 FROM mench.active_links v WHERE v.entity_type = :chose AND v.intent_in = p.id AND v.intent_out = l.intent_in) AS taken', 'l.intent_in, l.id');
    return new Map(rows.map(r => [N(r.id), { to: r.hashtag, taken: r.taken || undefined }]));
  }
  return { act, offers, MOST };
};
Object.assign(module.exports, { BORN, MOST, numbered, apart, asked, INTENT_DROPDOWN });
