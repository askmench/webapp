// App 3904529 on mench.com: Google Workspace (@GoogleWorkspace). A task of each email that wants something done by a day. What Mench is, in full: https://mench.com/about
'use strict';
/* A booking site writes that a guest disputes a payment, an insurer that it says no, a bank that a paper is missing. Each names a day, and after it nothing helps any more. A loop that references @EmailTasks looks at the emails
   that came into the mailboxes of the space it is kept to, or else into those its writer connected, and keeps a task for each that wants something done:

     Answer the dispute of CAD 412.50 at Airbnb

     A guest disputes what they paid for HMXYZ, and Airbnb wants to see that they stayed. …

     From an email of Airbnb of Jan 2, 2027: Action needed on a payment

     @EmailTasks
     @EmailOfADispute                       what it is about, of those that stand under @WhatAnEmailCanWant
     @todo
     +@Shervin                              whom the loop gives them to with a line of its own, or else whoever answers for the space, or its writer
     @DueDate 2027-01-11 16:59              as the email says it, by the clock of the space; @DaysForAnEmailThatNamesNoDay after it came where it names none
     +#<the email>
     +#<the loop>
     ;@<the space the loop is kept to, or its writer>

   What an email wants is told by an AI model of the loop's writer, the one the loop names or the one that answers for them, in its cheapest version that is good enough (`light`, apps/3467924.js aside), by the skill
   #MakeATaskOfAnEmailWithADay. Where a rule can tell, nobody is asked: an email of ours, one somebody answered or said was done, and one that a guest or a member wrote. Each is looked at once: it stands on the list @EmailsLookedAt,
   written by the model that looked, with what it says the email is, and with the task that came of it. One that goes on about a task that is open already is said there, and is no task of its own.

   Like the tasks of disputes these are read by whoever runs the space and whoever has one (@OnlyWhoRunsTheSpace). Nothing is answered from here, and nobody is written to. */
const mench = require('../interactions'), given = require('../given'), spaces = require('../spaces'), zones = require('../zones'), entities = require('../entities'), goes = require('./3904406.goes');
const { LISTED_INTENT: LISTED, INCLUDE, MENTION, REPLY } = require('../ids'), { spoken } = require('./3541686'), { said } = require('./7930782.tasks'), { inert } = require('./7663199'), { objectOf } = require('./7704294.asks');
const Sx = require('../say');
const skill = require('../skills').reads({ MakeATaskOfAnEmailWithADay: { needs: 'space', may: 'today', lists: { kinds: 'number, says', emails: 'number, from, at, subject, words', 'tasks?': 'number, title, by?' }, holds: ['"emails"', '"task"', '"about"', '"day"', '"goes_on"'], both: true } });      // what the model is told, as Mench has it
const MAIL = require('../numbers')({ back: ['DaysBackForNewEmails', 86400], turn: 'EmailsLookedAtInOneTurn', once: 'EmailsInOneQuestion', chars: 'CharactersOfAnEmailLookedAt', days: 'DaysForAnEmailThatNamesNoDay' });
const N = Number, DAY = 86400000, KIND = 'PMSEmails', CLOSED = ['Finished', 'Cancelled'], FAR = 400, EARLIER = 2;      // (FAR: how many days ahead a day an email names can be and still be meant; EARLIER: how many emails of the same thread before it are shown with it)
const text = (v, most) => inert(String(v ?? '').replace(/\r/g, '')).trim().slice(0, most), plain = (v, most) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, most), one = (v, most) => text(plain(v, most), most);      // (plain: as the model is shown it. What is written references nothing)
const isDay = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(Date.parse(v)).toISOString().slice(0, 10) === v, AHEAD = /^(?:Z|UTC|GMT|([+-])(\d\d):?(\d\d))$/i;      // (AHEAD: a zone as the model is asked to say it)

/** What the model said of each email, by its number: Map(1 → { is, task: null or { title, about, kind, day, time, zone }, on: the number of the open task it goes on about, or 0 }); one it says nothing of is not in it. null where the answer cannot be read
 *  @param {any} raw @param {{ emails: number, kinds: number, tasks: number }} of how many there are of each */
function readEmails(raw, { emails, kinds, tasks }) {
  const j = objectOf(raw); if (!j || !Array.isArray(j.emails)) return null; const out = new Map(), within = (v, most) => { const n = Math.round(N(v)); return n >= 1 && n <= most ? n : 0; };
  for (const e of j.emails) {
    const n = within(e && e.number, emails); if (!n || out.has(n)) continue; const title = one(e.task, 140), day = String(e.day || '').trim(), time = String(e.time || '').trim(), zone = String(e.zone || '').trim();
    out.set(n, { is: one(e.is, 80), on: within(e.goes_on, tasks), task: !title ? null : { title, about: text(e.about, 1200), kind: within(e.kind, kinds), day: isDay(day) ? day : '', time: isDay(day) && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '', zone: AHEAD.test(zone) ? zone : '' } });
  }
  return out;
}
/** By when: { day, time } by the clock of the space. A day the email names, with its hour where it says one, which is moved to this clock where it says by which zone; else so many days after it came @param {any} task @param {number} came @param {string} zone @param {number} days */
function dueOf(task, came, zone, days) {
  const from = zones.dayIn(zone, came), sane = task.day && Date.parse(task.day) >= Date.parse(from) - DAY && Date.parse(task.day) <= Date.parse(from) + FAR * DAY; if (!sane) return { day: new Date(Date.parse(from) + days * DAY).toISOString().slice(0, 10), time: '', own: true };
  const at = task.time && AHEAD.exec(task.zone); if (!at) return { day: task.day, time: task.time };
  const w = zones.wall(zone, Date.parse(task.day + 'T' + task.time + ':00Z') - (at[1] === '-' ? -1 : 1) * ((N(at[2]) || 0) * 60 + (N(at[3]) || 0)) * 60000); return { day: w.day, time: w.time };
}

/* `inbox`: index and thread of Messages (apps/3541686.js); `engine`: what a connection brought in; `tasks`: the app Tasks; `ai`: aside (apps/3467924.js); `accounts(ids)`: which of some entities are members; `reads(me)`: SQL, whether they may read the intent p */
module.exports = ({ q, tasks, inbox, engine, ai, born, accounts, reads = () => 'true', now = Date.now, log = () => {} }) => {
  async function ids() { const at = await born.idsOf(q, ['EmailTasks', 'EmailsLookedAt', 'todo', 'DueDate', 'Loops']), id = h => N(at[h]) || 0; return { work: id('emailtasks'), seen: id('emailslookedat'), todo: id('todo'), due: id('duedate'), loops: id('loops') }; }
  const ready = () => skill.has('MakeATaskOfAnEmailWithADay');      // whether whoever runs Mench said yes to what the model is told. Nobody is offered it before that
  const kinds = async () => (((await entities.tree(q, 'WhatAnEmailCanWant', 1)) || {}).kids || []).map(k => ({ id: N(k.id), says: String(k.bio || k.name || '').trim().replace(/[.,;]$/, '') })).filter(k => k.says);
  const mailboxes = (ix, me, space) => new Set(ix.sources.filter(s => (space ? [s.company, ...(s.spaces || [])].map(N).includes(space) : N(s.creator) === N(me.id))).map(s => N(s.id)));

  /** The emails nobody looked at yet, each the newest of its thread: [{ row, id, tag }], the oldest first. `its`: the mailboxes */
  async function fresh(ix, its, k) {
    const rows = ix.rows.filter(r => r.kind === KIND && its.has(N(r.source)) && !r.done && !r.gone && r.spoke && r.spoke.way === 'in' && N(r.spoke.no) && r.spoke.at * 1000 >= now() - MAIL.back * 1000); if (!rows.length) return [];
    const last = [...new Set(rows.map(r => N(r.spoke.no)))], had = new Set((await mench.links(q, { entity_type: LISTED, entity_out: k.seen, intent_in: last }, 'DISTINCT intent_in')).map(l => N(l.intent_in))), left = rows.filter(r => !had.has(N(r.spoke.no))); if (!left.length) return [];
    const wrote = new Map((await mench.intents(q, { id: left.map(r => N(r.spoke.no)) }, 'id, entity_creator AS creator')).map(p => [N(p.id), N(p.creator)])), who = [...new Set(wrote.values())], guests = N((await engine.ids()).kind.get('Guests')) || 0;
    const known = new Set([...await accounts(who), ...(guests ? (await mench.links(q, { entity_type: INCLUDE, entity_in: guests, entity_out: who, alone: true }, 'DISTINCT entity_out')).map(l => N(l.entity_out)) : [])]), heads = new Map((await mench.intents(q, { id: left.map(r => r.intent) }, 'id, hashtag')).map(p => [N(p.id), p.hashtag]));
    return left.filter(r => !known.has(wrote.get(N(r.spoke.no))) && heads.has(N(r.intent))).map(r => ({ row: r, id: N(r.spoke.no), tag: heads.get(N(r.intent)) })).sort((a, b) => a.row.spoke.at - b.row.spoke.at);
  }
  // the open tasks made of emails before, which an email may go on about: [{ id, tag, title, due }]. `by`: whose they are
  async function open(k, { space, me }) {
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: k.work, entity_out: mench.NONE, intent_out: mench.NONE, 'p.body': mench.SOME, if: `EXISTS (SELECT 1 FROM mench.active_links t WHERE t.intent_in = p.id AND t.entity_in = :todo AND t.entity_out IS NULL AND t.intent_out IS NULL) AND ${space ? 'EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = :space AND s.entity_out IS NULL AND s.intent_out IS NULL)' : 'p.entity_creator = :me'}`, given: { todo: k.todo, space: space || null, me: me.id } }, 'DISTINCT p.id, p.hashtag, p.body', 'p.id');
    const stood = await tasks.states(rows.map(r => N(r.id))), on = rows.filter(r => !CLOSED.includes((stood.get(N(r.id)) || { state: 'Cancelled' }).state)), due = new Map((on.length ? await mench.links(q, { intent_in: on.map(r => r.id), entity_in: k.due, entity_out: mench.NONE, intent_out: mench.NONE }, 'intent_in, value', 'l.id') : []).map(l => [N(l.intent_in), l.value]));
    return on.map(r => ({ id: N(r.id), tag: r.hashtag, title: one(String(r.body || '').split('\n')[0], 140), due: due.get(N(r.id)) || '' }));
  }

  /** The emails that came looked at, and a task made of each that wants something: { made, told: [[the task's hashtag, what it says]], looked: how many were, trouble } @param {any} site @param {any} me */
  async function look(site, me, { space = 0, to = [], loop = null } = {}) {
    const k = await ids(), out = { made: [], told: [], looked: 0, trouble: [] }, no = what => ({ ...out, trouble: [what] }), kind = await kinds(); if (!k.work || !k.seen || !k.todo || !k.due || !kind.length || !ready()) return no(Sx('SayThisAppIsNotReadyOnThisMenchYet8w4l', "This {app} is not ready on this {Mench} yet"));
    const ix = await inbox.index(me).catch(() => null), its = ix ? mailboxes(ix, me, space) : new Set(); if (!ix || !ix.ready) return no(Sx('SayTheEmailsWereStillBeingReadTheNextRunLooksAg6fc0', "the emails were still being read: the next run looks again"));
    const all = (await fresh(ix, its, k)).slice(0, MAIL.turn); if (!all.length) return out;
    const p = await spaces.now(), home = p.byId.get(space), z = await zones.now(q), zone = space ? z.of(space) : z.site, heads = to.length ? to : space ? spaces.heads(p, space) : [], who = heads.length ? heads : [N(me.id)], as = { ...me, site: site.id };
    const u = new Map((await mench.entities(q, { id: [...new Set([k.work, k.todo, k.due, ...who, ...kind.map(x => x.id)])] }, 'id, handle')).map(r => [N(r.id), '@' + r.handle])), when = ms => zones.dayIn(zone, ms) + ' ' + zones.timeIn(zone, ms), kept = ';@' + (home || me).handle;
    for (let i = 0; i < all.length; i += MAIL.once) {
      const some = [], on = await open(k, { space, me });
      for (const x of all.slice(i, i + MAIL.once)) { const th = await inbox.thread(site, me, x.tag, undefined, 'msgs').catch(() => null), lines = th && th.ok ? spoken(th) : [], last = lines[lines.length - 1]; if (!last || last.way !== 'in' || N(last.no) !== x.id) continue;
        let from = lines.length - 1; while (from > 0 && lines[from - 1].way === 'in' && lines.length - from <= EARLIER) from--;
        some.push({ ...x, last, title: th.title, sender: plain(last.who, 120), words: lines.slice(from).map((m, n, l) => (n < l.length - 1 ? when(m.sec * 1000) + ':\n' + String(m.text || '').trim().slice(0, Math.round(MAIL.chars / 4)) : String(m.text || '').trim().slice(0, MAIL.chars))).join('\n\n') }); }
      if (!some.length) continue;
      let got = null, made = null;
      try { made = await ai.aside(site, me, { ...(loop && loop.model ? { app: loop.model.app.handle } : {}), light: true, limits: [kept], refs: [u.get(k.work)], more: loop ? ['+#' + loop.hashtag] : [], title: some.length === 1 ? Sx('Say1EmailLookedAt39qm', "1 email looked at") : Sx('SayEmailsLookedAt5pz2', "{} emails looked at", some.length),
        ...skill.both('MakeATaskOfAnEmailWithADay', { space: home ? home.name : me.name || me.handle, today: when(now()), kinds: kind.map((x, n) => ({ number: n + 1, says: x.says })), tasks: on.map((t, n) => ({ number: n + 1, title: t.title, by: t.due })), emails: some.map((x, n) => ({ number: n + 1, from: x.sender, at: when(x.last.sec * 1000), subject: plain(x.title, 200), words: x.words })) }),
        reshape: raw => { got = readEmails(raw, { emails: some.length, kinds: kind.length, tasks: on.length }); return !got ? '' : some.map((x, n) => { const g = got.get(n + 1); return (n + 1) + '. ' + one(x.title, 120) + ': ' + (!g ? '?' : g.task ? g.task.title : g.is); }).join('\n'); } });
      } catch (e) { out.trouble.push(Sx('SayTheEmailsWereNotLookedAt8el9', "the emails were not looked at: {}", String((e && e.message) || e).slice(0, 200))); return out; }
      for (const [n, g] of got) { const x = some[n - 1]; let at = null;
        try {
          const t = g.on ? on[g.on - 1] : null, from = Sx('SayFromAnEmailOfOf00e9', "From an email of {} of {}: {}", one(x.sender.replace(/\s*<[^>]*>$/, ''), 80) || Sx('SaySomebody10f4', "somebody"), said(zones.dayIn(zone, x.last.sec * 1000)), one(x.title, 200));
          if (t) { await tasks.settle(as, { task: t.tag, text: [(g.task && g.task.about) || g.is, '', from + ' #' + x.last.tag].join('\n').trim() }); at = t.id; out.told.push([t.tag, t.title]); }
          else if (g.task) {
            // (made by a run that was cut off before it was written down here: found, and not made again)
            const [had] = await mench.links(q, { with: { p: 'intent_in' }, entity_type: REPLY, intent_out: x.id, entity_in: mench.NONE, entity_out: mench.NONE, if: 'EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = :work AND w.entity_out IS NULL AND w.intent_out IS NULL)', given: { work: k.work } }, 'p.id', 'p.id', 1);
            if (had) at = N(had.id); else { const d = dueOf(g.task, x.last.sec * 1000, zone, MAIL.days), task = await tasks.create(site, me, { importing: true, text: [g.task.title, '', ...(g.task.about ? [...g.task.about.split('\n'), ''] : []), ...(d.own ? [Sx('SayItNamesNoDaySoThisOneIsYourOwn02qm', "It names no day, so this one is your own."), ''] : []), from, '', u.get(k.work), ...(g.task.kind ? [u.get(kind[g.task.kind - 1].id)] : []), u.get(k.todo), ...who.map(id => given.now.mark + u.get(id).slice(1)), u.get(k.due) + ' ' + d.day + (d.time ? ' ' + d.time : ''), '+#' + x.last.tag, ...(loop ? ['+#' + loop.hashtag] : []), kept].join('\n') }); at = N(task.id); out.made.push([task.hashtag, g.task.title]); }
          }
          await mench.write(q, site.id, N(made.by.id), LISTED, { entity_out: k.seen, intent_in: x.id, intent_out: at, value: g.is || null }); out.looked++;
        } catch (e) { out.trouble.push(Sx('SayTheEmailHasNoTaskYet2a7b', "the email {} has no {task} yet: {}", one(x.title, 80), String((e && e.message) || e).slice(0, 160))); }
      }
    }
    log('[emails] member ' + me.id + (space ? ', in space ' + space : '') + ': ' + out.looked + ' emails looked at, ' + out.made.length + ' tasks made, ' + out.told.length + ' said on a task there was'); return out;
  }
  /** What a loop that references @EmailTasks does (apps/3904406.run.js). `model`: who is asked, the one it names or the one that answers for its writer */
  async function loopRun(site, me, loop, refs = [], model = null) {
    const g = await goes(q, me, loop, refs, accounts); if (g.not) return { found: [], trouble: [g.not] };
    const r = await look(site, me, { space: g.space, to: g.to, loop: { ...loop, model } });
    return { trouble: r.trouble, found: [...r.made.map(([tag, says]) => Sx('SayMade9c1f', "made #{}: {}", tag, says)), ...r.told.map(([tag, says]) => Sx('SaySaidOnThatANewEmailCame2el5', "said on #{} that a new email came: {}", tag, says)), ...(!r.looked ? [] : [r.looked === 1 ? Sx('SayLookedAt1Email75ni', "looked at 1 email") : Sx('SayLookedAtEmails16e6', "looked at {} emails", r.looked)])] };
  }

  /** For whoever could turn it on: { loop: the one that does it already, of those they read, or '', space: the one of theirs it would be kept to } or undefined where they have no mailbox @param {any} me */
  async function kept(me) {
    const k = await ids(); if (!k.work || !k.loops || !ready()) return undefined; const ix = await inbox.index(me).catch(() => null), { runs } = spaces.stand(await spaces.now(), N(me.id)); if (!ix) return undefined;
    const has = ix.rows.filter(r => r.kind === KIND).map(r => N(r.source)), its = ix.sources.filter(s => has.includes(N(s.id))), mine = its.map(s => [s.company, ...(s.spaces || [])].map(N).find(id => runs.has(id)) || (N(s.creator) === N(me.id) ? -1 : 0)).filter(Boolean); if (!mine.length) return undefined;
    const refs = id => `EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_in = ${id} AND x.entity_out IS NULL AND x.intent_out IS NULL)`, [loop] = await mench.intents(q, { body: mench.SOME, if: `${refs(k.work)} AND ${refs(k.loops)} AND NOT ${refs(k.todo)} AND (p.entity_creator = :me OR ${reads(me)})`, given: { me: me.id } }, 'p.hashtag', 'p.id', 1);
    const space = mine.find(id => id > 0), p = await spaces.now(); return { loop: loop ? loop.hashtag : '', space: space ? p.byId.get(space).handle : '' };
  }
  /** Of the tasks made of emails that had to be done in the last `days`: [how many of 100 were by then, how many there were], or null where there was none. One that was called off is none of them @param {any} me */
  async function inTime(me, { days, space = 0 }) {
    const k = await ids(); if (!k.work || !k.due) return null; const p = await spaces.now(), z = await zones.now(q), zone = space ? z.of(space) : z.site, of = space ? [space, ...spaces.under(p, space)].map(N) : [], from = zones.dayIn(zone, now() - days * DAY), to = zones.dayIn(zone, now());
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: k.work, entity_out: mench.NONE, intent_out: mench.NONE, 'p.body': mench.SOME, if: `(p.entity_creator = :me OR ${reads(me)})${of.length ? ' AND EXISTS (SELECT 1 FROM mench.active_links s WHERE s.intent_in = p.id AND s.entity_in = ANY(:of::bigint[]) AND s.entity_out IS NULL AND s.intent_out IS NULL)' : ''}`, given: { me: me.id, of } }, 'DISTINCT p.id', 'p.id'), list = rows.map(r => N(r.id)); if (!list.length) return null;
    const due = new Map((await mench.links(q, { intent_in: list, entity_in: k.due, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'intent_in, value', 'l.id')).map(l => [N(l.intent_in), String(l.value)])), stood = await tasks.states(list); let n = 0, good = 0;
    for (const [id, v] of due) { const s = stood.get(id), day = v.slice(0, 10), time = v.slice(11, 16); if (!s || s.state === 'Cancelled' || day < from || day > to) continue; const end = time ? zones.startOf(day, zone) + (N(time.slice(0, 2)) * 60 + N(time.slice(3, 5)) + 1) * 60000 : zones.startOf(new Date(Date.parse(day) + DAY).toISOString().slice(0, 10), zone);
      if (s.state !== 'Finished' && end > now()) continue; n++; if (s.state === 'Finished' && new Date(s.at).getTime() < end) good++; }      // (one that is due today and not done yet is neither)
    return n ? [good / n * 100, n] : null;
  }
  return { look, loopRun, kept, inTime };
};
Object.assign(module.exports, { readEmails, dueOf });
