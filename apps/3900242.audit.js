// App 3900242 on mench.com: Listings (@Listings). Audit Data (@AuditData), of its tab Editor: the cells of the listings shown, read by an AI model of whoever asks, by the audit skills.
// What Mench is, in full: https://mench.com/about
'use strict';
/* An audit skill is a skill like any other (apps/7704290.js) that references @AuditData: "Keep the title between 20 and 50 characters", "Name no deposit or fee the listing does not charge". Whoever may write a skill
   writes one, whoever may change it changes it, and it holds where the skills of an app hold (`inPlay` there): in a space whose runner wrote it or said yes to it, or on Mench itself. Which cells one is about is said by what
   else it references:

     a field of a listing, a custom field     the column of that field, in whichever sheet it stands
     the kind @ListingCustomFields            every custom field
     none of these                            every field of the listing itself: the sheets Content, Financials, Property and Check-in

   So nobody says which sheet a skill is for: it is told where a column it is about is shown. A custom field is read by no skill that does not name it, or its kind. The ticks of the Checklist are not audited.

   It is asked at its member's own press alone, signed in on the site, with their own key: their default AI model, or the one they choose in the window (apps/3900242.page.audit.js). A few listings to a question
   (@ListingsAuditedAtOnce). Of each the model is shown the cells of the sheet that is open as they stand on the page, what was changed there and is not saved among them, and as facts what the same listing says in its other
   fields and which amenities it has. What it is told is a skill on Mench, #AuditWhatListingsSayOneCellAtATime: nothing is read before whoever runs Mench said yes to it.

   What comes back is only read. A finding names a listing, a cell and a skill by the numbers they were shown with, says what is wrong, and what the cell is to say. Each fix is looked at as Save would look at it (`act`
   of apps/3900242.editor.js, which sends nothing unless it is confirmed): one the PMS would not take is no fix, and neither is one for a cell its member may not change. Nothing of a listing is written here. The page puts
   what its member leaves ticked into the cells, as changes that are not saved, and only Save sends them. What the model answered is kept as an intent of that model with what it took, for its member alone, as every answer
   of an AI model is: it references @AuditFindings and the listings it read, and says what was found in each. (Not @AuditData, which is what a skill references: what is in play there is looked for among all that does.) */
const mench = require('../interactions'), often = require('../often');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const { MENTION } = require('../ids'), { objectOf } = require('./7704294.asks'), { oneLine, whole } = require('./7663199'), { PARTS } = require('./3900242.editor'), SHEETS = require('./3900242.menus').EditorParts;
const TOLD = 'AuditWhatListingsSayOneCellAtATime', skills$ = require('../skills'), skill = skills$.reads({ [TOLD]: { may: 'sheet, today', lists: { skills: 'number, title, says, fields?', listings: 'number, name', 'listings.cells': 'cell, field, characters, most?, number?, read only?, says', 'listings.facts?': 'field, says' },
  holds: ['"findings"', '"listing"', '"cell"', '"skill"', '"wrong"', '"fix"'], both: true } });      // what the model is told, as Mench has it
const MAY = require('../numbers')({ once: 'ListingsAuditedAtOnce', hour: 'AuditQuestionsAnHour', cell: 'CharactersOfACellAuditDataReads', fact: 'CharactersOfAFactAuditDataIsShown', skills: 'AuditSkillsInOneQuestion' });
const N = Number, OWN = 'Listings', HAS = 'Amenities', BORN = { audit: 'AuditData', found: 'AuditFindings' }, WRONG = 300, NUMBERS = new Set(['number', 'whole']), low = h => String(h ?? '').toLowerCase();

/** Whether a skill is about a column. It names the column's field; or the column is a custom field and it names their kind; or the column is a field of the listing itself and the skill names no column and no kind at
    all. A column of ticks is about nothing here. `names`: the entities the skill references; `kinds`: a kind → its entity; `known`: every entity that is a column of a sheet, or the kind of one that is no field of the listing itself
    @param {{ names: Set<number> }} s @param {{ e: number, p: string, is?: string }} c @param {Map<string, any>} kinds @param {Set<number>} known */
const covers = (s, c, kinds, known) => c.is !== 'marks' && (s.names.has(N(c.e)) || (c.p === OWN ? ![...s.names].some(id => known.has(id)) : s.names.has(N(kinds.get(c.p)))));

/** What the model found, read: [{ l: which listing, c: which of its cells, s: which skill or -1, wrong, fix: what the cell is to say, where it said so }], each by its place among what it was shown. One finding
    for a cell, the first. null where the answer cannot be read @param {any} raw @param {number[]} cells how many cells each listing was shown with @param {number} skills how many skills it was shown */
function found(raw, cells, skills) {
  const j = objectOf(raw); if (!j || !Array.isArray(j.findings)) return null; const seen = new Set(), out = [], at = v => (Number.isFinite(N(v)) && v !== null && v !== '' ? Math.round(N(v)) - 1 : -1);
  for (const f of j.findings) {
    if (!f || typeof f !== 'object') continue; const l = at(f.listing), c = at(f.cell), s = at(f.skill), wrong = oneLine(f.wrong, WRONG);
    if (!(l >= 0 && l < cells.length && c >= 0 && c < cells[l]) || !wrong || seen.has(l + ' ' + c)) continue; seen.add(l + ' ' + c);
    out.push({ l, c, s: s >= 0 && s < skills ? s : -1, wrong, fix: typeof f.fix === 'string' || typeof f.fix === 'number' ? whole(String(f.fix)) : undefined });
  }
  return out;
}

/* `editor`: the Editor of Listings (apps/3900242.editor.js): `open`, a sheet as its member reads it, and `act`, what changes come to. `engine`: the engine of the PMS (apps/3900164.js), for the kinds of what a listing holds.
   `skills.inPlay`: the skills that reference an entity, as this member reads them (apps/7704290.js). `ai`: { aside, resolveModel, modelChoices } of apps/3467924.js */
module.exports = ({ q, pub, born, editor, engine, skills, ai, log = () => {}, now = () => Date.now() }) => {
  const pressed = often(() => MAY.hour);                       // what a member asked for this hour
  const signedIn = me => { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };

  /* The audit skills that hold for this member, the oldest first: { list: [{ tag, name, says, id, names: Set(the entities it references) }], runs: the spaces they run, in which they may write one, says: the entity an
     answer references }. One that waits for a yes holds for nobody, one another member shares holds for them alone, and a loop is no skill to go by. Neither is what the model is told itself, which references
     Audit Data as they do: it is the one that says how they are read */
  async function held(me) {
    const ids = await born.idsOf(q, Object.values(BORN)), audit = N(ids[low(BORN.audit)]) || 0, says = N(ids[low(BORN.found)]) || 0; if (!audit) return { says, list: [], runs: [] };
    const got = await skills.inPlay(me, [audit]), told = low(skills$.at(TOLD)), on = (got.skills || []).filter(s => !s.waits && !s.shared && !s.runs && low(s.tag) !== told), runs = (got.spaces || []).filter(s => s.runs && !s.core).map(s => ({ handle: s.handle, name: s.name })); if (!on.length) return { says, list: [], runs };
    const its = new Map(on.map(s => [s.tag, { id: 0, names: new Set() }]));
    for (const r of await mench.links(q, { with: { p: 'intent_in' }, 'p.hashtag': on.map(s => s.tag), entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'p.id, p.hashtag, l.entity_in')) { const x = its.get(r.hashtag); if (x) { x.id = N(r.id); x.names.add(N(r.entity_in)); } }
    return { says, runs, list: on.map(s => ({ tag: s.tag, name: s.name, says: s.how || s.when || '', ...its.get(s.tag) })).sort((a, b) => a.id - b.id) };
  }
  /* What an audit of one sheet goes by: the sheet that is open (`sheet`) among all of them (`all`, by what each part is called in an address), the skills that are about a column of it (`told`), the columns they are about
     (`cols`, as places among the sheet's), and for a skill the names of the columns it names (`fields`: '' where it names none, and is about every field of the listing itself). The columns are the ones the page shows
     before anybody asks for more: those some listing holds something in, and the fields of the listing itself that can be changed */
  async function look(me, { part = '', genie = '', active = '' } = {}) {
    const at = Object.hasOwn(PARTS, part) ? part : Object.keys(PARTS)[0], what = { genie: ['on', 'off'].includes(genie) ? genie : '', active: ['active', 'inactive'].includes(active) ? active : '' };
    const [all, { list, runs, says }] = await Promise.all([Promise.all(Object.keys(PARTS).map(async k => [k, await editor.open(me, { ...what, part: k })])).then(Object.fromEntries), held(me)]), sheet = all[at];
    if (!sheet || !Array.isArray(sheet.rows) || !Array.isArray(sheet.cols)) return { at, all, sheet: null, told: [], cols: [], runs, says, fields: () => '' };
    const kinds = (await engine.ids()).kind, known = new Set([...Object.values(all).flatMap(s => (s && s.cols) || []).map(c => N(c.e)), ...[...new Set(Object.values(PARTS).flat())].filter(k => k !== OWN).map(k => N(kinds.get(k)))].filter(Boolean));
    const is = (s, i) => covers(s, sheet.cols[i], kinds, known), shown = sheet.cols.map((c, i) => i).filter(i => sheet.cols[i].n > 0 || (sheet.cols[i].p === OWN && !sheet.cols[i].ro));
    const told = list.filter(s => shown.some(i => is(s, i))).slice(0, MAY.skills), cols = shown.filter(i => told.some(s => is(s, i)));
    return { at, all, sheet, told, cols, runs, says, fields: s => ([...s.names].some(id => known.has(id)) ? cols.filter(i => is(s, i)).map(i => sheet.cols[i].name).join(', ') : '') };
  }

  /** GET /api/listings/audit?part=&genie=&active=: what Audit Data would read of the sheet that is open. { ready: false } until whoever runs Mench said yes to what a model is told. Else the audit skills that are about the
      sheet, the oldest first, each with what it says and the columns it names; the columns they are about (`cols`, each as its kind and its key, as the sheet says them); how many listings go to one question; the spaces this
      member runs, for which they may write a skill; and who would read: the AI models they connected, and their default @param {any} me @param {{ part?: string, genie?: string, active?: string }} [query] */
  async function plan(me, query = {}) {
    signedIn(me); if (!skill.has(TOLD)) return { ok: true, ready: false };
    const [L, choices, d] = await Promise.all([look(me, query), ai.modelChoices(me).catch(() => []), ai.resolveModel(me, '').catch(() => null)]);
    return { ok: true, ready: true, part: L.at, skills: L.told.map(s => ({ tag: s.tag, name: s.name, says: s.says, fields: L.fields(s) })), cols: L.sheet ? L.cols.map(i => L.sheet.cols[i].p + ' ' + L.sheet.cols[i].k) : [], once: MAY.once, runs: L.runs, connected: !!d, choices, dflt: d ? { handle: d.handle, name: d.name } : null };
  }

  /** POST /api/listings/audit { part, genie, active, listings: [handles], now: [{ h, p, k, to }], to }: these listings of the sheet, so many at the most as go to one question, read by the AI model `to` names, or by this
      member's default. `now`: what was changed on the page and is not saved, which is read in place of what Mench holds. Gives { done: the listings that were asked for, findings: [{ h, p, k: the cell, skill: its
      hashtag, wrong, to: what the cell is to say, where there is a fix that Save would take }], long: how many cells were left out for their length, by, cost, intent: the answer as it is kept }. Nothing is written to a listing
      @param {{ id: number }} site @param {any} me @param {any} [body] */
  async function run(site, me, body = {}) {
    signedIn(me); if (!skill.has(TOLD)) throw new pub.Say(Sx('SayAuditDataReadsNothingBeforeWhoeverRunsMenchS0j03', "{Audit Data} reads nothing before whoever runs {Mench} said yes to what it tells {an AI model}"));
    const asked = [...new Set((Array.isArray(body.listings) ? body.listings : []).map(h => String(h ?? '').replace(/^@/, '')).filter(Boolean))].slice(0, MAY.once); if (!asked.length) throw new pub.Say(Sx('SayThatWasNotReadable', "That was not readable"));
    const d = await ai.resolveModel(me, String(body.to ?? '').slice(0, 60)); if (!d) throw new pub.Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItReadsYo9f6l', "Connect {an AI model} with your own key first: it reads your {listings}"));
    const L = await look(me, body), { sheet, told, cols, all } = L, none = { ok: true, done: asked, findings: [], long: 0 }; if (!sheet || !told.length) return none;
    const typed = new Map((Array.isArray(body.now) ? body.now : []).filter(x => x && typeof x === 'object').map(x => [low(x.h) + ' ' + x.p + ' ' + x.k, String(x.to ?? '')])), byH = s => new Map(s.rows.map(r => [low(r.h), r]));
    // what a cell says: what was changed on the page and is not saved, else what is on its way to the PMS or waits there, else what Mench holds
    const says = (s, r, i) => { const c = s.cols[i], k = low(r.h) + ' ' + c.p + ' ' + c.k, w = (r.w || []).find(x => x.k === i); return String(typed.has(k) ? typed.get(k) : w ? w.to : (r.v || {})[i] ?? ''); };
    const may = (r, c) => { const on = sheet.connections[r.c] || {}; return !c.ro && (on.can || []).includes(c.p) && (!!on.own || (on.lent || []).includes(c.p)); };
    // what the same listing says in the other fields of its own, and which amenities it has (a unit has those of its multi-unit): what a cell is held against. A custom field is no fact
    const others = Object.entries(all).filter(([k, s]) => k !== L.at && s && Array.isArray(s.rows) && Array.isArray(s.cols) && (PARTS[k][0] === OWN || PARTS[k].includes(HAS))).map(([k, s]) => ({ own: PARTS[k][0] === OWN, s, rows: byH(s) }));
    const facts = r => others.flatMap(({ own, s, rows }) => { const x = rows.get(low((!own && r.up) || r.h)); if (!x || !x.v) return [];
      if (own) return s.cols.map((c, i) => ({ field: c.name, says: says(s, x, i).slice(0, MAY.fact) })).filter(f => f.says);
      const has = (Array.isArray(x.v) ? x.v : Object.keys(x.v).map(N)).filter(i => s.cols[i] && s.cols[i].p === HAS).map(i => s.cols[i].name); return has.length ? [{ field: (s.kinds || {})[HAS] || HAS, says: has.join(', ').slice(0, MAY.fact) }] : []; });
    const rows = byH(sheet), its = []; let long = 0;
    for (const h of asked) { const r = rows.get(low(h)), cells = []; if (!r || !r.v) continue;
      for (const i of cols) { const c = sheet.cols[i]; if (!c.by.includes(r.c)) continue; const v = says(sheet, r, i); if (v.length > MAY.cell) long++; else cells.push({ c, says: v, may: may(r, c) }); }
      if (cells.length) its.push({ r, cells, facts: facts(r) }); }
    if (!its.length) return { ...none, long };
    const part = N(await born.idOf(q, SHEETS[L.at]).catch(() => 0)) || 0, called = new Map((await mench.entities(q, { id: [L.says, part].filter(Boolean) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u])), sheetName = (called.get(part) || {}).name || '';
    const both = skill.both(TOLD, { sheet: sheetName, today: new Date(now()).toISOString().slice(0, 10), skills: told.map((s, k) => ({ number: k + 1, title: s.name, says: s.says, fields: L.fields(s) })),
      listings: its.map((x, k) => ({ number: k + 1, name: [x.r.t, x.r.where].filter(Boolean).join(', '), cells: x.cells.map((c, j) => ({ cell: j + 1, field: c.c.name, characters: c.says.length, most: c.c.most, number: NUMBERS.has(c.c.is), 'read only': !c.may, says: c.says })), facts: x.facts })) });
    let list = /** @type {any[]} */ ([]);
    const made = await ai.aside(site, me, { app: d.app.handle, model: d.model || '', may: () => pressed(me.id), ...both, reads: both.text.length, limits: [';@' + N(me.id)], refs: [(called.get(L.says) || {}).handle].filter(Boolean), more: () => its.map(x => '@' + x.r.h),
      title: () => Sx('SayAuditDataFound2ri0', "{Audit Data}, {}: {} found", sheetName, list.length),
      // (a fix that says what the cell says already is no finding, and one that is longer than the cell may be is none that can be ticked)
      reshape: raw => { const got = found(raw, its.map(x => x.cells.length), told.length); if (!got) return '';
        list = got.map(f => { const x = its[f.l], cell = x.cells[f.c], c = cell.c, fix = f.fix === undefined || !cell.may ? undefined : f.fix.replace(/[ \t]+$/gm, '').trim(), to = fix !== undefined && c.most && fix.length > c.most ? undefined : fix;
          return to === cell.says.trim() ? null : { h: x.r.h, t: x.r.t, p: c.p, k: c.k, name: c.name, skill: f.s < 0 ? '' : told[f.s].tag, wrong: f.wrong, to }; }).filter(Boolean);
        return [Sx('SayRead310s', "Read: {}", its.map(x => x.r.t).join(', ')), ...list.map(f => '- ' + f.t + ', ' + f.name + ': ' + f.wrong)].join('\n'); } });
    // each fix as Save would look at it: what the PMS would not take is no fix, and what it would take is said the way it is kept
    const fixes = list.filter(f => f.to !== undefined), looked = !fixes.length ? { says: [] } : await editor.act(site, me, { changes: fixes.map(({ h, p, k, to }) => ({ h, p, k, to })) }).catch(e => { log('the fixes of an audit were not looked at: ' + String(e && e.message).slice(0, 160)); return null; });
    const said = new Map(((looked && looked.says) || []).map(s => [low(s.h) + ' ' + s.p + ' ' + s.k, s]));
    for (const f of fixes) { const s = said.get(low(f.h) + ' ' + f.p + ' ' + f.k); if (!looked || (s && s.no)) f.to = undefined; else if (s && !s.same && s.to !== undefined) f.to = String(s.to); }
    log('member ' + me.id + ' had @' + made.by.handle + ' audit ' + its.length + ' listings by ' + told.length + ' skills: ' + list.length + ' found');
    return { ok: true, done: asked, findings: list.map(({ h, p, k, skill: tag, wrong, to }) => ({ h, p, k, skill: tag, wrong, to })), long, by: made.by, cost: made.cost, intent: made.hashtag };
  }
  return { plan, run, MAY };
};
Object.assign(module.exports, { covers, found });
