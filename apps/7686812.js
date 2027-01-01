// Mass Edit Links: "When I go on a certain entity and that entity is referenced in many intents, as long as I'm the admin of that
// entity and also the admin of the intents, I should be given an option to mass edit ... that would open up a modal of that
// entity and all the intents that that entity has been explicitly referenced in. A text field with their value showing would
// allow me to quickly edit those values in one go and then save them all."
//
// A link from an intent to an entity carries a value only when the intent names the entity at the start of a line: the rest of that
// line is the value ("@FixedPayoutCAD 90"). A value is changed where it is written, in the intent's words, so saving here is
// an edit of each intent, by the member, through the same publishing as the Intent Editor: the line keeps its reference and
// takes the new value, and nothing else in the intent changes. An intent whose edit would change anything but those values is
// left as it was and named, with the reason.
//
// Who: the member may change the entity (whoever may change any, the entity itself, the maker of a space: the Entity Editor's rule)
// and may change the intent (its author, whoever may change any, a task's admins: the Intent Editor's rule, asked again by
// publishing). A limited intent is listed only for a reader who may open it. And the window itself is for whoever may take the key
// action @MayMassEditLinks: everybody else changes a value in the intent that says it.
//
// Templates and booked tasks are told apart (`kind`): "@FixedPayoutCAD 110" stands in the template of a cleaning and in every cleaning
// booked from it, and a new price for the one is not to rewrite the other.
//
// A change can be said once for all of them (`work`): "+5", or in words, "raise every price by 5, and the studios by 10". Words are put into rules by an AI model of the member's own (7686812.rule.js), and what
// those make of each value stands in the window, where it is looked at before anything is saved. An AI model that answers a member proposes the same (7686812.acts.js): each change is listed before the yes.
'use strict';
const mench = require('../interactions'), born = require('../born'), given = require('../given'); const { may, needs } = require('../rights');
const Sx = require('../say');
const Mench = require('../engine/mench.js'), rules = require('./7686812.rule'), skill = require('../skills').reads({ PutAChangeOfManyIntoRules: { needs: ['entity', 'asked', 'rows'], may: ['more'], both: true } });

const MAY = require('../numbers')({ listed: 'ValuesListedAtOnce', saved: 'ValuesSavedAtOnce', value: 'CharactersInAValue', said: 'CharactersAskedOfAIEdit' });                                            // intents listed at once; the next ones a press away

// A value as one line: what a line can hold
const clean = v => String(v ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim().slice(0, MAY.value);

// The lines of an intent's words that give this entity a value, in order: the k-th is the one a change names. A reference to it
// anywhere else (inside a sentence) gives no value and is counted as `inline`. `typed(sign, prefix)` says whether
// Mench has a type for a reference written that way; one it has none for is words. `names`: its line names another entity
// or intent after it, which a new value would take away, so it is not changed here.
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
// was made against, or { names } when the line names more than this entity.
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

module.exports = ({ pool, q, pub, Refuse, source, read, named, lookup, TITLE_PLAIN, owns = async () => false, adminOf = async () => false, GRANT, ai = null, log = () => {} }) => {
  const N = Number, { Say } = pub, ACTION = 'MayMassEditLinks';
  const typing = async () => {
    const t = await pub.types(q);
    return { typed: (sign, prefix) => !!t.ref[sign] && t.ref[sign].has(prefix), at: [...t.ref['@'].values()].map(x => x.id) };
  };
  const findEntity = async handle => {
    const h = String(handle ?? '').trim().replace(/^@/, '');
    if (!/^[A-Za-z0-9]{1,55}$/.test(h)) return null;
    const [u] = await mench.entities(q, { named: h }, 'id, handle, name, cover');
    return u || null;
  };
  // the Entity Editor's rule: whoever may change any, the entity itself, or the maker of a space
  const any$ = me => may(me, 'MayChangeIntents'), mayEntity = async (me, u) => !!me && (may(me, 'MayChangeEntities') || me.id === N(u.id) || !!(await owns(me, u).catch(() => false)));
  // the intents that reference it that this member may change, as SQL: whoever may change any, them all; anyone else their own and those
  // that name them with _@ (a task's admins, asked again for each). $1 the entity, $2 the reference types, $3 whether any,
  // $4 the member, $5 the _@ type
  const MINE = `($3 OR p.entity_creator = $4 OR EXISTS (SELECT 1 FROM mench.active_links g WHERE g.intent_in = p.id AND g.entity_type = $5 AND g.entity_in = $4 AND g.entity_out IS NULL AND g.intent_out IS NULL))`;
  const REFS = `SELECT l.intent_in FROM mench.active_links l WHERE l.entity_in = $1 AND l.entity_type = ANY($2) AND l.entity_out IS NULL AND l.intent_out IS NULL`;

  // Which of these intents are a task with a day ('day': it starts or is due on one, as a booked cleaning does), and which a template
  // ('template': a task with no day, given to nobody, the kind others are made from). Whatever is neither is not named.
  async function kinds(ids) {
    const E = await born.idsOf(q, ['todo', 'StartAfter', 'DueDate']), todo = N(E.todo) || 0, days = [E.startafter, E.duedate].map(N).filter(Boolean), out = new Map();
    if (!todo || !ids.length) return out;
    const says = new Map(ids.map(id => [N(id), new Set()]));
    for (const l of await mench.links(q, { intent_in: ids, entity_out: mench.NONE, intent_out: mench.NONE, if: '(l.entity_in = ANY(:named::bigint[]) OR ' + given.WORKS('l') + ')', given: { named: [todo, ...days] } }, 'l.id, l.intent_in, l.entity_in, l.entity_type AS type, l.value'))
      says.get(N(l.intent_in)).add(N(l.entity_in) === todo ? 'task' : days.includes(N(l.entity_in)) ? (String(l.value || '').trim() ? 'day' : '') : given.works(l) ? 'given' : '');
    for (const [id, s] of says) if (s.has('task')) { if (s.has('day')) out.set(id, 'day'); else if (!s.has('given')) out.set(id, 'template'); }
    return out;
  }

  // Whether the dropdown offers it on this entity's page: the member may change the entity and at least one intent references it
  // that they may change.
  async function any(me, u) {
    if (!me || me.viaKey || !may(me, ACTION) || !(await mayEntity(me, u))) return false;
    const { at } = await typing();
    return (await q(`SELECT 1 FROM (${REFS}) l JOIN mench.active_intents p ON p.id = l.intent_in WHERE ${MINE} LIMIT 1`, [N(u.id), at, any$(me), me.id, GRANT])).length > 0;      // (from the references, which are few, to the intents: an entity with a hundred thousand others under it is not gone through)
  }

  // The window: the entity, and each intent that references it, newest first, with the value of every line that gives it one.
  async function list(site, me, handle, before) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    needs(me, ACTION);
    const u = await findEntity(handle);
    if (!u) return null;
    if (!(await mayEntity(me, u))) throw new Refuse(Sx('SayOnlyWhoeverMayChangeChangesTheValuesOfItsLin0gqi', "Only whoever may change @{} changes the values of its {links}", u.handle));
    const { typed, at } = await typing();
    const cut = /^\d{1,18}$/.test(String(before || '')) ? ` AND p.id < ${N(before)}` : '';
    const rows = await q(`SELECT p.id, p.hashtag, p.body, p.entity_creator AS creator, ${TITLE_PLAIN('p.body')} AS title FROM mench.active_intents p
      WHERE p.id IN (${REFS}) AND ${MINE}${cut} ORDER BY p.id DESC LIMIT ${MAY.listed + 1}`, [N(u.id), at, any$(me), me.id, GRANT]);
    const more = rows.length > MAY.listed ? String(rows[MAY.listed - 1].id) : null, page = rows.slice(0, MAY.listed);
    // an intent this member did not write, and may not change as any, is theirs to change only as a task's admin
    const keep = [];
    for (const p of page) if (any$(me) || N(p.creator) === me.id || await adminOf(me, p).catch(() => false)) keep.push(p);
    const { bodies, limited } = await read(keep, me);
    const open = keep.filter(p => bodies.get(String(p.id)) !== null && bodies.get(String(p.id)) !== undefined);      // limited and not this reader's to open: not listed
    const [names, kind] = await Promise.all([lookup([...open.map(p => bodies.get(String(p.id))), ...open.map(p => p.title || '')]), kinds(open.map(p => N(p.id)))]);
    const intents = open.map(p => {
      const text = named(bodies.get(String(p.id)), names).replace(/^\n+/, ''), v = valueLines(text, u.handle, typed);
      return { hashtag: p.hashtag, title: named(p.title || '', names).slice(0, 160), limited: limited.has(String(p.id)) || undefined, mine: N(p.creator) === me.id || undefined, kind: kind.get(N(p.id)),
        lines: v.lines.map((l, k) => ({ k, mark: l.prefix + '@', value: l.value, names: l.names || undefined })), inline: v.inline || undefined };
    });
    const out = { ok: true, entity: { handle: u.handle, name: u.name || '', cover: u.cover || '' }, intents, more, most: MAY.saved };
    if (!cut) {
      const [all] = await mench.links(q, { entity_in: N(u.id), entity_type: at, entity_out: mench.NONE, intent_out: mench.NONE }, 'count(DISTINCT l.intent_in) AS n');
      out.total = N(all.n);                                    // every intent that references it, whoever may change it
    }
    return out;
  }

  // Saving: { changes: [{ intent, k, was, value }] }. Each intent is edited once, with all of its changes, as the member.
  async function save(site, me, handle, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    needs(me, ACTION);
    const u = await findEntity(handle);
    if (!u) throw new Say(Sx('SayNoLongerExists75oh', "@{} no longer exists", String(handle || '').replace(/^@/, '')));
    if (!(await mayEntity(me, u))) throw new Refuse(Sx('SayOnlyWhoeverMayChangeChangesTheValuesOfItsLin0gqi', "Only whoever may change @{} changes the values of its {links}", u.handle));
    const { typed } = await typing();
    const byIntent = new Map();
    for (const c of Array.isArray(body && body.changes) ? body.changes : []) {
      const tag = String((c && c.intent) ?? '').replace(/^#/, ''), k = N(c && c.k);
      if (!/^[A-Za-z0-9]{1,55}$/.test(tag) || !Number.isInteger(k) || k < 0 || k > 999) continue;
      const value = clean(c.value);
      // a value is words: one that names an entity or an intent would add a link, which is the Intent Editor's to do
      if (Mench.tokenize(' ' + value)[0].segs.some(s => s.ref && typed(s.sign, s.prefix))) throw new Say(Sx('SayAValueHereCannotNameAnEntityOrAnIntentChange3e7t', "A value here cannot name {an entity} or {an intent}: \"{}\". Change that line in the {Editor}", value.slice(0, 80)));
      const key = tag.toLowerCase();
      if (!byIntent.has(key)) byIntent.set(key, { tag, edits: new Map() });
      byIntent.get(key).edits.set(k, { k, was: String(c.was ?? ''), value });
    }
    if (!byIntent.size) throw new Say(Sx('SayNothingWasChanged', "Nothing was changed"));
    if (byIntent.size > MAY.saved) throw new Say(Sx('SayThatIsMoreThanAtOnceDoItInParts3e9s', "That is more than {} at once. Do it in parts", MAY.saved));
    const out = { ok: true, done: 0, values: 0, same: 0, interactions: 0, skipped: [] };
    const skip = (tag, why) => out.skipped.push({ intent: tag, why });
    const differ = Sx('SayItsTextAndItsLinksDifferOpenItInTheEditor6wo1', "Its text and its {links} differ. Open it in the {Editor}");
    const mine = x => x.sign === '@' && String(x.name).toLowerCase() === u.handle.toLowerCase();
    for (const { tag, edits } of byIntent.values()) {
      try {
        const s = await source(site, tag, me);                // its author, whoever may change any, or a task's admin, who may open it
        if (!s) { skip(tag, Sx('SayNotYoursToChange', "Not yours to change")); continue; }
        const r = rewrite(s.text, u.handle, typed, [...edits.values()]);
        if (r.stale) { skip(tag, Sx('SayItChangedSinceThisWindowOpenedOpenItAgain6bo0', "It changed since this window opened. Open it again")); continue; }
        if (r.names) { skip(tag, Sx('SayItsLineNamesMoreThanChangeItInTheEditor5t32', "Its line names more than @{}. Change it in the {Editor}", u.handle)); continue; }
        if (!r.changed) { out.same++; continue; }
        // the edit may change these values and nothing else: as many of its links taken away as written again, all of them this entity's
        const pv = await pub.preview(q, r.text, me, String(s.id)), fresh = pv.refs.filter(x => x.state === 'new');
        const was = pv.problems.length ? await pub.preview(q, s.text, me, String(s.id)) : null;      // a word that is no reference was there before: it is not this change's
        if (!pv.editing || pv.language || (pv.problems.length && (!was || was.problems.join('\n') !== pv.problems.join('\n')))
          || pv.removes.length !== r.changed || fresh.length !== r.changed || !pv.removes.every(mine) || !fresh.every(mine)) { skip(tag, differ); continue; }
        const w = await pub.publish(pool, q, { site, me, text: r.text, edit: String(s.id) });
        out.done++; out.values += r.changed; out.interactions += w.interactions || 0;
      } catch (e) {
        if (!(e instanceof Say)) throw e;
        skip(tag, e.message);
      }
    }
    log('member ' + me.id + ' changed ' + out.values + ' values of @' + u.handle + ' in ' + out.done + ' intents (' + out.interactions + ' interactions), ' + out.skipped.length + ' left as they were');
    return out;
  }

  /* A change said once, for the values the window shows (`kind`: templates or booked tasks alone): { says } in a sentence, or { rule } as 7686812.rule.js writes one. Nothing is saved: what each value would become is given back,
     { ok, of: how many values there are, changes: [{ intent, title, k, was, value }], says: what was understood, in words, by: the model that was asked } */
  async function work(site, me, handle, { says = '', rule = '', kind = '' } = {}) {
    const asked = clean(rule || says).slice(0, MAY.said); if (!asked) throw new Say(Sx('SaySayWhatToChangeFirst', "Say what to change first")); const rows = []; let before = '', u = null;
    do { const r = await list(site, me, handle, before); if (!r) throw new Say(Sx('SayNoLongerExists75oh', "@{} no longer exists", String(handle || '').replace(/^@/, ''))); u = r.entity; before = r.more;
      for (const p of r.intents) if (!kind || p.kind === kind) for (const l of p.lines) if (!l.names) rows.push({ n: rows.length + 1, intent: p.hashtag, title: p.title || '#' + p.hashtag, k: l.k, value: l.value }); } while (before);
    if (!rows.length) throw new Say(Sx('SayNoneOfItsValuesIsYoursToChange', "None of its values is yours to change")); let all = rules.readRules(String(rule || says).slice(0, 2000)), by = '';
    if (!all.length && says && ai) {
      const shown = rows.slice(0, MAY.listed), told = skill.both('PutAChangeOfManyIntoRules', { entity: u.name || u.handle, asked, rows: shown.map(x => x.n + ' | ' + x.title.slice(0, 120) + ' | ' + x.value.slice(0, 80)).join('\n'), more: rows.length > shown.length ? rows.length - shown.length : '' });
      const d = await ai.smallest(me, told.text.length, true); if (!d) throw new Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstOrWrite517pyq', "Connect {an AI model} with your own key first, or write +5, -10%, =95 or ~5 (to the nearest 5)"));
      let why = ''; await ai.aside(site, me, { system: told.system, text: told.text, app: d.app.handle, model: d.h.model, refs: [u.handle], limits: [';@' + me.id], title: Sx('SayChangeTheValuesOf7s92', "Change the values of {}", u.name || u.handle), reshape: raw => { all = rules.readRules(raw); why = clean(rules.plain(raw)).slice(0, 300); return all.map(r => r.line).join('\n') || why; } });
      if (!all.length) throw new Say(why ? Sx('SayThatWasNotUnderstood5jtf', "That was not understood: {}", why) : Sx('SayThatWasNotUnderstoodSayItInOtherWords56my', "That was not understood. Say it in other words")); by = d.h.model;
    }
    if (!all.length) throw new Say(Sx('SayWrite51095Or5ToTheNearest52xxc', "Write +5, -10%, =95 or ~5 (to the nearest 5)"));
    const changes = rules.worked(all, rows); return { ok: true, of: rows.length, rule: all.map(r => r.line).join('\n'), changes: changes.map(({ intent, title, k, value, to }) => ({ intent, title, k, was: value, value: to })), says: [...new Set(all.map(r => rules.sayHow(r.how)))].join('; '), by: by || undefined };
  }

  return { any, list, save, work, get MOST() { return MAY.listed; }, get SAVE_MOST() { return MAY.saved; } };
};
require('../numbers').live(module.exports, { valueLines, rewrite, clean, get MOST() { return MAY.listed; }, get SAVE_MOST() { return MAY.saved; } });
