// The studio cleaning template (Shervin, 10 December 2026): a task tree a cleaner walks from top to bottom.
//
// Three levels, all of them posts on the ledger, written once as @Shervin:
//   the task       #StudioApartmentCleaning: a task (@todo) in a workspace, given to someone with _@, with its terms
//   its areas      one to-do for each part of the unit (arrival, laundry, kitchen, bathroom, ...), in the order they
//                  are cleaned, each with the minutes it is expected to take
//   their items    one to-do for each thing to do in that area, the way it is done and what done looks like
// The task references its areas and each area its items (#hashtags on lines of their own), so the task's window lists
// all three levels, by whoever the task is given to, each check a chain with its own time. The cleaner checks off the
// items alone: an area is checked off by itself once its items are, and the task once its areas are (apps/3897375.js).
//
// Every area and item references @todo and @ViewPerStart (Shervin, 10 December): each is a to-do, done again from every
// start. A new cleaning is the task duplicated (its extended menu, Duplicate): only the task is a new post, which keeps the
// workspace, the terms and the areas, and from that new start every area and item is to be done again, each check kept
// in it. Changing an item's post changes it for every cleaning that has not been done yet and every one after.
// The template written before this (as plain posts) is brought in line once, as @Shervin: see upgrade below.
//
// What a task is paid and how long it is expected to take are users on the ledger (Shervin: every field is a user before
// it is used), listed under @TaskTerms, each written on a line of the task with its value:
//   @FixedPayoutCAD 90    what the task pays, once, in Canadian dollars (a listing priced in Canada)
//   @FixedPayoutUSD 70    the same in US dollars (a listing priced in the United States): one or the other, never both
//   @EstimatedMinutes 150 how long it is expected to take; an area says its own share
// The workspace is the user the task names that is placed under @workspace, so it is copied with the task as well.
'use strict';

/* ---------- the terms of a task: users under @TaskTerms ---------- */
const TERMS = { handle: 'TaskTerms', name: 'Task Terms', cover: '📋',
  bio: 'What a task is paid and how long it should take. Each is a user placed here; a task names one on a line of its own followed by its value, such as "@EstimatedMinutes 150", and the task\'s window shows it beside its status.' };
const TERM_USERS = [
  ['FixedPayoutCAD', 'Fixed Payout (CAD)', '💵', 'What a task pays once it is done, as one fixed amount in Canadian dollars. Written on a line of the task: @FixedPayoutCAD 90. Used for listings priced in Canadian dollars.'],
  ['FixedPayoutUSD', 'Fixed Payout (USD)', '💵', 'What a task pays once it is done, as one fixed amount in US dollars. Written on a line of the task: @FixedPayoutUSD 70. Used for listings priced in US dollars.'],
  ['EstimatedMinutes', 'Estimated Minutes', '⏱️', 'How many minutes a task, or one part of it, is expected to take. Written on a line of its own: @EstimatedMinutes 30.']];
const SPEC = { users: [{ ...TERMS, under: [['Interface']] }, ...TERM_USERS.map(([handle, name, cover, bio]) => ({ handle, name, cover, bio }))],
  place: TERM_USERS.map(([handle], i) => [TERMS.handle, handle, i + 1]) };

/* ---------- the template ---------- */
// [hashtag, title, minutes, intro, items: [hashtag, title, how]]
const AREAS = [
  ['StudioCleanArrival', 'Arrival and walkthrough', 10, 'Before anything is touched: see the unit as the guest left it, and report what is wrong.', [
    ['StudioArrivalEnter', 'Enter and confirm the unit', 'Use the door code or lockbox given with the booking. Check the unit number. Shoes off or shoe covers on.'],
    ['StudioArrivalBeforePhotos', 'Take before photos', 'One wide photo of each area as you found it: entry, kitchen, bathroom, bed, living area, balcony.'],
    ['StudioArrivalReportDamage', 'Report damage, stains and missing items', 'Anything broken, stained, missing or smelling of smoke: photo it and add a comment to this task before you clean it.'],
    ['StudioArrivalLeftBehind', 'Bag anything the guest left behind', 'Put it in a bag labelled with the date and the unit, photo it, and say so in a comment. Never throw it away.'],
    ['StudioArrivalVentilate', 'Open the windows and turn on the bathroom fan', 'Fresh air while you work. Close everything again at the end.']]],
  ['StudioCleanStripLaundry', 'Strip, laundry and trash', 10, 'Laundry first, so it runs while you clean.', [
    ['StudioStripBed', 'Strip the bed', 'Sheets, duvet cover and pillowcases off. Check the mattress protector, pillows and duvet for stains; change the protector if it is marked.'],
    ['StudioStripTowels', 'Collect every towel and cloth', 'Bath towels, hand towels, face cloths, the bath mat and kitchen tea towels, including any left on the balcony.'],
    ['StudioStripStartLaundry', 'Start the laundry', 'Whites and towels hot, sheets warm. If the unit uses a linen service, bag the dirty linen and count it instead.'],
    ['StudioStripEmptyBins', 'Empty every bin', 'Kitchen, bathroom, recycling and organics. Wipe each bin and put in a new liner. Sort into the building\'s garbage, mixed containers, paper and organics.'],
    ['StudioStripDishes', 'Load and start the dishwasher', 'Every dish, glass and utensil left out goes in. Hand-wash what does not fit.']]],
  ['StudioCleanKitchen', 'Kitchen', 30, 'Top to bottom, back to front: surfaces, appliances, then the sink last.', [
    ['StudioKitchenCounters', 'Clear and wipe the counters and backsplash', 'Move everything off, wipe and dry, put back in place. No crumbs, no streaks.'],
    ['StudioKitchenStove', 'Clean the stovetop and range hood', 'Degrease the burners or glass top, knobs and the front of the hood. No residue when you run a finger over it.'],
    ['StudioKitchenMicrowave', 'Clean the microwave inside and out', 'Wipe the turntable, walls, ceiling and door seal.'],
    ['StudioKitchenFridge', 'Empty and wipe the fridge', 'Remove all guest food (unopened condiments stay if house rules allow). Wipe the shelves, drawers, door seals and handle.'],
    ['StudioKitchenOven', 'Wipe the oven door and handles', 'Outside always. Inside only where there are spills, and report heavy baked-on dirt.'],
    ['StudioKitchenSmallAppliances', 'Clean the kettle, coffee maker and toaster', 'Empty and rinse them, wipe the outside, empty the toaster crumb tray, throw out used coffee pods or filters.'],
    ['StudioKitchenCabinets', 'Wipe cabinet fronts and handles', 'Fingerprints and splashes off every door and drawer front, and the inside of the cabinet under the sink.'],
    ['StudioKitchenUnloadDishes', 'Unload the dishwasher and check every piece', 'Each dish, glass and utensil clean and dry, put back in its place. Anything chipped is set aside and reported.'],
    ['StudioKitchenSink', 'Scrub and polish the sink and faucet', 'Last in the kitchen: scrub the basin and drain, polish the faucet dry. No water spots.']]],
  ['StudioCleanBathroom', 'Bathroom', 30, 'Spray first so the cleaner works while you go, then clean from cleanest to dirtiest.', [
    ['StudioBathSpray', 'Spray the shower, toilet and sink', 'Apply cleaner to the shower or tub, the toilet bowl and the sink, and let it sit.'],
    ['StudioBathShower', 'Scrub the shower or tub', 'Walls, glass, tub, fixtures and the caulking. Remove all hair from the drain. Squeegee and dry the glass.'],
    ['StudioBathToilet', 'Clean the toilet', 'Bowl, under the rim, both sides of the seat, the hinges, the tank, the base and the floor behind it.'],
    ['StudioBathSink', 'Clean the sink, counter and faucet', 'Scrub the basin, wipe the counter, polish the faucet dry.'],
    ['StudioBathMirror', 'Clean the mirror', 'Streak-free, edge to edge.'],
    ['StudioBathTouchPoints', 'Wipe the cabinet, handles and switches', 'Vanity front, door handles, light switch, towel bars and the toilet paper holder.'],
    ['StudioBathFloor', 'Mop the bathroom floor', 'Corners and behind the toilet included. Leave it dry.'],
    ['StudioBathRestock', 'Fresh towels and toilet paper', 'Two bath towels, two hand towels, a bath mat, the roll on the holder with its end folded and two spare rolls.']]],
  ['StudioCleanLivingSleeping', 'Living and sleeping area', 25, 'The room the guest lives in: dust top to bottom, then make the bed and stage it.', [
    ['StudioLivingDust', 'Dust top to bottom', 'Shelves, lamps, frames, the headboard, window sills, the TV stand and the tops of the closet doors.'],
    ['StudioLivingTouchPoints', 'Disinfect the high-touch points', 'Light switches, door handles, remote controls, the thermostat and chair backs.'],
    ['StudioLivingMakeBed', 'Make the bed with fresh linen', 'Tight corners, duvet straight, pillows plumped, the throw and cushions as in the reference photo.'],
    ['StudioLivingUnderneath', 'Check under the bed and the sofa', 'Pull out anything left behind and any dust. Check between the sofa cushions too.'],
    ['StudioLivingSofa', 'Vacuum and arrange the sofa', 'Vacuum the cushions and seams, straighten them, set the throw pillows.'],
    ['StudioLivingTable', 'Wipe the table and chairs', 'Top, edges and chair seats. No crumbs, no rings.'],
    ['StudioLivingTV', 'Check the TV and wifi', 'Wipe the screen with a dry microfibre cloth, turn it on, make sure it reaches the home screen and the wifi is connected.'],
    ['StudioLivingGlass', 'Clean windows and glass doors', 'Smudges and fingerprints off the inside glass and the balcony door.'],
    ['StudioLivingCloset', 'Reset the closet', 'Hangers lined up, iron and ironing board in place, spare blanket and pillow on the shelf.']]],
  ['StudioCleanEntryBalcony', 'Entry and balcony', 10, 'The first thing the guest sees, and the last outside space.', [
    ['StudioEntryDoor', 'Wipe the front door', 'Both sides, the handle and around the lock.'],
    ['StudioEntryArea', 'Tidy the entryway', 'Shoe rack, hooks and mirror clean, nothing left behind.'],
    ['StudioBalconySweep', 'Sweep the balcony and wipe the furniture', 'Sweep the floor, wipe the table and chairs, empty any ashtray and report signs of smoking.'],
    ['StudioBalconyLock', 'Close and lock the balcony door', 'Check the lock holds.']]],
  ['StudioCleanFloors', 'Floors', 15, 'Last of the cleaning, so nothing falls on a clean floor.', [
    ['StudioFloorsVacuum', 'Vacuum every floor', 'Edges, corners and baseboards, under the bed and the sofa, and the entry mat.'],
    ['StudioFloorsMop', 'Mop the hard floors', 'From the far corner back toward the door, so you never step on a wet floor.'],
    ['StudioFloorsBaseboards', 'Spot-wipe the baseboards', 'Marks and scuffs off wherever you see them.']]],
  ['StudioCleanRestockStage', 'Restock and staging', 10, 'Everything the next guest needs, where they expect it.', [
    ['StudioRestockKitchen', 'Restock the kitchen', 'Coffee, tea, sugar, dish soap, dishwasher tablets, a sponge, paper towel and garbage bags.'],
    ['StudioRestockBath', 'Restock the bathroom amenities', 'Shampoo, conditioner, body wash and hand soap at least half full.'],
    ['StudioRestockLinen', 'Fold and store the clean linen', 'Once dry: fold the clean set and put it in the closet as the spare. Say in a comment if the laundry is still running when you leave.'],
    ['StudioStageWelcome', 'Set out the welcome items', 'Welcome card, wifi card and house manual where they belong.'],
    ['StudioStageClimate', 'Set the temperature and lights', 'Thermostat at 21°C, blinds half open, every light off except the entry lamp.']]],
  ['StudioCleanFinalCheck', 'Final check and lock-up', 10, 'Walk the unit as the guest will, then leave it locked.', [
    ['StudioFinalWalkthrough', 'Walk through as the guest', 'From the door to the bed to the bathroom: look for missed spots, hair, streaks and anything out of place.'],
    ['StudioFinalAfterPhotos', 'Take after photos', 'The same angles as the before photos, one of each area.'],
    ['StudioFinalCloseUp', 'Close the windows and turn off the fan', 'Every window shut and latched, the bathroom fan off.'],
    ['StudioFinalTrashOut', 'Take the trash and dirty linen out', 'Bins to the building\'s garbage room; linen to the laundry or the linen service pickup.'],
    ['StudioFinalLock', 'Lock the door and return the key', 'Check the lock from outside, put the key back in the lockbox and scramble the code.'],
    ['StudioFinalReport', 'Comment with your photos and notes', 'Add a comment to this task with the after photos and anything to report: damage, low supplies, laundry still running.']]]];

const TASK = 'StudioApartmentCleaning', WORKSPACE = 'CleanVancouver', PAYOUT = ['FixedPayoutCAD', 90];      // its writer, Shervin, is never named on it with _@: a creator is its post's admin already (14 December)
const minutes = AREAS.reduce((s, a) => s + a[2], 0);

// What makes every area and item a to-do that is done again from every start
const TODO = ['todo', 'ViewPerStart'];
const SAID = ['Work through the areas in order. Check off each item as you finish it, then its area once all its items are done. The task is finished once every area is.',
  'Work through the areas in order and check off each item as you finish it. An area is checked off by itself once all its items are, and the task once every area is.'];
// The posts to write, items first so that the hashtags an area names exist before it does (a hashtag nobody has yet,
// written in a task, would start a task of its own). Each is { hashtag, text }; `h` gives the handle a term goes by today.
function posts(h = x => x) {
  const out = [];
  for (const [area, title, mins, intro, items] of AREAS) {
    for (const [tag, name, how] of items) out.push({ hashtag: tag, text: [name, how, '', ...TODO.map(x => '@' + h(x))].join('\n') });
    out.push({ hashtag: area, text: [title, intro, '', ...items.map(i => '#' + i[0]), '', '@' + h('EstimatedMinutes') + ' ' + mins, ...TODO.map(x => '@' + h(x))].join('\n') });
  }
  return out;
}
// The task itself: its words, its areas in order, its workspace, who it is given to and its terms
function task(h = x => x) {
  return [
    'Studio Apartment Cleaning',
    'A full turnover clean of a downtown Vancouver studio with one bathroom, ready for the next guest. ' + SAID[1],
    '',
    ...AREAS.map(a => '#' + a[0]),
    '',
    '@' + h(PAYOUT[0]) + ' ' + PAYOUT[1],
    '@' + h('EstimatedMinutes') + ' ' + minutes,
    '@' + WORKSPACE].join('\n');
}

module.exports = ({ pool, q, pub, tasks, born, log = () => {} }) => {
  const N = Number;
  // Written once: a hashtag the ledger ever held is not written again, so a post that was edited stays as it was edited
  // and one that was removed stays removed. Nothing is written once the task itself was ever written.
  async function write(site) {
    const ever = async tags => new Set((await q(`SELECT DISTINCT lower(substr(split_part(c.value, E'\\n', 1), 2)) AS tag FROM mench.chains c
      WHERE c.type = $2 AND c.post_in IS NOT NULL AND c.user_in IS NULL AND c.user_out IS NULL AND c.post_out IS NULL AND c.value IS NOT NULL AND lower(substr(split_part(c.value, E'\\n', 1), 2)) = ANY($1)`, [tags.map(t => t.toLowerCase()), pub.POST])).map(r => r.tag));
    if ((await ever([TASK])).size) return 0;
    const [by] = await q(`SELECT id, handle FROM mench.users u WHERE ${born.BORN('u')} = 'shervin' OR lower(u.handle) = 'shervin' ORDER BY (${born.BORN('u')} = 'shervin') DESC, u.id LIMIT 1`);
    if (!by) return 0;
    const me = { id: N(by.id), handle: by.handle, admin: true };
    const ids = await born.idsOf(q, [...TERM_USERS.map(t => t[0]), ...TODO]), today = new Map();
    if (Object.keys(ids).length) for (const r of await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(ids)])) today.set(N(r.id), r.handle);
    const h = x => today.get(ids[x.toLowerCase()]) || x;      // a term goes by the handle it has today
    if ([...TERM_USERS.map(t => t[0]), ...TODO].some(t => !ids[t.toLowerCase()])) { log('the terms, @todo or @ViewPerStart are not on the ledger yet: nothing written'); return 0; }
    // a hashtag of the template that someone else holds today would put their post in the tree: then nothing is written
    const want = posts(h), now = new Map((await q(`SELECT lower(hashtag) AS tag, creator FROM mench.posts WHERE lower(hashtag) = ANY($1)`, [want.map(p => p.hashtag.toLowerCase())])).map(r => [r.tag, N(r.creator)]));
    const theirs = want.filter(p => now.has(p.hashtag.toLowerCase()) && now.get(p.hashtag.toLowerCase()) !== me.id);
    if (theirs.length) { log('#' + theirs.map(p => p.hashtag).join(', #') + ' belong to someone else: nothing written'); return 0; }
    let made = 0;
    for (const p of want) {
      if (now.has(p.hashtag.toLowerCase())) continue;            // written by an earlier start that stopped half way
      await pub.publish(pool, q, { site, me, text: p.text, hashtag: p.hashtag, language: 'en' }); made++;
    }
    // the task: in its workspace, private to it, written by Shervin. Its own hashtag is chosen here, as an area's is
    const t = await tasks.create(site, me, { text: task(h), private: true, workspace: WORKSPACE, importing: true, hashtag: TASK });
    return { posts: made, task: t && (t.hashtag || TASK) };
  }
  // The template written before 10 December, brought in line once, as @Shervin: every area and item of it that he wrote
  // and that does not yet reference @todo and @ViewPerStart gets the lines it lacks, at its end, in a new version of the
  // post (its words and its other references stay as they are), and the task's words say that areas check themselves
  // off. A post someone else holds is left alone, and so is one already in line, so a second start writes nothing.
  async function upgrade(site) {
    const got = await born.idsOf(q, ['Shervin', ...TODO]);
    if (TODO.some(t => !got[t.toLowerCase()])) { log('@todo or @ViewPerStart is not on the ledger yet: the template waits'); return 0; }
    const [by] = await q(`SELECT id, handle FROM mench.users u WHERE ${born.BORN('u')} = 'shervin' OR lower(u.handle) = 'shervin' ORDER BY (${born.BORN('u')} = 'shervin') DESC, u.id LIMIT 1`);
    if (!by) return 0;
    const me = { id: N(by.id), handle: by.handle, admin: true }, want = TODO.map(t => got[t.toLowerCase()]);
    const tags = posts().map(p => p.hashtag.toLowerCase());
    const rows = await q(`SELECT p.id, p.hashtag, p.body, p.creator, array(SELECT DISTINCT l.user_in FROM mench.links l WHERE l.post_in = p.id AND l.user_in = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL) AS has
      FROM mench.posts p WHERE lower(p.hashtag) = ANY($1) AND p.creator = $3 ORDER BY p.id`, [tags, want, me.id]);
    const handles = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [want])).map(u => [N(u.id), u.handle]));
    let edited = 0;
    for (const r of rows) {
      const has = new Set((r.has || []).map(N)), lack = want.filter(id => !has.has(id));
      if (!lack.length) continue;
      const text = await wordsOf(r.body), lines = text.replace(/\s+$/, '').split('\n'), last = lines[lines.length - 1] || '';
      if (!/^\s*[+\-!?:;.,|=_~^*]?[@#][A-Za-z0-9_.]+(\s.*)?$/.test(last)) lines.push('');      // after an empty line, unless it ends in references already
      lines.push(...lack.map(id => '@' + handles.get(id)));
      await pub.publish(pool, q, { site, me, edit: N(r.id), text: lines.join('\n'), language: 'en', trusted: true }); edited++;
    }
    // the task's words, where they still say the area is checked off by hand
    let said = 0;
    const [t] = await q(`SELECT id, body FROM mench.posts WHERE lower(hashtag) = lower($1) AND creator = $2`, [TASK, me.id]);
    if (t) { const text = await wordsOf(t.body); if (text.includes(SAID[0])) { await pub.publish(pool, q, { site, me, edit: N(t.id), text: text.replace(SAID[0], SAID[1]), language: 'en', trusted: true }); said = 1; } }
    return edited || said ? { edited, said } : 0;
  }
  // a post's words as its author typed them: the ids the ledger keeps put back as names
  const wordsOf = async body => pub.named(body, await pub.lookup(q, [body]));
  return { write, upgrade };
};
Object.assign(module.exports, { SPEC, TERMS, TERM_USERS, AREAS, TASK, TODO, SAID, posts, task, minutes });
