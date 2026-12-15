// Cleaning task templates by property type (Shervin, 14 December 2026, 2:44 pm, and 3:15 pm for the shape they all share).
//
// Every template is a task in the cleaning team's workspace, limited to nobody (4:25 pm), written by Shervin (never named on it with _@:
// a creator is its post's admin already, 3:03 pm), with its terms (@FixedPayoutCAD, @EstimatedMinutes: cleaning.js), and
// one shape (3:15 pm: "all the templates we do moving forward have a unifying approach"):
//
//   1. the guest review   the first thing done once inside (getting in is in the task's details, never a step): before
//                         photos, which are a must (at least 5 for an entire home, at least 1 for a homestay), the guest's
//                         rating from 1 to 5, and what there is to report, each checked item with what was found. Two
//                         reviews, the same but for how many photos they ask: #GuestReviewEntireHome, #GuestReviewHomestay
//   2. 10 to 15 steps     the key steps of cleaning that kind of unit, in the order they are done
//   3. after photos       the same count again, to show the work: #CleanAfterPhotosHome, #CleanAfterPhotosHomestay
//
// Everything a template references is a post of its own, written once and shared: one review, one step, one choice is
// the same post in every template that has it (Shervin: reuse users and posts whenever possible), so editing it changes
// it everywhere. Every step is a to-do done again from every start (@todo, @ViewPerStart): a new cleaning is the template
// duplicated, and each check and answer is kept in that cleaning. What a step asks (photos, a choice, words) is answered in
// the task's checklist and kept as a comment on the task (apps/3897375.js, answer); the photos a step asks for at least are said
// by @MinFileCount and a number on its line.
//
// Another property type is one more entry in UNITS (written as a CAD and a USD template); another shared step, one more
// entry in STEPS. Each is written at
// the next start, once: a post the ledger ever held is never written again, so what was edited stays as it was edited.
'use strict';

const TODO = ['todo', 'ViewPerStart'];
// users known by id (the forms a step references: apps/44328.js lists them)
const IDS = { FileUpload: 7637, Required: 28239, SingleChoice: 6684, MultipleChoice: 7231, LongText: 6683 };

// @MinFileCount: how many photos or videos a step that asks for files needs at least, a field of @FileUpload's settings
const SPEC = { users: [{ handle: 'MinFileCount', name: 'Minimum Files', cover: '🔢', under: [[IDS.FileUpload], ['DataDecimal']],
  bio: 'How many photos or videos a step that asks for files needs at least. Written on a line of the step with the number: @MinFileCount 5.' }] };

// { hashtag, title, words, refs: a handle, or [handle, value], each on a line; next: what it leads to }
const P = (hashtag, title, words, refs = [], next = []) => ({ hashtag, title, words, refs, next });
const step = (hashtag, title, words, more = [], next = []) => P(hashtag, title, words, [...more, ...TODO], next);

// the guest's rating, one of five
const RATING = [
  P('GuestRating5', '5 · Excellent: left it clean and tidy', ''),
  P('GuestRating4', '4 · Good: normal use', ''),
  P('GuestRating3', '3 · Okay: messier than usual', ''),
  P('GuestRating2', '2 · Poor: very messy, or house rules broken', ''),
  P('GuestRating1', '1 · Very poor: damage, smoking or a serious problem', '')];
// what there is to report: each checked one asks what was found
const ISSUE_WORDS = 'Say what you found and where, and photograph it.';
const ISSUES = [
  ['GuestIssueMessy', 'Excessively messy'], ['GuestIssueSmoke', 'Smoke smell detected'], ['GuestIssuePetHair', 'Pet hair detected'],
  ['GuestIssueTowels', 'Towels missing or damaged'], ['GuestIssueKeyFobs', 'Key fobs missing'], ['GuestIssueDamaged', 'Something damaged'],
  ['GuestIssueMissing', 'Something missing'], ['GuestIssueBelongings', 'Personal belonging found'], ['GuestIssueNoShow', 'Guest no-show, unit is untouched']]
  .map(([h, t]) => P(h, t, ISSUE_WORDS, ['LongText', 'Required']));
const KINDS = {
  home: { review: 'GuestReviewEntireHome', photos: 'GuestReviewPhotosHome', after: 'CleanAfterPhotosHome', min: 5, label: 'Entire home' },
  homestay: { review: 'GuestReviewHomestay', photos: 'GuestReviewPhotosHomestay', after: 'CleanAfterPhotosHomestay', min: 1, label: 'Homestay' } };
const REVIEW = [
  ...RATING, ...ISSUES,
  step('GuestReviewRating', '⭐ Rate the guest from 1 to 5', 'How the guest left the place: 5 is excellent, 1 is very poor.', ['SingleChoice', 'Required'], RATING.map(r => r.hashtag)),
  step('GuestReviewIssues', '🚩 Anything to report?', 'Check everything that applies and write what you found. Nothing to report? Send it with none checked: a good stay.', ['MultipleChoice'], ISSUES.map(i => i.hashtag)),
  step('GuestReviewPhotosHome', '📸 Before photos: at least 5', 'Every room exactly as you found it: kitchen, every bathroom, every bedroom, the living area and the entry. Add a photo of anything damaged, dirty or left behind.', ['FileUpload', 'Required', ['MinFileCount', 5]]),
  step('GuestReviewPhotosHomestay', '📸 Before photo: at least 1', 'The room exactly as you found it, and the washroom if it is the guest\'s own. Add a photo of anything damaged, dirty or left behind.', ['FileUpload', 'Required', ['MinFileCount', 1]]),
  ...Object.values(KINDS).map(k => step(k.review, '🧾 Guest review (' + k.label.toLowerCase() + ')', 'The first thing you do once you are in, before you touch anything: photograph the place as the guest left it, rate the guest, and report what you found. It is checked once all three are sent.',
    [], [k.photos, 'GuestReviewRating', 'GuestReviewIssues'])),
  step('CleanAfterPhotosHome', '📸 After photos: at least 5', 'The same rooms from the same angles, now ready for the next guest. They show the quality of your work.', ['FileUpload', 'Required', ['MinFileCount', 5]]),
  step('CleanAfterPhotosHomestay', '📸 After photo: at least 1', 'The room, and the washroom if it is the guest\'s own, from the same angles, now ready for the next guest. It shows the quality of your work.', ['FileUpload', 'Required', ['MinFileCount', 1]])];

// The key steps of cleaning, shared by every template that has them
const STEPS = [
  step('CleanStepAirOut', 'Air out while you work', 'Open the windows and turn on the bathroom fans in the rooms you clean. They are closed again at the end.'),
  step('CleanStepStripBeds', 'Strip every bed', 'Sheets, duvet covers and pillowcases off. Check mattresses, protectors, pillows and duvets for stains, and change a protector that is marked.'),
  step('CleanStepLaundry', 'Collect every towel and start the laundry', 'Bath and hand towels, face cloths, bath mats and tea towels. Start the wash, or bag and count the linen for the linen service.'),
  step('CleanStepBins', 'Empty every bin', 'Wipe each bin and put in a new liner. Sort into garbage, recycling and organics.'),
  step('CleanStepDishes', 'Do all the dishes', 'Run the dishwasher, hand-wash what does not fit, and put everything back dry and in its place. Set aside anything chipped.'),
  step('CleanStepKitchen', 'Clean the kitchen', 'Counters, backsplash, stovetop, oven door, microwave inside and out, kettle, coffee maker and cabinet fronts, then the sink and faucet last. Every kitchen, where there is more than one.'),
  step('CleanStepFridge', 'Empty and wipe the fridge', 'Throw out guest food, and wipe the shelves, drawers, seals and handle. Every fridge, where there is more than one.'),
  step('CleanStepBathrooms', 'Clean every bathroom', 'Toilet inside and out, shower and tub, tiles and glass, sink, vanity and mirror. Hair out of every drain, no soap scum or water spots.'),
  step('CleanStepLiving', 'Clean the living and dining area', 'Sofa cushions off and vacuumed under, coffee and dining tables, chairs, TV and remotes; the balcony swept and its furniture wiped.'),
  step('CleanStepDust', 'Dust and wipe every room', 'Surfaces, lamps, light switches, door handles and window sills; closets and drawers emptied and wiped, with hangers in place.'),
  step('CleanStepMakeBeds', 'Make every bed', 'Fresh sheets pulled tight, duvets and pillows set as in the listing photos.'),
  step('CleanStepStairs', 'Clean the stairs, landings and hallways', 'Every step and handrail vacuumed and wiped, and the hallways and landings that join the levels.'),
  step('CleanStepFloors', 'Vacuum and mop every floor', 'Vacuum everywhere, under beds and furniture too, then mop the hard floors. Finish at the door.'),
  step('CleanStepRestockStage', 'Restock and stage the home', 'Toilet paper, soap, shampoo and fresh towels in every bathroom; coffee, tea, dish soap and paper towels in the kitchen; welcome items out. Furniture, lights and blinds as in the listing photos.'),
  step('CleanStepLockUp', 'Final walkthrough and lock-up', 'Walk in as the guest will and fix anything missed. Windows closed, fans and lights off, thermostat at its setting, trash and dirty linen out, the door locked and the key back.'),
  // homestays: only the guest's room and its washroom; the kitchen and common areas are shared
  step('CleanStepSharedWashroom', 'Clean up the shared washroom after the guest', 'Wipe the toilet, sink, mirror and shower the guest used, take out their toiletries and hair, and leave the other residents\' things where they are.'),
  step('CleanStepGuestTraces', 'Clear the guest\'s things from the shared spaces', 'Their dishes washed and put away, their food out of the shared fridge, nothing of theirs left in the kitchen or common areas. The shared kitchen itself is not part of this clean.'),
  step('CleanStepRoomSetup', 'Restock and set up the room', 'Fresh towels folded on the bed, the washroom restocked if it is the guest\'s own, hangers in the closet, the Wi-Fi and house rules card in place, lamps working.'),
  step('CleanStepRoomClose', 'Final check and close up', 'Walk in as the guest will. Windows closed, lights and heater off, and the door closed, and locked if it has a lock.')];

// Steps one template has alone (Shervin, 14 December 2026, 4:14 pm, the 4B/2B home: "one of the bedrooms is a movie room.
// The sofa bed needs to be reset, and also the sauna in one of the two bathrooms needs to be cleaned as well. Another task
// for the template is to go out and check on the jacuzzi and clean that. These are all unique tasks for this specific
// template only"). Written like the shared steps, and referenced by that template alone.
const OWN_STEPS = [
  step('Home4B2BSauna', 'Clean the sauna', 'In the bathroom with the sauna: heater off, then wipe the benches, backrest and walls with a damp cloth, sweep and mop the floor, rinse the bucket and ladle, and leave the door open to air. No harsh cleaners on the wood.'),
  step('Home4B2BJacuzzi', 'Check and clean the jacuzzi', 'Go out to the jacuzzi: lift the cover, skim the water, wipe the waterline and the cover, and check that the water is clear and the jets and heat work. Cover it again and lock it. Photograph anything wrong and say so in a comment.'),
  step('Home4B2BMovieRoom', 'Reset the movie room sofa bed', 'Fold the sofa bed back, or make it up with fresh sheets if it was used, exactly as the listing photos show it. Cushions and throws set, remotes on the table, screen and projector off.')];

// The templates. `steps` are the hashtags between the review and the after photos, in order: shared steps, or a
// template's own posts written before (the studio's pull-out bed and storage area, from 2:44 pm).
const HOMESTAY = ['CleanStepAirOut', 'CleanStepStripBeds', 'CleanStepLaundry', 'CleanStepBins', 'CleanStepBathrooms', 'CleanStepDust', 'CleanStepMakeBeds', 'CleanStepFloors', 'CleanStepGuestTraces', 'CleanStepRoomSetup', 'CleanStepRoomClose'];
const APARTMENT = ['CleanStepAirOut', 'CleanStepStripBeds', 'CleanStepLaundry', 'CleanStepBins', 'CleanStepDishes', 'CleanStepKitchen', 'CleanStepFridge', 'CleanStepBathrooms', 'CleanStepLiving', 'CleanStepDust', 'CleanStepMakeBeds', 'CleanStepFloors', 'CleanStepRestockStage', 'CleanStepLockUp'];
const IN = 'Getting in is in this task\'s details. Once inside, start with the guest review before you touch anything, and finish with the after photos.';
// The kinds of unit (Shervin, 14 December 2026: the ten at 3:15 pm, and 1B/2B at 4:09 pm), each written twice, a CAD template
// and a USD template (4:09 pm: "rename all the existing tasks with a CAD prefix and then duplicate all the task templates with
// a USD prefix"). Every template references @EstimatedMinutes and the one payout of its currency, @FixedPayoutCAD or
// @FixedPayoutUSD: the three users every cleaning task is linked to. `was` is the hashtag a CAD template was first written
// under, before it took the CAD prefix; the ledger still leads there from it.
const UNITS = [
  { key: 'HomestayPrivateBath', was: 'CleanHomestayPrivateBath', title: 'Homestay: private room, private washroom', kind: 'homestay', minutes: 60, CAD: 40, USD: 30,
    about: 'A turnover of one private room in a homestay and the washroom that is the guest\'s own. Only the room and its washroom are cleaned: the kitchen and common areas are shared. ' + IN, steps: HOMESTAY },
  { key: 'HomestaySharedBath', was: 'CleanHomestaySharedBath', title: 'Homestay: private room, shared washroom', kind: 'homestay', minutes: 45, CAD: 30, USD: 25,
    about: 'A turnover of one private room in a homestay whose washroom is shared with other residents. The room is cleaned in full and the shared washroom is cleaned up after the guest; the kitchen and common areas are shared. ' + IN,
    steps: HOMESTAY.map(h => h === 'CleanStepBathrooms' ? 'CleanStepSharedWashroom' : h) },
  { key: '0B1BDowntown', was: 'Clean0B1BDowntown', title: '0B/1B in Downtown', kind: 'home', minutes: 150, CAD: 90, USD: 70,
    about: 'A turnover of a downtown studio: one open room with a pull-out bed in the middle and no separate living room, one full bathroom, a kitchen and a locked storage area. ' + IN,
    steps: ['CleanStepAirOut', 'Downtown0B1BStripBed', 'CleanStepLaundry', 'Downtown0B1BStorageOpen', 'CleanStepBins', 'CleanStepDishes', 'CleanStepKitchen', 'CleanStepFridge', 'CleanStepBathrooms', 'Downtown0B1BMakeBed', 'CleanStepDust', 'CleanStepFloors', 'CleanStepRestockStage', 'Downtown0B1BStorageLock', 'CleanStepLockUp'] },
  { key: '1B1B', was: 'Clean1B1B', title: '1B/1B Apartment', kind: 'home', minutes: 180, CAD: 110, USD: 85,
    about: 'A turnover of a one-bedroom apartment with one bathroom, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { key: '1B2B', title: '1B/2B Apartment', kind: 'home', minutes: 210, CAD: 125, USD: 95,
    about: 'A turnover of a one-bedroom apartment with two bathrooms, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { key: '2B1B', was: 'Clean2B1B', title: '2B/1B Apartment', kind: 'home', minutes: 210, CAD: 125, USD: 95,
    about: 'A turnover of a two-bedroom apartment with one bathroom, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { key: '2B2B', was: 'Clean2B2B', title: '2B/2B Apartment', kind: 'home', minutes: 240, CAD: 145, USD: 110,
    about: 'A turnover of a two-bedroom apartment with two bathrooms, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { key: '3B2B', was: 'Clean3B2B', title: '3B/2B Apartment', kind: 'home', minutes: 300, CAD: 180, USD: 135,
    about: 'A turnover of a three-bedroom apartment with two bathrooms, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { key: '4B4B', was: 'Clean4B4B', title: '4B/4B Apartment', kind: 'home', minutes: 420, CAD: 250, USD: 190,
    about: 'A turnover of a four-bedroom apartment with four bathrooms, a kitchen and a living area. ' + IN, steps: APARTMENT },
  // 5B/4B, a CAD template only (Shervin, 4:12 pm: "For the Canadian task templates, I also need a 5-bedroom and a 4 bathroom template")
  { key: '5B4B', only: 'CAD', title: '5B/4B Home', kind: 'home', minutes: 480, CAD: 285,
    about: 'A turnover of a five-bedroom home with four bathrooms, a kitchen and a living area. ' + IN,
    steps: [...APARTMENT.slice(0, -2), 'CleanStepStairs', ...APARTMENT.slice(-2)] },
  // 4B/2B with a movie room, a sauna and a jacuzzi, a CAD template only (4:14 pm): the apartment's steps and its own three
  { key: '4B2BMovieSaunaJacuzzi', only: 'CAD', title: '4B/2B Home with movie room, sauna and jacuzzi', kind: 'home', minutes: 360, CAD: 215,
    about: 'A turnover of a four-bedroom home with two bathrooms, a kitchen and a living area. One of the bedrooms is a movie room with a sofa bed, one bathroom has a sauna, and there is a jacuzzi outside. ' + IN,
    steps: ['CleanStepAirOut', 'CleanStepStripBeds', 'CleanStepLaundry', 'CleanStepBins', 'CleanStepDishes', 'CleanStepKitchen', 'CleanStepFridge', 'CleanStepBathrooms', 'Home4B2BSauna', 'CleanStepLiving', 'Home4B2BJacuzzi', 'CleanStepDust', 'CleanStepMakeBeds', 'Home4B2BMovieRoom', 'CleanStepFloors', 'CleanStepRestockStage', 'CleanStepLockUp'] },
  { key: '8B8B', was: 'Clean8B8B', title: '8B/8B Apartment on two levels', kind: 'home', minutes: 840, CAD: 500, USD: 375,
    about: 'A turnover of eight bedrooms and eight bathrooms: two identical 4B/4B levels, each with its own kitchen and living area. Finish one level before you start the other; every step covers both. ' + IN,
    steps: [...APARTMENT.slice(0, -2), 'CleanStepStairs', ...APARTMENT.slice(-2)] },
  { key: 'HomestayFamilyDouble', was: 'CleanHomestayFamilyDouble', title: 'Homestay: family double room, private washroom (2B/1B)', kind: 'homestay', minutes: 90, CAD: 55, USD: 40,
    about: 'A turnover of a family double room in a homestay: two rooms and the washroom that is the family\'s own. Only those are cleaned: the kitchen and common areas are shared. ' + IN, steps: HOMESTAY }];
const CURRENCIES = [['CAD', 'FixedPayoutCAD'], ['USD', 'FixedPayoutUSD']];
const TEMPLATES = CURRENCIES.flatMap(([code, term]) => UNITS.filter(u => !u.only || u.only === code).map(u => ({ task: code + 'Clean' + u.key, was: code === 'CAD' ? u.was : undefined, currency: code,
  title: code + ' ' + u.title, kind: u.kind, minutes: u.minutes, payout: [term, u[code]], about: u.about, steps: u.steps })));

// The parent of the templates (Shervin, 14 December 2026, 3:45 pm: "Create a parent post called 'Cleaning Templates' and put
// all the templates ... under that post. That parent post is not a to-do post, just a regular one"; 4:10 pm: the CAD and the
// USD templates under the same one): a plain post that leads to every template, the CAD ones and then the USD ones, each in
// the order of UNITS. Whenever a template it does not lead to is written, the list under its words is put in that order
// again; a post someone else added to it stays, after the templates. Its title and words are never written again.
const PARENT = { hashtag: 'CleaningTemplates', title: 'Cleaning Templates',
  words: 'One template for each kind of unit. Duplicate the one that matches the property for each cleaning: every template starts with the guest review and ends with the after photos.' };
const parentText = () => [PARENT.title, PARENT.words, '', ...TEMPLATES.map(t => '#' + t.task)].join('\n');

const ALL = [...REVIEW, ...STEPS, ...OWN_STEPS];
const byTag = new Map(ALL.map(p => [p.hashtag.toLowerCase(), p]));
const WORKSPACE = 'CleanVancouver';
// A post's words: its title and what it says, then its references, one a line, and what it leads to. `h` gives the handle
// a user has today, by the name this code knows it by.
const textOf = (p, h = x => x) => [p.title, ...(p.words ? [p.words] : []), ...(p.refs.length || p.next.length ? [''] : []),
  ...p.refs.map(r => Array.isArray(r) ? '@' + h(r[0]) + ' ' + r[1] : '@' + h(r)), ...p.next.map(n => '#' + n)].join('\n');
// A template's words: its title and what it is, the review, its steps and the after photos in order, and its terms. No
// workspace (Shervin, 14 December 2026, 4:32 pm: "remove the Clean Vancouver reference entirely, as it does not need to be
// referenced in any of these task templates"): @EstimatedMinutes and its currency's payout are what every template links to.
const taskText = (t, h = x => x) => [t.title, t.about, '', '#' + KINDS[t.kind].review, ...t.steps.map(s => '#' + s), '#' + KINDS[t.kind].after, '',
  '@' + h(t.payout[0]) + ' ' + t.payout[1], '@' + h('EstimatedMinutes') + ' ' + t.minutes].join('\n');
// the shared posts in the order they are written: each after everything it leads to
const order = () => { const out = [], seen = new Set(), visit = p => { if (seen.has(p.hashtag)) return; seen.add(p.hashtag); for (const n of p.next) { const c = byTag.get(n.toLowerCase()); if (c) visit(c); } out.push(p); }; ALL.forEach(visit); return out; };

module.exports = ({ pool, q, pub, tasks, born, log = () => {} }) => {
  const N = Number;
  const shervin = async () => { const [by] = await q(`SELECT id, handle FROM mench.users u WHERE ${born.BORN('u')} = 'shervin' OR lower(u.handle) = 'shervin' ORDER BY (${born.BORN('u')} = 'shervin') DESC, u.id LIMIT 1`); return by ? { id: N(by.id), handle: by.handle, admin: true } : null; };
  const everOf = async tags => new Set((await q(`SELECT DISTINCT lower(substr(split_part(c.value, E'\\n', 1), 2)) AS tag FROM mench.chains c
      WHERE c.type = $2 AND c.post_in IS NOT NULL AND c.user_in IS NULL AND c.user_out IS NULL AND c.post_out IS NULL AND c.value IS NOT NULL AND lower(substr(split_part(c.value, E'\\n', 1), 2)) = ANY($1)`, [tags.map(t => t.toLowerCase()), pub.POST])).map(r => r.tag));
  // every user the posts and templates name, under the handle it has today
  async function handles() {
    const names = [...new Set([...TODO, 'MinFileCount', 'EstimatedMinutes', WORKSPACE, ...TEMPLATES.map(t => t.payout[0])])];
    const ids = { ...Object.fromEntries(Object.entries(IDS).map(([k, v]) => [k.toLowerCase(), v])), ...(await born.idsOf(q, names)) };
    const lack = names.filter(x => !ids[x.toLowerCase()]);
    if (lack.length) for (const r of await q(`SELECT lower(handle) AS h, min(id) AS id FROM mench.users WHERE lower(handle) = ANY($1) GROUP BY 1`, [lack.map(x => x.toLowerCase())])) ids[r.h] = N(r.id);
    const today = new Map((await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[])`, [Object.values(ids)])).map(r => [N(r.id), r.handle]));
    return x => today.get(ids[String(x).toLowerCase()]) || '';
  }
  // The shared posts, then each template, then the studio of 2:44 pm brought to the same shape: each part once.
  async function write(site) {
    const none = { posts: 0, tasks: [], renamed: [], parent: null };
    const me = await shervin();
    if (!me) return none;
    const h = await handles();
    const need = [...new Set([...TODO, 'MinFileCount', 'EstimatedMinutes', ...Object.keys(IDS), ...TEMPLATES.map(t => t.payout[0])])].filter(x => !h(x));
    if (need.length) { log('@' + need.join(', @') + ' not on the ledger yet: the templates wait'); return none; }
    const posts = order(), tags = [...posts.map(p => p.hashtag), ...TEMPLATES.map(t => t.task)];
    const ever = await everOf([...tags, ...TEMPLATES.filter(t => t.was).map(t => t.was)]), now = new Map((await q(`SELECT lower(hashtag) AS tag, creator FROM mench.posts WHERE lower(hashtag) = ANY($1)`, [tags.map(x => x.toLowerCase())])).map(r => [r.tag, N(r.creator)]));
    const theirs = tags.filter(x => now.has(x.toLowerCase()) && now.get(x.toLowerCase()) !== me.id);
    if (theirs.length) { log('#' + theirs.join(', #') + ' belong to someone else: nothing written'); return none; }
    let made = 0;
    for (const p of posts) {
      if (ever.has(p.hashtag.toLowerCase())) continue;
      await pub.publish(pool, q, { site, me, text: textOf(p, h), hashtag: p.hashtag, language: 'en' }); made++;
    }
    // a template first written under another hashtag takes its new name and title; one never written is written now
    const renamed = await rename(site, me, h), done = [];
    for (const t of TEMPLATES) {
      if (ever.has(t.task.toLowerCase()) || (t.was && ever.has(t.was.toLowerCase())) || now.has(t.task.toLowerCase())) continue;
      const task = await tasks.create(site, me, { text: taskText(t, h), private: false, importing: true, hashtag: t.task });      // limited to nobody (4:25 pm), in no workspace (4:32 pm)
      done.push({ task: (task && task.hashtag) || t.task, title: t.title });
    }
    return { posts: made, tasks: done, renamed, parent: await parent(site, me, done.length + renamed.length > 0) };
  }
  // The templates written before they had a currency in their name (Shervin, 4:09 pm: "rename all the existing tasks with a
  // CAD prefix"): each takes its CAD hashtag and "CAD" before its title, once, as its writer, in a new version of the task.
  // Its words, steps, terms and workspace stay as they stand; the one of the three links every template has that it lacks
  // (@EstimatedMinutes, its currency's payout) is added at its end with the value written here.
  async function rename(site, me, h) {
    const out = [];
    for (const t of TEMPLATES.filter(x => x.was)) {
      const [row] = await q(`SELECT id, hashtag, body, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [t.was]);
      if (!row || N(row.creator) !== me.id) continue;
      const words = pub.named(row.body, await pub.lookup(q, [row.body])), lines = words.replace(/\s+$/, '').split('\n');
      if (!lines[0].trim().toUpperCase().startsWith(t.currency + ' ')) lines[0] = t.currency + ' ' + lines[0].trim();
      const has = handle => lines.some(l => new RegExp('^\\s*@' + handle + '(\\s|$)', 'i').test(l));
      for (const [handle, value] of [[h(t.payout[0]), t.payout[1]], [h('EstimatedMinutes'), t.minutes]]) if (!has(handle)) lines.push('@' + handle + ' ' + value);
      await pub.publish(pool, q, { site, me, edit: N(row.id), hashtag: t.task, text: lines.join('\n'), language: 'en', trusted: true });
      out.push({ from: row.hashtag, to: t.task });
    }
    return out;
  }
  // The parent: written once; its list put in order again whenever templates were written or renamed in this start
  async function parent(site, me, changed) {
    if (!(await everOf([PARENT.hashtag])).size) {
      const [held] = await q(`SELECT creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [PARENT.hashtag]);
      if (held && N(held.creator) !== me.id) { log('#' + PARENT.hashtag + ' belongs to someone else: the parent is not written'); return null; }
      await pub.publish(pool, q, { site, me, text: parentText(), hashtag: PARENT.hashtag, language: 'en' });
      return { written: PARENT.hashtag };
    }
    const [row] = await q(`SELECT id, body, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [PARENT.hashtag]);
    if (!row || N(row.creator) !== me.id) return null;
    const words = pub.named(row.body, await pub.lookup(q, [row.body])), lines = words.replace(/\s+$/, '').split('\n');
    const isRef = l => /^\s*#[A-Za-z0-9]+\s*$/.test(l), want = TEMPLATES.map(t => '#' + t.task), wanted = new Set(want.map(x => x.toLowerCase()));
    const refs = lines.filter(isRef).map(l => l.trim());
    if (!changed && want.every(x => refs.some(r => r.toLowerCase() === x.toLowerCase()))) return null;
    const head = lines.filter(l => !isRef(l)), extra = refs.filter(r => !wanted.has(r.toLowerCase()));
    while (head.length && !head[head.length - 1].trim()) head.pop();
    const text = [...head, '', ...want, ...extra].join('\n');
    if (text === words.replace(/\s+$/, '')) return null;
    await pub.publish(pool, q, { site, me, edit: N(row.id), text, language: 'en', trusted: true });
    return { listed: want.length, kept: extra.length };
  }
  // A writer named as an admin of their own post, taken off it once, as that writer (Shervin, 14 December, 3:03 pm)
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
  // The templates opened (Shervin, 14 December 2026, 4:25 pm: "In all these templates that you created, you have restricted
  // the template to the Clean Vancouver user. Go ahead and remove that restriction in all the templates, both Canadian and
  // USD"): the line that limited a template to its workspace, ";@CleanVancouver", becomes a plain "@CleanVancouver", so the
  // template stays in the workspace and is limited to nobody. Once, as its writer, for a limit written before he asked
  // (UNLIMIT_BEFORE): one he puts back on a template himself afterwards stays.
  async function unlimit(site) {
    const me = await shervin();
    if (!me) return [];
    const h = await handles(), ws = h(WORKSPACE), [w] = ws ? await q(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [ws]) : [];
    const limit = ((await pub.types(q)).ref['@'].get(';') || {}).id;
    if (!w || !limit) return [];
    const rows = await q(`SELECT p.id, p.hashtag, p.body FROM mench.posts p WHERE lower(p.hashtag) = ANY($1) AND p.creator = $2 AND p.body IS NOT NULL
      AND EXISTS (SELECT 1 FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.post_in = p.id AND l.user_in = $3 AND l.type = $4 AND l.user_out IS NULL AND l.post_out IS NULL AND c.time < $5)
      ORDER BY p.id`, [TEMPLATES.map(t => t.task.toLowerCase()), me.id, N(w.id), limit, UNLIMIT_BEFORE]);
    const out = [];
    for (const r of rows) {
      const text = pub.named(r.body, await pub.lookup(q, [r.body]));
      const next = unlimited(text, ws);
      if (next === text) continue;
      await pub.publish(pool, q, { site, me, edit: N(r.id), text: next, language: 'en', trusted: true });
      out.push(r.hashtag);
    }
    return out;
  }
  // The workspace taken off every template (Shervin, 4:32 pm: "remove the Clean Vancouver reference entirely"): the line that
  // is only a reference to it, open or limiting, goes, once, as the writer, where it was written before he asked
  // (UNWORKSPACE_BEFORE): one he puts back on a template himself afterwards stays. Nothing else of the template changes.
  async function unworkspace(site) {
    const me = await shervin();
    if (!me) return [];
    const h = await handles(), ws = h(WORKSPACE), [w] = ws ? await q(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [ws]) : [];
    if (!w) return [];
    const rows = await q(`SELECT p.id, p.hashtag, p.body FROM mench.posts p WHERE lower(p.hashtag) = ANY($1) AND p.creator = $2 AND p.body IS NOT NULL
      AND EXISTS (SELECT 1 FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE l.post_in = p.id AND l.user_in = $3 AND l.user_out IS NULL AND l.post_out IS NULL AND c.time < $4)
      ORDER BY p.id`, [TEMPLATES.map(t => t.task.toLowerCase()), me.id, N(w.id), UNWORKSPACE_BEFORE]);
    const out = [];
    for (const r of rows) {
      const text = pub.named(r.body, await pub.lookup(q, [r.body])), next = unworkspaced(text, ws);
      if (next === text) continue;
      await pub.publish(pool, q, { site, me, edit: N(r.id), text: next, language: 'en', trusted: true });
      out.push(r.hashtag);
    }
    return out;
  }
  return { write, unselfAdmin, unlimit, unworkspace };
};
// A template's words without its workspace: a line that is only "@<workspace>" (or ";@" or ":@") goes; an empty line it
// leaves at the end goes with it
const unworkspaced = (text, ws) => String(text).split('\n').filter(l => { const m = /^\s*[;:]?@([A-Za-z0-9_.]+)\s*$/.exec(l); return !(m && m[1].toLowerCase() === String(ws).toLowerCase()); }).join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '');
const UNWORKSPACE_BEFORE = '2026-12-15T01:00:00Z';      // 5:00 pm in Vancouver on 14 December: after he asked, and after this went live
// A template's words with its workspace's limit made a plain reference: the line ";@<workspace>" alone becomes "@<workspace>"
const unlimited = (text, ws) => String(text).split('\n').map(l => { const m = /^(\s*);@([A-Za-z0-9_.]+)\s*$/.exec(l); return m && m[2].toLowerCase() === String(ws).toLowerCase() ? m[1] + '@' + m[2] : l; }).join('\n');
const UNLIMIT_BEFORE = '2026-12-15T01:30:00Z';      // 5:30 pm in Vancouver on 14 December: the limits written before he asked, and before this went live
Object.assign(module.exports, { SPEC, UNITS, TEMPLATES, KINDS, REVIEW, STEPS, OWN_STEPS, ALL, TODO, IDS, WORKSPACE, PARENT, textOf, taskText, parentText, order, unlimited, UNLIMIT_BEFORE, unworkspaced, UNWORKSPACE_BEFORE });
