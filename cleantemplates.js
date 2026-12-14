// Cleaning task templates by property type (Shervin, 14 December 2026, 2:44 pm: "a bunch of different cleaning task
// templates on Mench for my cleaning team, each of them optimized for a certain property type ... a simple two-level
// checklist. The top item is the template itself, and it would have somewhere between 15 and 20 checklist items: high-level
// key items on how to get this unit prepped and ready for the next guest to check in").
//
// Two levels, all of them posts on the ledger, written once as @Shervin:
//   the template   a task (@todo) in the cleaning team's workspace, private to it, written by Shervin, with its terms
//                  (@FixedPayoutCAD or @FixedPayoutUSD, @EstimatedMinutes: see cleaning.js, @TaskTerms)
//   its items      one to-do each (@todo and @ViewPerStart), in the order they are done: a title, and one line on how it
//                  is done and what done looks like
// The template references its items by #hashtag on lines of their own, so the task's window lists them as its checklist.
// A cleaner checks off the items; the template is Finished by itself once they all are (tasks.js). A new cleaning is the
// template duplicated (its menu, Duplicate): the copy keeps the workspace, the terms and the items, and every item is to
// be done again from that new start, each check its own. Editing an item's post changes it for every cleaning after.
//
// Another property type is one more entry in TEMPLATES: written at the next start, once, the same way.
'use strict';

const TODO = ['todo', 'ViewPerStart'];

// Each: { task (its hashtag), title, about, workspace, payout: [term, amount], minutes, items: [[hashtag, title, how]] }
// Its writer is not named on it with _@ (Shervin, 14 December 2026, 3:03 pm: "the creator is always the admin. If someone
// is a creator, there's no need for them to add themselves as the admin to the same post, so never do that again").
const TEMPLATES = [
  { task: 'Clean0B1BDowntown', title: '0B/1B in Downtown',
    about: 'A turnover clean of a downtown studio: one open room with a pull-out bed in the middle and no separate living room, one full bathroom, a kitchen and a locked storage area. Check off each item as you finish it; the cleaning is finished once every item is.',
    workspace: 'CleanVancouver', payout: ['FixedPayoutCAD', 90], minutes: 150,
    items: [
      ['Downtown0B1BArrive', 'Arrive, check the unit and take before photos', 'Enter with the code or lockbox for this booking. Photograph the kitchen, bathroom, bed and entry as you found them. Comment on this task with any damage, stains or missing items before you clean.'],
      ['Downtown0B1BAirOut', 'Air out the studio', 'Open the windows and turn on the bathroom fan while you work. Bag anything the guest left behind, label it with the date and unit, and say so in a comment.'],
      ['Downtown0B1BStripBed', 'Strip the pull-out bed', 'Sheets, duvet cover and pillowcases off. Check the mattress, protector, pillows and duvet for stains, and look under the cushions and the mattress for left-behind items.'],
      ['Downtown0B1BLinens', 'Collect every towel and start the laundry', 'Bath and hand towels, face cloths, bath mat and tea towels. Start the wash, or bag and count the linen for the linen service.'],
      ['Downtown0B1BStorageOpen', 'Unlock the storage area and take out supplies', 'Fresh linens, towels, toiletries, coffee and tea, paper goods and cleaning products for this clean. Keep it closed while you work.'],
      ['Downtown0B1BTrash', 'Empty every bin', 'Kitchen, bathroom, recycling and organics: wipe each bin and put in a new liner. Sort into the building\'s garbage, containers, paper and organics.'],
      ['Downtown0B1BDishes', 'Do all the dishes', 'Load and run the dishwasher, hand-wash what does not fit, then put everything back dry and in its place. Set aside and report anything chipped.'],
      ['Downtown0B1BKitchen', 'Clean the kitchen surfaces and appliances', 'Counters, backsplash, stovetop, microwave inside and out, kettle and coffee maker, and the cabinet fronts and handles. No crumbs, grease or streaks.'],
      ['Downtown0B1BFridge', 'Empty and wipe the fridge', 'Throw out guest food, wipe the shelves, drawers, door seals and handle, and leave it on and closed.'],
      ['Downtown0B1BSink', 'Scrub and polish the kitchen sink', 'Last in the kitchen: scrub the basin and drain, polish the faucet dry. No water spots.'],
      ['Downtown0B1BToilet', 'Clean the toilet', 'Bowl, seat both sides, lid, tank, base and the floor behind it. Disinfect and leave the lid down.'],
      ['Downtown0B1BShower', 'Clean the shower and tub', 'Tiles, glass or curtain, fixtures and the tub. Remove all hair from the drain. No soap scum or water spots.'],
      ['Downtown0B1BVanity', 'Clean the vanity and mirror, and restock the bathroom', 'Sink, faucet, counter and mirror streak-free. Toilet paper, soap, shampoo and conditioner restocked; fresh towels and bath mat set out.'],
      ['Downtown0B1BMakeBed', 'Make the pull-out bed', 'Check the mechanism opens and closes smoothly. Fresh sheets pulled tight, duvet and pillows as in the listing photos, and leave it set up as the photos show.'],
      ['Downtown0B1BDust', 'Dust and wipe the room', 'Every surface, the TV and remote, lamps, light switches, door handles and window sills. Sofa cushions straightened.'],
      ['Downtown0B1BFloors', 'Vacuum and mop', 'Vacuum everywhere, including under and around the bed. Mop the kitchen, bathroom and entry. Start at the far end and finish at the door.'],
      ['Downtown0B1BStage', 'Restock and stage the studio', 'Coffee, tea, dish soap, paper towels and the welcome items in place. Furniture, lights and blinds as in the listing photos.'],
      ['Downtown0B1BStorageLock', 'Put supplies back and lock the storage area', 'Return what you did not use, note in a comment anything running low, then lock it and check that it is locked.'],
      ['Downtown0B1BFinalCheck', 'Final walkthrough and after photos', 'Walk in as the guest will, looking for hair, streaks and anything out of place. Take after photos from the same angles. Windows closed, fan and lights off, thermostat at its setting.'],
      ['Downtown0B1BLockUp', 'Take everything out, lock up and report', 'Trash and dirty linen out, the door locked and checked from outside, the key back in the lockbox. Comment on this task with the after photos and anything to report.']] }];

// The item posts of a template, then the template's own words. `h` gives the handle a user goes by today, by the handle
// this code knows it by.
const itemPosts = (t, h = x => x) => t.items.map(([hashtag, title, how]) => ({ hashtag, text: [title, how, '', ...TODO.map(x => '@' + h(x))].join('\n') }));
const taskText = (t, h = x => x) => [t.title, t.about, '', ...t.items.map(i => '#' + i[0]), '',
  '@' + h(t.payout[0]) + ' ' + t.payout[1], '@' + h('EstimatedMinutes') + ' ' + t.minutes, '@' + h(t.workspace)].join('\n');

module.exports = ({ pool, q, pub, tasks, born, log = () => {} }) => {
  const N = Number;
  // Each template written once: a template whose task the ledger ever held is not written again, so an item that was
  // edited stays as it was edited and one that was removed stays removed.
  async function write(site) {
    const ever = async tags => new Set((await q(`SELECT DISTINCT lower(substr(split_part(c.value, E'\\n', 1), 2)) AS tag FROM mench.chains c
      WHERE c.type = $2 AND c.post_in IS NOT NULL AND c.user_in IS NULL AND c.user_out IS NULL AND c.post_out IS NULL AND c.value IS NOT NULL AND lower(substr(split_part(c.value, E'\\n', 1), 2)) = ANY($1)`, [tags.map(t => t.toLowerCase()), pub.POST])).map(r => r.tag));
    const had = await ever(TEMPLATES.map(t => t.task)), todo = TEMPLATES.filter(t => !had.has(t.task.toLowerCase()));
    if (!todo.length) return [];
    const [by] = await q(`SELECT id, handle FROM mench.users u WHERE ${born.BORN('u')} = 'shervin' OR lower(u.handle) = 'shervin' ORDER BY (${born.BORN('u')} = 'shervin') DESC, u.id LIMIT 1`);
    if (!by) return [];
    const me = { id: N(by.id), handle: by.handle, admin: true };
    // the users a template names, under the handles they have today
    const names = [...new Set([...TODO, 'EstimatedMinutes', ...todo.flatMap(t => [t.payout[0], t.workspace])])];
    const ids = await born.idsOf(q, names), today = new Map();
    const lack = names.filter(x => !ids[x.toLowerCase()]);
    if (lack.length) for (const r of await q(`SELECT lower(handle) AS h, min(id) AS id FROM mench.users WHERE lower(handle) = ANY($1) GROUP BY 1`, [lack.map(x => x.toLowerCase())])) ids[r.h] = N(r.id);
    if (Object.keys(ids).length) for (const r of await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(ids)])) today.set(N(r.id), r.handle);
    const h = x => today.get(ids[x.toLowerCase()]) || '';
    const done = [];
    for (const t of todo) {
      const missing = [...TODO, 'EstimatedMinutes', t.payout[0], t.workspace].filter(x => !h(x));
      if (missing.length) { log('#' + t.task + ': @' + missing.join(', @') + ' not on the ledger: not written'); continue; }
      // a hashtag of the template that someone else holds today would put their post in it: then it is not written
      const want = itemPosts(t, h), now = new Map((await q(`SELECT lower(hashtag) AS tag, creator FROM mench.posts WHERE lower(hashtag) = ANY($1)`, [[t.task, ...want.map(p => p.hashtag)].map(x => x.toLowerCase())])).map(r => [r.tag, N(r.creator)]));
      const theirs = [t.task, ...want.map(p => p.hashtag)].filter(x => now.has(x.toLowerCase()) && now.get(x.toLowerCase()) !== me.id);
      if (theirs.length) { log('#' + theirs.join(', #') + ' belong to someone else: #' + t.task + ' not written'); continue; }
      let made = 0;
      for (const p of want) {
        if (now.has(p.hashtag.toLowerCase())) continue;          // written by an earlier start that stopped half way
        await pub.publish(pool, q, { site, me, text: p.text, hashtag: p.hashtag, language: 'en' }); made++;
      }
      const task = await tasks.create(site, me, { text: taskText(t, h), private: true, workspace: h(t.workspace), importing: true, hashtag: t.task });
      done.push({ task: (task && task.hashtag) || t.task, title: t.title, items: made });
    }
    return done;
  }
  // A writer named as an admin of their own post, taken off it once, as that writer (Shervin, 14 December, 3:03 pm): the
  // templates' tasks, and the studio template's (cleaning.js), were first written with "_@Shervin" under Shervin's own
  // post. A new version of each such post without that line; its words and its other references stay as they are. A post
  // with no such line is left alone, so a second start writes nothing.
  async function unselfAdmin(site, tags) {
    const rows = await q(`SELECT p.id, p.hashtag, p.body, p.creator, u.handle FROM mench.posts p JOIN mench.users u ON u.id = p.creator WHERE lower(p.hashtag) = ANY($1) AND p.body IS NOT NULL ORDER BY p.id`, [tags.map(t => t.toLowerCase())]);
    const out = [];
    for (const r of rows) {
      const text = pub.named(r.body, await pub.lookup(q, [r.body])), self = String(r.handle).toLowerCase();
      const lines = text.split('\n'), kept = lines.filter(l => { const m = /^\s*_@([A-Za-z0-9_.]+)\s*$/.exec(l); return !(m && m[1].toLowerCase() === self); });
      if (kept.length === lines.length) continue;
      while (kept.length && !kept[kept.length - 1].trim()) kept.pop();
      await pub.publish(pool, q, { site, me: { id: N(r.creator), handle: r.handle, admin: true }, edit: N(r.id), text: kept.join('\n'), language: 'en', trusted: true });
      out.push(r.hashtag);
    }
    return out;
  }
  return { write, unselfAdmin };
};
Object.assign(module.exports, { TEMPLATES, TODO, itemPosts, taskText });
