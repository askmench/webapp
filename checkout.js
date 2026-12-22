/* Checkout cleaning tasks, kept in step with the reservations (Shervin, 14 December 2026, 10:42 pm: "run that loop
   yourself, read that task and pass on the data, create and synchronize all the tasks for the next 2 weeks"). What his
   loop #SyncCheckoutCleaningTasksRelated asks, done by Mench itself, with no AI asked: an agent a loop asks is given the
   loop's words and nothing the connections brought in, so it never saw a reservation.

   Every run, as the member it runs for (a loop's writer, or the member who presses it):
     the listings   those whose PMS custom field Cleaning Task Template names a template (a #hashtag): no template, no task.
                    Cleaning Task Group names the task group (a @user) the task goes into; Instructions Checkin and
                    Instructions Cleaner are written into the task, under the template's own words
     the checkouts  each reservation of those listings that checks out from today through the 14 days after
     a task         one for each checkout that needs a cleaning: a copy of the template (its words, its steps, its payout
                    and minutes), starting at 11:00 on the checkout day, or when the guest said they will leave if that is
                    later (a late checkout), and due at 16:00 (check-in). It is private to the task group (;@ the group),
                    given (_@) to the group's cleaners, references the listing and the reservation (so the next run finds
                    it), and answers the loop that made it
     the cleaners   the members placed under the task group who are not its managers: a manager is the group's maker,
                    an administrator of the site, or someone placed under every task group these listings name that holds
                    more than one person besides its maker and the administrators (Shervin, 10:52 pm: only the cleaners, since a fixed payout is shared among
                    everyone a task is given to; 15 December, 9:06 am: a group of one, as @NadineTasks, does not count)
     no cleaning    a reservation cancelled (or declined, expired, an inquiry), or extended: the same guest checks in again
                    at the same listing on the day they check out. Its task, while still open, is Cancelled, and the
                    people it is given to are told why in a comment on it
     moved          a checkout moved to another day, or a late checkout asked for: the task's start (and day) follows,
                    and its people are told in a comment
   A task the run did not make (written by hand, imported) is left as it is. A finished or cancelled task is not reopened.
   `dry`: what would be done, nothing written. */
const Sx = require('./say');
const skill = require('./skills').reads({ ReportTheCheckoutCleanings: { needs: 'said', may: 'title, renamed', lists: { created: 'note?, listing, day, start?, to?', retimed: 'note?, listing, day, start?, why?', cancelled: 'note?, listing, day, why?', adopted: 'note?, listing, day', already: 'note?, listing, day', skipped: 'listing, day, why?' } } });      // what an agent is told after a sync, as the ledger has it
const N = Number;
const MENTION = 31835, INCLUDE = 4230, VOID = 44395, ADMIN_MARK = '_@';
const REF_LINE = /^\s*[-+!?:;.,|=_~^*]?[@#][A-Za-z0-9]+(\s+\S.*)?$/;      // a line that only references (with a value after it, as @FixedPayoutCAD 40)
const NOT_BOOKED = new Set(['inquiry', 'canceled', 'cancelled', 'declined', 'expired', 'closed']);
const ZONE = 'America/Vancouver', START = '11:00', DUE = '16:00', DAYS = 14;      // DAYS: how far ahead the sync makes tasks, from today
const todayIn = (ms, zone = ZONE) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const addDays = (d, k) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + k); return t.toISOString().slice(0, 10); };
// a time of day as the PMS says it ("13:00", "1:00 PM", "1 pm"), as HH:MM, or ''
function clock(v) {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*$/i.exec(String(v || ''));
  if (!m) return '';
  let h = N(m[1]); const min = N(m[2] || 0), ap = (m[3] || '').toLowerCase().replace(/\./g, '');
  if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
  return h > 23 || min > 59 ? '' : String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
}
const plusMinutes = (hm, k) => { const [h, m] = hm.split(':').map(N), t = Math.min(23 * 60 + 59, h * 60 + m + k); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
// words a PMS field holds, written into a task so that none of them becomes a reference: a sign before a name keeps a zero-width space after it
const plain = v => String(v || '').replace(/\r/g, '').replace(/([@#])(?=[A-Za-z0-9_])/g, '$1​').trim();
const dayName = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
// A cleaning task's title (Shervin, 15 December 2026, 10:00 am: "{guest_name} Checkout Clean {property_nickname}" ... "add this
// note to the loop that creates them"). The loop that runs the sync says it on a line of its words, Task title: "…"; without
// one, this. Each {name} is filled in; one it does not know is left as written.
const TITLE = '{guest_name} Checkout Clean {property_nickname}';
const titleIn = words => { const m = String(words || '').match(/^\s*(?:task\s+)?title\s*:\s*(.+?)\s*$/im); return m ? m[1].replace(/^["“'‘]+|["”'’]+$/g, '').trim() || TITLE : TITLE; };
const nameFor = (k, x) => ({ guest_name: x.guest, guest_first_name: String(x.guest || '').split(/\s+/)[0], property_nickname: x.nickname, property_title: x.title, listing_nickname: x.nickname, listing_title: x.title,
  checkout_date: x.day ? dayName(x.day) : '', confirmation_code: x.code })[k.toLowerCase()];
const fillTitle = (format, x) => String(format || TITLE).replace(/\{\s*([a-z_]+)\s*\}/gi, (all, k) => { const v = nameFor(k, x); return v === undefined ? all : String(v || ''); }).replace(/\s+/g, ' ').trim();
// The same names in the check-in and cleaner instructions a PMS keeps for a listing, which the PMS fills in when it sends them:
// 75 of 77 cleanings told their cleaner to open "…?p={listing_nickname}" (found 22 December 2026). In a web address the name is
// written as an address takes it. One with nothing to say, or that is not known here, is left as it stands.
const fillNames = (text, x) => String(text || '').replace(/https?:\/\/\S+|\{+\s*[a-z_]+\s*\}+/gi, part => part.replace(/\{+\s*([a-z_]+)\s*\}+/gi, (all, k) => {
  const v = nameFor(k, x); return v === undefined || !String(v || '').trim() ? all : /^https?:/i.test(part) ? encodeURIComponent(String(v).trim()) : plain(v); }));
// When a cleaning starts and is due: 11:00, or the guest's later leaving time; 16:00, or an hour after a start that late
function times(b) {
  const leaves = clock(b.leaves), start = leaves && leaves > START ? leaves : START, due = start >= DUE ? plusMinutes(start, 60) : DUE;
  return { start: b.out + ' ' + start, due: b.out + ' ' + due, late: start !== START ? start : '' };
}
// The managers among the people of these task groups: whoever is placed under every one of them that has more than one
// person in it (Shervin, 15 December 2026, 9:06 am: Amir Omidvar and Jack Byrne are under every group but @NadineTasks,
// which holds Nadine alone; they are managers, and a group of one says nothing about who manages). The people given are
// each group's own apart from its maker and the site's administrators (@NadineTasks holds Shervin too). With fewer than
// two such groups, nobody is told apart this way. (exported for the tests)
function managersOf(groups) {
  const shared = groups.filter(g => g.people.length > 1);
  return shared.length > 1 ? new Set(shared[0].people.map(p => p.id).filter(id => shared.every(g => g.people.some(p => p.id === id)))) : new Set();
}
// Which checkouts need a cleaning, and why the others do not (exported for the tests)
function plan(bookings) {
  const out = [];
  for (const b of bookings) {
    const booked = !NOT_BOOKED.has(String(b.status || '').toLowerCase());
    const next = booked && b.guest ? bookings.find(c => c.id !== b.id && c.listing === b.listing && c.guest === b.guest && c.in === b.out && !NOT_BOOKED.has(String(c.status || '').toLowerCase())) : null;
    out.push({ b, need: booked && !next, why: !booked ? 'cancelled' : next ? 'extended' : '', ...times(b) });
  }
  return out;
}

module.exports = ({ q, pool, pub, portfolio, tasks, present, CARD, idsOf, read = async () => null, admins = new Set(), members = async () => [], log = () => {}, now = Date.now }) => {
  // a member of the site: placed under @Members (the list `members()` names)
  async function membersAmong(ids) {
    if (!ids.length) return new Set();
    return new Set((await q(`SELECT DISTINCT user_out FROM mench.links WHERE type = $1 AND user_in = ANY($2::bigint[]) AND user_out = ANY($3::bigint[]) AND post_in IS NULL AND post_out IS NULL`, [INCLUDE, await members(), ids])).map(r => N(r.user_out)));
  }
  // a task group by the value of the field (@CleanAtousa, or CleanAtousa), its maker, and the members placed under it
  async function groupOf(value) {
    const h = String(value || '').trim().replace(/^[;:_]?@/, '').split(/\s/)[0];
    if (!/^[A-Za-z0-9_]{1,60}$/.test(h)) return null;
    const [u] = await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, creator FROM mench.users WHERE lower(handle) = lower($1)`, [h]);
    if (!u) return null;
    const placed = (await q(`SELECT m.user_out AS id, u.handle FROM mench.links m JOIN mench.users u ON u.id = m.user_out WHERE m.type = $1 AND m.user_in = $2 AND m.post_in IS NULL AND m.post_out IS NULL ORDER BY m.id`, [INCLUDE, N(u.id)]))
      .map(r => ({ id: N(r.id), handle: r.handle }));
    const real = await membersAmong(placed.map(p => p.id));
    return { id: N(u.id), handle: u.handle, name: u.name, creator: N(u.creator), people: placed.filter(p => real.has(p.id)) };
  }
  // a template, by the value of the field (#CADCleanHomestayPrivateBath): its title and words, as the member reads it
  async function templateOf(me, value) {
    const h = String(value || '').trim().replace(/^#/, '').split(/\s/)[0];
    if (!/^[A-Za-z0-9]{1,55}$/.test(h)) return null;
    const rows = await q(`SELECT ${CARD} FROM mench.posts p WHERE lower(p.hashtag) = lower($1) AND p.body IS NOT NULL`, [h]);
    if (!rows.length) return null;
    const [c] = await present(rows);
    return c && !c.closed ? { hashtag: c.hashtag || h, title: c.title || '', text: String(c.text || '') } : null;
  }
  // The lines a copy keeps of its template: its words and steps, its payout and minutes, @todo; not who it is given to,
  // not its limits, not its days
  function copyLines(text, dueH, startH) {
    const drop = new RegExp('^\\s*(?:[;:]@|_@|@(?:' + [dueH, startH].filter(Boolean).join('|') + ')\\b)', 'i');
    return text.split('\n').filter(l => !drop.test(l));
  }

  // what a template gives a cleaning: its words, and its references (its steps, payout and minutes, @todo); its steps alone
  function fromTemplate(t, dueH, startH) {
    const lines = copyLines(t.text, dueH, startH), words = [], refs = [];
    for (const ln of lines.slice(t.text.split('\n')[0].trim() === t.title.trim() ? 1 : 0)) (REF_LINE.test(ln) ? refs : words).push(ln);
    return { words, refs, steps: refs.filter(x => /^\s*#[A-Za-z0-9]+\s*$/.test(x)).map(x => x.trim()) };
  }
  const namesOf = (x, l) => ({ guest: x.b.guestName || 'Guest', nickname: l.nickname || l.title, title: l.title, day: x.b.out, code: x.b.code });      // what a {name} stands for in this cleaning
  const instructionsOf = (l, names) => [...(l.checkin ? ['', 'Check-in instructions:', plain(fillNames(l.checkin, names))] : []), ...(l.cleaner ? ['', 'Cleaner instructions:', plain(fillNames(l.cleaner, names))] : [])];
  const handleIn = ln => { const m = /^\s*[-+!?:;.,|=_~^*]?([@#])([A-Za-z0-9_]+)/.exec(ln); return m ? m[1] + m[2].toLowerCase() : ''; };
  // a post's own source, and a new one written over it as the member the sync runs for (who wrote it): the post stays the same
  // post, so its states, steps checked, comments and people stay with it
  const sourceOf = async (site, me, tag) => { const src = await read(site, tag, me).catch(() => null); return src && typeof src.text === 'string' ? src.text : null; };
  async function rewrite(site, me, tag, text) {
    const [p] = await q(`SELECT id, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [tag]);
    if (!p || N(p.creator) !== N(me.id)) return false;
    await pub.publish(pool, q, { site, me, text, edit: N(p.id), trusted: true });
    return true;
  }

  async function sync(site, me, { days = DAYS, dry = false, loop = '' } = {}) {
    if (!me) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
    const today = todayIn(now()), end = addDays(today, Math.max(1, Math.min(31, N(days) || DAYS)));
    const nowAt = today + ' ' + new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(now()));
    const data = await portfolio.checkouts(me, { from: today, to: end, wait: 90000 });
    if (!data) throw new pub.Say(Sx('SayYourReservationsAreStillBeingReadTryAgainInA5ht4', "Your reservations are still being read. Try again in a minute"));
    const report = { ok: true, dry: !!dry, from: today, to: end, listings: data.listings.length, checkouts: 0, created: [], retimed: [], retitled: [], stepped: [], filled: [], adopted: [], cancelled: [], kept: 0, closed: 0, already: [], past: 0, skipped: [], notes: [] };
    if (!data.listings.length) { report.notes.push('no listing has a Cleaning Task Template'); return report; }
    const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [[...(await idsOf(q, ['todo', 'DueDate', 'StartAfter']).then(x => Object.values(x)).catch(() => []))].map(N).filter(Boolean)])).map(u => [u.handle.toLowerCase(), u.handle]));
    const dueH = handles.get('duedate') || 'DueDate', startH = handles.get('startafter') || 'StartAfter';
    // the groups, each read once, and their cleaners: the managers left out (see the top of this file)
    const groups = new Map();
    for (const l of data.listings) if (l.group && !groups.has(l.group.toLowerCase())) groups.set(l.group.toLowerCase(), await groupOf(l.group));
    const named = [...groups.values()].filter(Boolean);
    // each group's people apart from its maker and the site's administrators, who are managers wherever they are
    for (const g of named) g.crew = g.people.filter(p => p.id !== g.creator && !admins.has(p.id));
    const everywhere = managersOf(named.map(g => ({ people: g.crew })));
    for (const g of named) g.cleaners = g.crew.filter(p => !everywhere.has(p.id));
    const templates = new Map();
    for (const l of data.listings) if (!templates.has(l.template.toLowerCase())) templates.set(l.template.toLowerCase(), await templateOf(me, l.template));
    // the tasks this run's member made for these reservations before: each references its reservation
    const byBooking = new Map();
    if (data.bookings.length) {
      const k = await idsOf(q, ['todo']).catch(() => ({}));
      for (const r of await q(`SELECT DISTINCT ON (r.user_in) r.user_in AS booking, p.hashtag FROM mench.posts p JOIN mench.links r ON r.post_in = p.id AND r.type = $3 AND r.user_in = ANY($1::bigint[]) AND r.user_out IS NULL AND r.post_out IS NULL
          WHERE p.creator = $2 AND p.body IS NOT NULL AND EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = p.id AND t.user_in = $4 AND t.user_out IS NULL AND t.post_out IS NULL) ORDER BY r.user_in, p.id DESC`,
        [data.bookings.map(b => b.id), me.id, MENTION, N(k.todo) || 0])) byBooking.set(N(r.booking), r.hashtag);
    }
    const listingOf = new Map(data.listings.map(l => [l.id, l]));
    // a reservation whose checkout moved past the window keeps its task in step with it
    const chosen = plan(data.bookings).filter(x => x.b.out >= today && (x.b.out <= end || byBooking.has(x.b.id))).sort((a, b) => a.b.out.localeCompare(b.b.out));
    report.checkouts = chosen.filter(x => x.need && x.b.out <= end).length;
    const [lp] = loop ? await q(`SELECT body FROM mench.posts WHERE lower(hashtag) = lower($1) AND body IS NOT NULL ORDER BY id DESC LIMIT 1`, [String(loop).replace(/^#/, '')]).catch(() => []) : [];
    const format = titleIn(lp && lp.body);
    report.title = format;
    const titleOf = (x, l) => plain(fillTitle(format, namesOf(x, l)));
    const tell = async (tag, words) => { if (dry) return; try { await tasks.comment(site, me, { task: tag, text: words }); } catch (e) { report.notes.push('#' + tag + ': its people were not told (' + String(e.message || e).slice(0, 80) + ')'); } };
    // one cleaning a room a day: two checkouts of one listing on one day (a double booking) make one task
    const dayTask = new Map(chosen.filter(x => x.need && byBooking.has(x.b.id)).map(x => [x.b.listing + ' ' + x.b.out, byBooking.get(x.b.id)]));
    for (const x of chosen) {
      const l = listingOf.get(x.b.listing), had = byBooking.get(x.b.id), g = l.group ? groups.get(l.group.toLowerCase()) : null, t = templates.get(l.template.toLowerCase());
      const one = had ? await tasks.one(site, me, had).catch(() => null) : null, task = one && one.hashtag && !one.locked ? one : null;
      const state = task ? task.state || 'Pending' : '', open = task && !['Finished', 'Cancelled'].includes(state);
      if (!x.need) {
        if (!task) continue;
        if (!open) { report.closed++; continue; }
        const why = x.why === 'extended' ? Sx('SayTheGuestExtendedTheirStayTheyCheckInAgainOnS7vzd', "the guest extended their stay: they check in again on {}, so there is no checkout to clean", dayName(x.b.out)) : Sx('SayItsReservationWasCancelled5g30', "its reservation was cancelled");
        if (!dry) await cancel(site, me, task);
        await tell(task.hashtag, Sx('SayCancelledNoCleaningIsNeededAtOn7r18', "Cancelled: {}. No cleaning is needed at {} on {}.", why, l.title, dayName(x.b.out)));
        report.cancelled.push({ hashtag: task.hashtag, listing: l.title, day: x.b.out, why: x.why });
        continue;
      }
      if (task) {
        if (!open) { report.closed++; continue; }
        // its title as the loop says (a task this sync made before the format, or before a guest's name came in, is named again)
        const want = titleOf(x, l);
        if (String(task.title || '').trim() !== want) {
          try { if (!dry) await tasks.edit(site, me, { task: task.hashtag, title: want }); report.retitled.push({ hashtag: task.hashtag, listing: l.title, day: x.b.out }); }
          catch (e) { report.notes.push('#' + task.hashtag + ': its title was not changed (' + String(e.message || e).slice(0, 80) + ')'); }
        }
        // every step of its template (Shervin, 15 December 2026, 9:58 am: "Those tasks have no checklists ... assign those
        // specific checklists, originally based on the task templates"): a step its template has that it lacks is added
        // and the names its instructions leave open ({listing_nickname}, {confirmation_code}), in one made before they were filled in
        const steps = t ? fromTemplate(t, dueH, startH).steps : [], src = await sourceOf(site, me, task.hashtag);
        if (src !== null) { const filled = fillNames(src, namesOf(x, l)), had = new Set(src.split('\n').map(handleIn).filter(Boolean)), add = steps.filter(st => !had.has(handleIn(st)));
          const next = add.length ? filled.replace(/\s+$/, '') + '\n' + add.join('\n') : filled;
          if (next !== src && (dry || await rewrite(site, me, task.hashtag, next))) { const at = { hashtag: task.hashtag, listing: l.title, day: x.b.out }; if (add.length) report.stepped.push({ ...at, steps: add.length }); if (filled !== src) report.filled.push(at); } }
        const was = { start: String(task.start || ''), due: String(task.due || '') };
        if (was.start === x.start && was.due === x.due) { report.kept++; continue; }
        if (!dry) await tasks.edit(site, me, { task: task.hashtag, start: x.start, due: x.due });
        const moved = was.start.slice(0, 10) && was.start.slice(0, 10) !== x.b.out;
        await tell(task.hashtag, moved ? Sx('SayTheCheckoutMovedToThisCleaningIsNowFromToTha3qwu', "The checkout moved to {}: this cleaning is now from {} to {} that day.", dayName(x.b.out), x.start.slice(11), x.due.slice(11))
          : x.late ? Sx('SayLateCheckoutTheGuestLeavesAtSoThisCleaningSt516w', "Late checkout: the guest leaves at {}, so this cleaning starts then (it is still due by {}).", x.late, x.due.slice(11)) : Sx('SayTheGuestLeavesAtTheUsualTimeAgainThisCleanin22oe', "The guest leaves at the usual time again: this cleaning starts at {}.", x.start.slice(11)));
        report.retimed.push({ hashtag: task.hashtag, listing: l.title, day: x.b.out, start: x.start.slice(11), why: moved ? 'moved' : x.late ? Sx('SayLateCheckout3xi6', "late checkout") : Sx('SayUsualTime4q8j', "usual time") });
        continue;
      }
      // a new task: a copy of the template. None for a cleaning whose time has passed (a checkout earlier today), and none
      // where a task for this room on this day is already in its task group, made by hand or imported (from Monday.com, 8
      // December): that one is left as it is, and named in the report
      if (x.due <= nowAt) { report.past++; continue; }
      if (dayTask.has(x.b.listing + ' ' + x.b.out)) { report.already.push({ hashtag: dayTask.get(x.b.listing + ' ' + x.b.out), listing: l.title, day: x.b.out }); continue; }
      if (g) { const there = await madeBefore(g, l, x.b.out); if (there) {
        const took = t ? await adopt(site, me, there, l, x, t, titleOf(x, l), { dueH, startH, loop, dry, tell }) : null;
        if (took) { report.adopted.push(took); dayTask.set(x.b.listing + ' ' + x.b.out, there); continue; }
        report.already.push({ hashtag: there, listing: l.title, day: x.b.out }); continue; } }
      if (!t) { report.skipped.push({ listing: l.title, day: x.b.out, why: Sx('SayItsTemplateIsNotAPostYouCanRead6hr0', "its template {} is not a post you can read", l.template) }); continue; }
      if (!g) { report.skipped.push({ listing: l.title, day: x.b.out, why: l.group ? Sx('SayItsTeamIsNotOnMench55y7', "its team {} is not on Mench", l.group) : Sx('SayItHasNoCleaningTaskGroup4ps2', "it has no Cleaning Task Group") }); continue; }
      const lines = copyLines(t.text, dueH, startH), words = [], refs = [];
      for (const ln of lines.slice(t.text.split('\n')[0].trim() === t.title.trim() ? 1 : 0)) (REF_LINE.test(ln) ? refs : words).push(ln);
      const text = [titleOf(x, l), ...words,
        ...instructionsOf(l, namesOf(x, l)),
        '', ...refs, '@' + startH + ' ' + x.start, '@' + dueH + ' ' + x.due, '@' + g.handle, ...g.cleaners.map(p => ADMIN_MARK + p.handle), '@' + l.handle, '@' + x.b.handle, ...(loop ? ['+#' + loop] : [])]
        .join('\n').replace(/\n{3,}/g, '\n\n');
      if (dry) { report.created.push({ hashtag: '', listing: l.title, day: x.b.out, start: x.start.slice(11), to: g.cleaners.map(p => p.handle) }); dayTask.set(x.b.listing + ' ' + x.b.out, ''); continue; }
      try {
        const made = await tasks.create(site, me, { text, private: true, importing: true });
        dayTask.set(x.b.listing + ' ' + x.b.out, made.hashtag);
        report.created.push({ hashtag: made.hashtag, listing: l.title, day: x.b.out, start: x.start.slice(11), to: g.cleaners.map(p => p.handle) });
      } catch (e) { report.skipped.push({ listing: l.title, day: x.b.out, why: String(e.message || e).slice(0, 120) }); }
    }
    for (const g of named) if (!g.cleaners.length) report.notes.push('@' + g.handle + ' has no cleaner placed under it apart from its managers: its tasks were given to nobody');
    log('[checkout] member ' + me.id + (dry ? ' looked at' : ' synced') + ' the checkout cleanings from ' + today + ' to ' + end + ': ' + report.created.length + ' created, ' + report.retimed.length + ' retimed, ' + report.cancelled.length + ' cancelled, ' + report.retitled.length + ' named again, ' + report.stepped.length + ' given steps, ' + report.filled.length + ' given the names their instructions left open, ' + report.adopted.length + ' taken over, ' + report.kept + ' as they were' + (report.skipped.length ? ', ' + report.skipped.length + ' skipped' : '') + (loop ? ', for #' + loop : ''));
    return report;
  }
  // a task already in the group for this room on this day: a task (@todo) of the group (any reference to it, ;@ included)
  // due that day whose words name the listing's title, as "🚨 1hrs CLEAN VASUIT R201-5658ELZ" does
  async function madeBefore(g, l, day) {
    if (!l.title) return '';
    const k = await idsOf(q, ['todo', 'DueDate']).catch(() => ({}));
    if (!N(k.todo) || !N(k.duedate)) return '';
    const [r] = await q(`SELECT p.hashtag FROM mench.posts p
      WHERE p.body IS NOT NULL AND strpos(lower(p.body), lower($4)) > 0
        AND EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = p.id AND t.user_in = $1 AND t.user_out IS NULL AND t.post_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links w WHERE w.post_in = p.id AND w.user_in = $2 AND w.user_out IS NULL AND w.post_out IS NULL)
        AND EXISTS (SELECT 1 FROM mench.links d WHERE d.post_in = p.id AND d.user_in = $3 AND d.user_out IS NULL AND d.post_out IS NULL AND left(trim(d.value), 10) = $5)
      ORDER BY p.id DESC LIMIT 1`, [N(k.todo), g.id, N(k.duedate), l.title, day]);
    return r ? r.hashtag : '';
  }
  /* A cleaning made by hand or imported (from Monday.com, 8 December) for that room on that day, taken over by the sync
     (Shervin, 15 December 2026, 9:58 am: "Those tasks have no checklists ... go back and assign those specific checklists,
     originally based on the task templates"): written again as the sync writes one, with the listing's template (its words,
     its steps, its payout and minutes) and instructions, its title as the loop says, when it starts and is due by the sync's
     rule, and the listing and the reservation it is for, so every run after keeps it in step. What it was called stays in
     its words; the people it was given to, its group and its other references stay as they were. Only an open task the
     member the sync runs for wrote; its people are told in a comment. Gives what was done, or null. */
  async function adopt(site, me, tag, l, x, t, title, { dueH, startH, loop, dry, tell }) {
    const one = await tasks.one(site, me, tag).catch(() => null);
    if (!one || one.locked || !one.hashtag || ['Finished', 'Cancelled'].includes(one.state || 'Pending')) return null;
    const [p] = await q(`SELECT creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [tag]);
    if (!p || N(p.creator) !== N(me.id)) return null;
    const src = await sourceOf(site, me, tag); if (src === null) return null;
    const lines = src.split('\n'), was = lines[0].trim(), rest = lines.slice(1), dateH = new Set([dueH, startH].map(h => '@' + String(h).toLowerCase()));
    const keptWords = rest.filter(ln => ln.trim() && !REF_LINE.test(ln)), keptRefs = rest.filter(ln => REF_LINE.test(ln) && !dateH.has(handleIn(ln)));
    const { words, refs, steps } = fromTemplate(t, dueH, startH), seen = new Set(), refsOut = [];
    for (const ln of [...refs, '@' + startH + ' ' + x.start, '@' + dueH + ' ' + x.due, ...keptRefs, '@' + l.handle, '@' + x.b.handle, ...(loop ? ['+#' + loop] : [])]) { const h = handleIn(ln); if (h && seen.has(h)) continue; if (h) seen.add(h); refsOut.push(ln); }
    const text = [title, ...words, ...instructionsOf(l, namesOf(x, l)), '', 'Was: ' + plain(was), ...keptWords, '', ...refsOut].join('\n').replace(/\n{3,}/g, '\n\n');
    if (!dry && !(await rewrite(site, me, tag, text))) return null;
    await tell(tag, Sx('SayThisCleaningNowFollowsItsReservationAndTheTe6905', "This cleaning now follows its reservation and the template #{} of {}: its checklist of {} steps is added, and it runs from {} to {} on {}.", t.hashtag, l.title, steps.length, x.start.slice(11), x.due.slice(11), dayName(x.b.out)));
    return { hashtag: tag, listing: l.title, day: x.b.out, was, title, steps: steps.length, start: x.start.slice(11) };
  }
  // a task Cancelled as the member the sync runs for (its creator), as Tasks writes a state: the one before taken back
  async function cancel(site, me, task) {
    const k = await idsOf(q, ['Cancelled', 'Pending', 'Working', 'Finished']), ids = ['pending', 'working', 'finished', 'cancelled'].map(h => N(k[h])).filter(Boolean);
    const [p] = await q(`SELECT id FROM mench.posts WHERE lower(hashtag) = lower($1)`, [task.hashtag]);
    if (!p || !N(k.cancelled)) return;
    const client = await pool.connect(), run = async (t, a) => (await client.query(t, a)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      for (const h of await run(`SELECT id FROM mench.links WHERE post_in = $1 AND post_out = $1 AND type = ANY($2::bigint[]) AND user_out IS NULL ORDER BY id`, [N(p.id), ids])) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, VOID, N(h.id)]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_post_in => $5, p_post_out => $5)`, [site.id, me.id, N(k.cancelled), me.id, N(p.id)]);
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  // what a run says, in a line for the loop's view
  const said = r => (r.dry ? 'would have: ' : '') + r.created.length + ' created, ' + r.retimed.length + ' retimed, ' + (r.retitled && r.retitled.length ? r.retitled.length + ' named again, ' : '') + (r.adopted && r.adopted.length ? r.adopted.length + ' taken over, ' : '') + r.cancelled.length + ' cancelled, ' + r.kept + ' already right, of ' + r.checkouts + (r.checkouts === 1 ? ' checkout' : ' checkouts') + ' from ' + r.from + ' to ' + r.to + ' at ' + r.listings + (r.listings === 1 ? ' listing' : ' listings') + ' with a template'
    + (r.already.length ? '; ' + r.already.length + ' already had a task in their group' : '') + (r.past ? '; ' + r.past + ' already past' : '')
    + (r.skipped.length ? '; ' + r.skipped.length + ' skipped (' + [...new Set(r.skipped.map(s => s.why))].slice(0, 2).join('; ') + ')' : '');
  // what an agent the loop also asks is told of the run, before it is asked: what Mench did, task by task, with no guest's name
  const toldOf = r => { const of = x => ({ note: x.hashtag, listing: x.listing, day: x.day, start: x.start, why: x.why });
    return skill('ReportTheCheckoutCleanings', { said: said(r), title: r.title, renamed: (r.retitled || []).map(x => '#' + x.hashtag).join(', '), created: r.created.map(x => ({ ...of(x), to: x.to.map(h => '@' + h).join(', ') })), retimed: r.retimed.map(of),
      cancelled: r.cancelled.map(of), adopted: (r.adopted || []).map(of), already: r.already.map(of), skipped: r.skipped.map(of) }); };
  return { sync, said, toldOf };
};
Object.assign(module.exports, { plan, times, clock, todayIn, addDays, managersOf, titleIn, fillTitle, fillNames, TITLE, DAYS, NOT_BOOKED, ZONE, DUE });
