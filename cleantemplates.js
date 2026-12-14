// Cleaning task templates by property type (Shervin, 14 December 2026, 2:44 pm, and 3:15 pm for the shape they all share).
//
// Every template is a task in the cleaning team's workspace, private to it, written by Shervin (never named on it with _@:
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
// the task's checklist and kept as a comment on the task (tasks.js, answer); the photos a step asks for at least are said
// by @MinFileCount and a number on its line.
//
// Another property type is one more entry in TEMPLATES; another shared step, one more entry in STEPS. Each is written at
// the next start, once: a post the ledger ever held is never written again, so what was edited stays as it was edited.
'use strict';

const TODO = ['todo', 'ViewPerStart'];
// users known by id (the forms a step references: discover.js lists them)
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

// The templates. `steps` are the hashtags between the review and the after photos, in order: shared steps, or a
// template's own posts written before (the studio's pull-out bed and storage area, from 2:44 pm).
const HOMESTAY = ['CleanStepAirOut', 'CleanStepStripBeds', 'CleanStepLaundry', 'CleanStepBins', 'CleanStepBathrooms', 'CleanStepDust', 'CleanStepMakeBeds', 'CleanStepFloors', 'CleanStepGuestTraces', 'CleanStepRoomSetup', 'CleanStepRoomClose'];
const APARTMENT = ['CleanStepAirOut', 'CleanStepStripBeds', 'CleanStepLaundry', 'CleanStepBins', 'CleanStepDishes', 'CleanStepKitchen', 'CleanStepFridge', 'CleanStepBathrooms', 'CleanStepLiving', 'CleanStepDust', 'CleanStepMakeBeds', 'CleanStepFloors', 'CleanStepRestockStage', 'CleanStepLockUp'];
const IN = 'Getting in is in this task\'s details. Once inside, start with the guest review before you touch anything, and finish with the after photos.';
const TEMPLATES = [
  { task: 'CleanHomestayPrivateBath', title: 'Homestay: private room, private washroom', kind: 'homestay', minutes: 60, payout: ['FixedPayoutCAD', 40],
    about: 'A turnover of one private room in a homestay and the washroom that is the guest\'s own. Only the room and its washroom are cleaned: the kitchen and common areas are shared. ' + IN, steps: HOMESTAY },
  { task: 'CleanHomestaySharedBath', title: 'Homestay: private room, shared washroom', kind: 'homestay', minutes: 45, payout: ['FixedPayoutCAD', 30],
    about: 'A turnover of one private room in a homestay whose washroom is shared with other residents. The room is cleaned in full and the shared washroom is cleaned up after the guest; the kitchen and common areas are shared. ' + IN,
    steps: HOMESTAY.map(h => h === 'CleanStepBathrooms' ? 'CleanStepSharedWashroom' : h) },
  { task: 'Clean0B1BDowntown', title: '0B/1B in Downtown', kind: 'home', minutes: 150, payout: ['FixedPayoutCAD', 90], written: true,
    about: 'A turnover of a downtown studio: one open room with a pull-out bed in the middle and no separate living room, one full bathroom, a kitchen and a locked storage area. ' + IN,
    steps: ['CleanStepAirOut', 'Downtown0B1BStripBed', 'CleanStepLaundry', 'Downtown0B1BStorageOpen', 'CleanStepBins', 'CleanStepDishes', 'CleanStepKitchen', 'CleanStepFridge', 'CleanStepBathrooms', 'Downtown0B1BMakeBed', 'CleanStepDust', 'CleanStepFloors', 'CleanStepRestockStage', 'Downtown0B1BStorageLock', 'CleanStepLockUp'] },
  { task: 'Clean1B1B', title: '1B/1B Apartment', kind: 'home', minutes: 180, payout: ['FixedPayoutCAD', 110],
    about: 'A turnover of a one-bedroom apartment with one bathroom, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { task: 'Clean2B1B', title: '2B/1B Apartment', kind: 'home', minutes: 210, payout: ['FixedPayoutCAD', 125],
    about: 'A turnover of a two-bedroom apartment with one bathroom, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { task: 'Clean2B2B', title: '2B/2B Apartment', kind: 'home', minutes: 240, payout: ['FixedPayoutCAD', 145],
    about: 'A turnover of a two-bedroom apartment with two bathrooms, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { task: 'Clean3B2B', title: '3B/2B Apartment', kind: 'home', minutes: 300, payout: ['FixedPayoutCAD', 180],
    about: 'A turnover of a three-bedroom apartment with two bathrooms, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { task: 'Clean4B4B', title: '4B/4B Apartment', kind: 'home', minutes: 420, payout: ['FixedPayoutCAD', 250],
    about: 'A turnover of a four-bedroom apartment with four bathrooms, a kitchen and a living area. ' + IN, steps: APARTMENT },
  { task: 'Clean8B8B', title: '8B/8B Apartment on two levels', kind: 'home', minutes: 840, payout: ['FixedPayoutCAD', 500],
    about: 'A turnover of eight bedrooms and eight bathrooms: two identical 4B/4B levels, each with its own kitchen and living area. Finish one level before you start the other; every step covers both. ' + IN,
    steps: [...APARTMENT.slice(0, -2), 'CleanStepStairs', ...APARTMENT.slice(-2)] },
  { task: 'CleanHomestayFamilyDouble', title: 'Homestay: family double room, private washroom (2B/1B)', kind: 'homestay', minutes: 90, payout: ['FixedPayoutCAD', 55],
    about: 'A turnover of a family double room in a homestay: two rooms and the washroom that is the family\'s own. Only those are cleaned: the kitchen and common areas are shared. ' + IN, steps: HOMESTAY }];

// The parent of the templates (Shervin, 14 December 2026, 3:45 pm: "Create a parent post called 'Cleaning Templates' and put
// all the templates ... under that post. That parent post is not a to-do post, just a regular one"): a plain post that
// leads to every template, in the order of TEMPLATES. A template written later is added under it, at the end, as it is
// written; nothing else of it is written again.
const PARENT = { hashtag: 'CleaningTemplates', title: 'Cleaning Templates',
  words: 'One template for each kind of unit. Duplicate the one that matches the property for each cleaning: every template starts with the guest review and ends with the after photos.' };
const parentText = () => [PARENT.title, PARENT.words, '', ...TEMPLATES.map(t => '#' + t.task)].join('\n');

const ALL = [...REVIEW, ...STEPS];
const byTag = new Map(ALL.map(p => [p.hashtag.toLowerCase(), p]));
const WORKSPACE = 'CleanVancouver';
// A post's words: its title and what it says, then its references, one a line, and what it leads to. `h` gives the handle
// a user has today, by the name this code knows it by.
const textOf = (p, h = x => x) => [p.title, ...(p.words ? [p.words] : []), ...(p.refs.length || p.next.length ? [''] : []),
  ...p.refs.map(r => Array.isArray(r) ? '@' + h(r[0]) + ' ' + r[1] : '@' + h(r)), ...p.next.map(n => '#' + n)].join('\n');
// A template's words: its title and what it is, the review, its steps and the after photos in order, its terms and workspace
const taskText = (t, h = x => x) => [t.title, t.about, '', '#' + KINDS[t.kind].review, ...t.steps.map(s => '#' + s), '#' + KINDS[t.kind].after, '',
  '@' + h(t.payout[0]) + ' ' + t.payout[1], '@' + h('EstimatedMinutes') + ' ' + t.minutes, '@' + h(WORKSPACE)].join('\n');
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
    const me = await shervin();
    if (!me) return { posts: 0, tasks: [], reshaped: [], parent: null };
    const h = await handles();
    const need = [...new Set([...TODO, 'MinFileCount', 'EstimatedMinutes', WORKSPACE, ...Object.keys(IDS), ...TEMPLATES.map(t => t.payout[0])])].filter(x => !h(x));
    if (need.length) { log('@' + need.join(', @') + ' not on the ledger yet: the templates wait'); return { posts: 0, tasks: [], reshaped: [], parent: null }; }
    const posts = order(), tags = [...posts.map(p => p.hashtag), ...TEMPLATES.map(t => t.task)];
    const ever = await everOf(tags), now = new Map((await q(`SELECT lower(hashtag) AS tag, creator FROM mench.posts WHERE lower(hashtag) = ANY($1)`, [tags.map(x => x.toLowerCase())])).map(r => [r.tag, N(r.creator)]));
    const theirs = tags.filter(x => now.has(x.toLowerCase()) && now.get(x.toLowerCase()) !== me.id);
    if (theirs.length) { log('#' + theirs.join(', #') + ' belong to someone else: nothing written'); return { posts: 0, tasks: [], reshaped: [], parent: null }; }
    let made = 0;
    for (const p of posts) {
      if (ever.has(p.hashtag.toLowerCase())) continue;
      await pub.publish(pool, q, { site, me, text: textOf(p, h), hashtag: p.hashtag, language: 'en' }); made++;
    }
    const done = [];
    for (const t of TEMPLATES) {
      if (t.written || ever.has(t.task.toLowerCase())) continue;
      const task = await tasks.create(site, me, { text: taskText(t, h), private: true, workspace: h(WORKSPACE), importing: true, hashtag: t.task });
      done.push({ task: (task && task.hashtag) || t.task, title: t.title });
    }
    return { posts: made, tasks: done, reshaped: await reshape(site, me), parent: await parent(site, me, done.map(d => d.task)) };
  }
  // The parent, written once after the templates; a template written in this same start is added to it at its end
  async function parent(site, me, fresh) {
    if (!(await everOf([PARENT.hashtag])).size) {
      const [held] = await q(`SELECT creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [PARENT.hashtag]);
      if (held && N(held.creator) !== me.id) { log('#' + PARENT.hashtag + ' belongs to someone else: the parent is not written'); return null; }
      await pub.publish(pool, q, { site, me, text: parentText(), hashtag: PARENT.hashtag, language: 'en' });
      return { written: PARENT.hashtag };
    }
    if (!fresh.length) return null;
    const [row] = await q(`SELECT id, body, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [PARENT.hashtag]);
    if (!row || N(row.creator) !== me.id) return null;
    const words = pub.named(row.body, await pub.lookup(q, [row.body])), has = new Set(words.split('\n').map(l => l.trim().toLowerCase()));
    const add = fresh.filter(t => !has.has('#' + t.toLowerCase()));
    if (!add.length) return null;
    await pub.publish(pool, q, { site, me, edit: N(row.id), text: [words.replace(/\s+$/, ''), ...add.map(t => '#' + t)].join('\n'), language: 'en', trusted: true });
    return { added: add };
  }
  // A template written before the shared shape (the studio, 2:44 pm), given it once, as its writer: a new version of the
  // task with the review first, its steps, and the after photos last; its terms, workspace and limits stay as they stand.
  // A template that already starts with a review is left alone, so a second start writes nothing.
  async function reshape(site, me) {
    const out = [];
    for (const t of TEMPLATES.filter(x => x.written)) {
      const [row] = await q(`SELECT id, body, creator FROM mench.posts WHERE lower(hashtag) = lower($1)`, [t.task]);
      if (!row || N(row.creator) !== me.id) continue;
      const words = pub.named(row.body, await pub.lookup(q, [row.body]));
      if (Object.values(KINDS).some(k => words.split('\n').some(l => l.trim().toLowerCase() === '#' + k.review.toLowerCase()))) continue;
      const kept = words.split('\n').filter(l => /^\s*[;:]?@[A-Za-z0-9_.]+(\s+\S.*)?$/.test(l) && !/^\s*_@/.test(l));      // its terms, workspace and limits, as they stand
      const text = [t.title, t.about, '', '#' + KINDS[t.kind].review, ...t.steps.map(s => '#' + s), '#' + KINDS[t.kind].after, '', ...kept].join('\n');
      await pub.publish(pool, q, { site, me, edit: N(row.id), text, language: 'en', trusted: true });
      out.push(t.task);
    }
    return out;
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
  return { write, unselfAdmin };
};
Object.assign(module.exports, { SPEC, TEMPLATES, KINDS, REVIEW, STEPS, ALL, TODO, IDS, WORKSPACE, PARENT, textOf, taskText, parentText, order });
