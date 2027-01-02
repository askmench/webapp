// App 3901682 on mench.com: API (@API). What a phone app holds of Mench, and what was done on a phone without signal.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A phone app (the branch `phones` of this repository) keeps a copy of a few intents and entities with the links between them, so that it opens and works without signal. It can be thrown away and made
   again from Mench. The app knows these three addresses of the site, and beside them only those that sign somebody in and take a photo:

     GET /api/phone/site      { site, words }: what the site is called and wears, and the words of the app, for whoever has not signed in. `doors`: the pages of the site that need no account, such as the one of whoever would like to work with it.
                              `open`: the apps of its App Menu anybody may look around in, where the first of them is one: [{ id, name, cover }]
                              `joins`: somebody new says their name in the app and has an account, as on a site whose home page shows what Genie does. Anywhere else the app says to ask whoever runs the project

     POST /api/phone/read     { mark, has: { intents: { its number: its stamp }, entities: { … } }, words }
       { same: true }         nothing differs from what the phone holds: `mark` stands for all of it
       { ask: true }          something does, and the phone did not say what it holds: it asks again, with `has`
       { intents, entities }  each that the phone lacks, or holds as it stood before, whole: with its links, and a stamp of how it stands. At most SentToAPhoneAtOnce of them: `more` says that there are others
       { gone }               those it holds and is to hold no longer: they are over, or are not for this member any more
       { menu, site, me, keys, numbers, lists, may, words }      what the app goes by. `keys`: the numbers of the entities its code names. `lists`: what stands under a list, for this member, in its order, and who is in each of their projects. `may`: what they may do with a task. `beside`: with whom
                              they share a project, and which: whoever runs it reads what the two write to each other. `ahead`: who comes next to the home of a task: { in, out, guests }, or { sleeps } where nobody is booked.
                              `also`: the pages that stand beside what the phone draws of an app itself, by the number of that app: [{ name, at, n: how many wait there }]. `agent`: whom a task can be asked about: { name, cover, at }
                              `reports`: what can be reported from a task that is about a home, each the number of an app that has a form, or a page of what a home has of everything

     POST /api/phone/write    { did: [ … ] }, each an interaction as it would stand on Mench, with the moment it was made on the phone (`at`) and the app it was made in
       a state                { type: ListIntent, entity_out: @Finished, intent_in: the step or the task, intent_out: the task }
       a yes, or a no         { type: ListIntent, entity_out: @YesOrNoYes, intent_in: the step, intent_out: the task }, of a task that asks one of each of its steps (@YesOrNo), and with `replaces` taken back
       a yes, or a no, to what an intent asks by itself   the same with intent_in: that intent, intent_out: the one it stands under, where there is one, and words of theirs as its value, made in @YesOrNo (apps/7756197.js)
       a task that was opened { type: View Intent, entity_in: the member, intent_in: the task }
       a task taken, or let go      { type: +@, entity_in: the member, intent_in: the task }, and with `replaces` the link that is taken back
       a day                  { type: Mention, entity_in: @DueDate, intent_in: the task, value }
       a conversation read    { type: View Entity, entity_in: whom it is with, entity_out: the member }
       a like, something saved{ type: Like, entity_in: the member, intent_out: the intent }, { type: Save, entity_in: the member, intent_in: the intent }, and with `replaces` taken back
       a step of a walk       { type: Went, entity_in: the member, intent_in: the step, intent_out: the intent the walk began at, links: [ … ] }: what was picked as links to it, and what was written as a mention of what it is (@TextAnswer) with the words as its value
       a guest's that is done { type: Mention, entity_in: @PMSConversationDone, intent_in: the first intent of it }, and with `replaces` pending again. An answer to a guest is an intent made in Messages that answers that first intent
       an intent              { type: Intent, value: its words, links: [ … ] }: the links it will have. A reply names what it answers, a message whom it is for (;@) and what it is about, a photo is a mention, and what was answered at a step is a link
                              to that step with the answer as its value, or to the choice that was picked. One made in Tasks that answers nothing is a new task: a mention of its project, of the home it is for and of @DueDate
                              with the day, and +@ whoever has it. What a form of an app was filled in with names the first intent of that form, and answers the task it was filled in from, where it was

   Nothing is written here. Each goes to what writes it for the site's own pages, as the member, with every right and limit that holds there, and carries the moment it was made (`when`, apps/6287.layer.js). The same member at the
   same moment is the same interaction: one that was sent twice is written once. Where somebody else changed the same thing after that moment, theirs stands, and the phone is told.

   What a phone holds (`scope`) follows the App Menu of the site (apps/31916.js):
     Tasks          the open tasks they have, may take, wrote or run, that are due within DaysOfTasksOnAPhone or have no day, those done since yesterday, and with each its steps and what was said on it
     Operations     the forms of its tabs, with the lists they pick from: `forms`, by the number of the app each is of. So are those of any other app in the menu whose page is said on Mench (apps/7938657.js), and where one picks no home, `goes` says which projects it can be for
     Messages       what was said in DaysOfMessagesOnAPhone in their chats with people and in the groups of their projects, and their teammates on this site, to write to
     any other      a page that is made on the site as it is asked for (3901682.pages.js), which a phone keeps as it was shown last. `pages` says which apps have one, `holds` which pages are read ahead, each with a mark of how it
                    stands: the conversations with guests that wait, for whoever reads those, the one with the agent of the site, and the homes of today and tomorrow in the order they are done (11663436.onphone.js)
   Where a site is there for many companies (Talk To Genie), whoever works for one sees its name, its picture, its colors and its App Menu in place of those of the site (`face`, `menu`).
   And every entity these name. How many altogether: HeldByAPhone. Nothing else is told, and nothing the member may not read on the site.

   A phone that has not heard from here for DaysAPhoneShowsItsCopy shows its copy no longer: a right that was taken back cannot reach it (#LetAPhoneKeepWhatItNeeds) */
const crypto = require('crypto');
const mench = require('../interactions'), given = require('../given'), listOrder = require('../listorder'), spaces = require('../spaces'), zones = require('../zones'), { ANSWERS } = require('../readers'), layer = require('./6287.layer');
const Sx = require('../say');
const ID = require('../ids'), { INCLUDE, INTENT, MENTION, NEXT, REPLY, INCLUDES_ANY: ONLY, LISTED_INTENT: LISTED, SEEN_ENTITY, SEEN_INTENT, GRANT } = ID;
const N = Number, DAY = 86400000, low = v => String(v || '').toLowerCase();
const MAY = require('../numbers')({ tasks: 'DaysOfTasksOnAPhone', said: 'DaysOfMessagesOnAPhone', most: 'HeldByAPhone', once: 'SentToAPhoneAtOnce', shows: 'DaysAPhoneShowsItsCopy', waits: 'DaysAPhoneMayWaitToSend', before: 'MinutesBeforeATaskIsRemindedOf', wide: 'PixelsOfAPhotoTakenInTheApp', good: 'QualityOfAPhotoTakenInTheApp' });
// The entities the code of a phone app names, each by the handle it was born with or its number
const NAMED = { todo: 'todo', due: 'DueDate', start: 'StartAfter', pending: 'Pending', working: 'Working', finished: 'Finished', cancelled: 'Cancelled', yesorno: 'YesOrNo', yes: 'YesOrNoYes', no: 'YesOrNoNo', perstart: 'ViewPerStart', listings: 'Listings', homes: 'GenieActivated', checkout: 'PMSCheckOutDate', minfiles: 'MinFileCount', time: ID.DATA_TIME, projects: 'Workspaces', people: ID.ACTIVE,
  image: ID.IMAGE, video: ID.VIDEO, file: ID.FILE, single: ID.SINGLE, multi: ID.MULTI, text: ID.TEXT, number: ID.NUMBER, date: ID.DATE, url: ID.URL, required: ID.REQUIRED,
  done: 'PMSConversationDone', tasks: 'tasks', operations: 'Operations', messages: 'Messages', mytasks: 'MyTasks', unassigned: 'UnassignedTasks', fix: 'fix', supplies: 'supplyorders', expenses: 'Expenses', inventory: 'inventory', payroll: 'payroll', reports: 'TaskReports' };
const TYPES = { include: INCLUDE, intent: INTENT, mention: MENTION, next: NEXT, reply: REPLY, only: ONLY, listed: LISTED, seen: SEEN_ENTITY, opened: SEEN_INTENT, like: ID.LIKE, save: ID.SAVE, went: ID.WENT, given: given.WORK, admin: GRANT };
// The words the apps say themselves. Each is an entity, as every text of the site is; a phone carries a copy, and is sent them anew where one was changed
const words = () => ({
  signin: Sx('SaySignIn', "Sign in"), address: Sx('SayEmailOrMobileNumber', "Email or mobile number"), sendcode: Sx('SaySendMeACode', "Send me a code"), code: Sx('SayTheCodeYouWereSent', "The code you were sent"), another: Sx('SayUseAnotherAddress', "Use another address"), notyours: Sx('SayNobodyHasAnAccountWithThatAddressHereWhoever8xlp', "Nobody has an account with that address here. Whoever runs your {space} can add you"), signout: Sx('SaySignOut', "Sign out"), leaving: Sx('SayWhatWasNotSentYetIsLostWithIt', "What was not sent yet is lost with it"),
  today: Sx('SayToday', "Today"), tomorrow: Sx('SayTomorrow', "Tomorrow"), yesterday: Sx('SayYesterday', "Yesterday"), overdue: Sx('SayOverdue', "Overdue"), noday: Sx('SayNoDueDate', "No due date"), done: Sx('SayDone', "Done"), mine: Sx('SayMine', "Mine"), free: Sx('SayFree', "Free"), all: Sx('SayAll', "All"), takeit: Sx('SayTakeIt', "Take it"), letgo: Sx('SayLeaveIt', "Leave it"), nothing: Sx('SayNothingHere', "Nothing here"), nobody: Sx('SayNobodyHasItYet', "Nobody has it yet"),
  begin: Sx('SayBegin', "Begin"), finish: Sx('SayFinish', "Finish"), pause: Sx('SayPause', "Pause"), reopen: Sx('SayOpenItAgain', "Open it again"), steps: Sx('SaySteps', "{Steps}"), updates: Sx('SayUpdates', "Updates"), more: Sx('SayMore', "More"), less: Sx('SayLess', "Less"), stillopen: Sx('SayStillOpen1q92', "Still open: {}", '{}'), write: Sx('SayWriteSomething', "Write something"), send: Sx('SaySend', "Send"), edit: Sx('SayChange', "Change"), back: Sx('SayBack', "Back"),
  photo: Sx('SayTakeAPhoto', "Take a photo"), atleast: Sx('SayAtLeast7al4', "At least {}", '{}'), use: Sx('SayUseIt', "Use it"), cancel: Sx('SayCancel', "Cancel"), choose: Sx('SayChoose', "Choose"), find: Sx('SayFind', "Find"), needed: Sx('SayStillToBeFilledIn887t', "Still to be filled in: {}", '{}'), nocamera: Sx('SayTheCameraIsOffForThisAppTurnItOnInTheSetting0pjw', "The camera is off for this {app}. Turn it on in the settings of your phone"), remindersoff: Sx('SayRemindersAreOffForThisAppTurnThemOnInTheSett8hju', "Reminders are off for this {app}. Turn them on in the settings of your phone"), reminderslate: Sx('SayRemindersMayComeLateLetThisAppSetAlarmsAndTh2xpx', "Reminders may come late. Let this {app} set alarms, and they come on time"), forcamera: Sx('SayPhotosYouTakeAreSentWithATaskAReportOrAMessa0d5f', "Photos you take are sent with {a task}, a report or {a message}"),
  offline: Sx('SayNoSignalAsOf71ug', "No signal. As of {}", '{}'), nosignal: Sx('SayNoSignal', "No signal"), waiting: Sx('SayWaitingToBeSent22ni', "Waiting to be sent: {}", '{}'), unsent: Sx('SayNotSentYet', "Not sent yet"), tooold: Sx('SayThisPhoneHasHadNoSignalForDaysConnectItToSee1xll', "This phone has had no signal for {} days. Connect it to see your {tasks} again", '{}'), notsent: Sx('SayThisWasNotSaved6s0b', "This was not saved: {}", '{}'), retry: Sx('SayTryAgain', "Try again"), dismiss: Sx('SayDismiss', "Dismiss"), getting: Sx('SayGettingYourTasks', "Getting your {tasks}"),
  starts: Sx('SayStartsAt55yl', "Starts at {}", '{}'), dueat: Sx('SayDueAt6yo8', "Due at {}", '{}'), next: Sx('SayNext', "Next"), nonext: Sx('SayNothingIsPlanned', "Nothing is planned"), remindertitle: Sx('SayBeforeATaskBegins', "Before {a task} begins"), website: Sx('SayOpenOnTheWebsite', "Open on the website"), privacy: Sx('SayPrivacyPolicy', "Privacy policy"), you: Sx('SayYou', "You"), newmessage: Sx('SayNewMessage', "New {message}"), readby: Sx('SayReadByYouAnd2gj3', "Read by you and {}", '{}'), readbyruns: Sx('SayReadByYouAndWhoeverRuns6aw5', "Read by you, {}, and whoever runs {}", '{}', '{}'), unread: Sx('SayUnread', "Unread"), settings: Sx('SaySettings', "Settings"),
  nextguests: Sx('SayNextGuests', "Next {guests}"), guest: Sx('Say1Guest8u8q', "1 {guest}"), guests: Sx('SayGuests4wwl', "{} {guests}", '{}'), someguests: Sx('SayGuests', "{Guests}"), fromto: Sx('SayFromTo4q98', "from {} to {}", '{}', '{}'), nobooking: Sx('SayNobodyIsBookedAfterThisYet2i83', "Nobody is booked after this yet."), sleeps: Sx('SayItSleeps8xvj', "It sleeps {}.", '{}'),
  // a new task, in the words of the window the site has for it (apps/3897375.page.add.js)
  newtask: Sx('SayNewTask', "New {task}"), whattodo: Sx('SayWhatIsToBeDone45f9', "What is to be done?"), whichhome: Sx('SayWhichListing91mx', "Which {listing}?"), project: Sx('SaySpace', "{Space}"), givento: Sx('SayGivenTo', "Given to"), duewhen: Sx('SayWhenIsItDue16pz', "When is it due?"), photos: Sx('SayPhotos', "Photos"), add: Sx('SayAdd', "Add"), none: Sx('SayNone', "None"), day: Sx('SayDay', "Day"), hour: Sx('SayTime', "Time"), onlypeople: Sx('SayOnlyThePeopleOf8aqy', "Only the people of {}", '{}'), onlyyou: Sx('SayOnlyYouAndWhoeverItNames', "Only you and whoever it names"),
  // the pages of the other apps, and the conversations with guests (3901682.pages.js)
  yourname: Sx('SayYourName', "Your name"), confirmed: Sx('SayIsConfirmedTellUsWhoYouAreAndYourAccountIsRe42j6', "{} is confirmed. Tell us who you are and your account is ready.", '{}'),
  team: Sx('SayTeammates', "{Teammates}"), markdone: Sx('SayMarkAsDone', "Mark as done"), markpending: Sx('SayMarkAsPending', "Mark as pending"), earlier: Sx('SayEarlier', "Earlier"), yes: Sx('SayYes', "Yes"), no: Sx('SayNo', "No"), waitforyou: Sx('SayStepsWaitForYourYesOrNo8yva', "{} {steps} wait for your yes or no", '{}'), onewaits: Sx('Say1StepWaitsForYourYesOrNo1nl8', "1 {step} waits for your yes or no"), nonewaits: Sx('SayNothingWaitsForYourYesOrNo', "Nothing waits for your yes or no"), showall: Sx('SayShowAllSteps', "Show all {steps}"), onlythese: Sx('SayShowOnlyThese', "Show only these"), ask: Sx('SayAskAboutThis1fh2', "Ask {} about this", '{}'), inyourwords: Sx('SayInYourWordsIfYouLike79su', "In your words, if you like"), noaccount: Sx('SayNoAccountYet2gib', "No account yet?"),
  // a tree that is gone through (apps/44172.onphone.js)
  start: Sx('SayStart', "Start"), soundon: Sx('SayTurnTheSoundOn', "Turn the sound on"), soundoff: Sx('SayTurnTheSoundOff', "Turn the sound off"), signtoanswer: Sx('SaySignInToAnswerThisStep', "Sign in to answer this {step}"), keptonmench: Sx('SayYourStepsAndAnswersAreOnMench1gp2', "Your {steps} and answers are on {Mench}."), keptonphone: Sx('SayYourStepsAndAnswersAreKeptOnThisPhoneSignInA8zlm', "Your {steps} and answers are kept on this phone. Sign in, and they go with you."),
  // asking to be erased, in the words of the site (apps/7663199.page.erase.js)
  erase: Sx('SayAskToBeErased', "Ask to be erased"), erasesays: Sx('SayAnAdministratorConfirmsItFirstAndCannotRefus0r75', "{An administrator} confirms it first, and cannot refuse it. Within {} days of that, what {} is and wrote here is blanked. If nobody confirms it, it goes ahead by itself. Until it is done it can be taken back, and after it never.", '{}', '{}'), erasenow: Sx('SayWhatIsAndWroteHereIsBlankedOnUntilThenItCanB21xs', "What {} is and wrote here is blanked on {}. Until then it can be taken back, and after it never.", '{}', '{}'),
  erasewaits: Sx('SayOnYouAskedToBeErasedAnAdministratorConfirmsI0lfo', "On {}, you asked to be erased. {An administrator} confirms it first, and cannot refuse it. If nobody does, it goes ahead by itself. You are emailed the day.", '{}'), eraseday: Sx('SayWillBeErasedOn7n07', "{} will be erased on {}.", '{}', '{}'), eraseback: Sx('SayTakeItBack', "Take it back"), erasefirst: Sx('SayThisHasToBeSettledFirst6sbe', "This has to be settled first:")
});
// and what Mench has a name for is said by that name
const CALLED = { skip: ID.SKIP, like: ID.LIKE, save: ID.SAVE, gonethrough: ID.WORDS.Youre100Done };
const SLIDE = 44172, FILES = ['apple-app-site-association', 'assetlinks.json'];      // where Apple and Google look for the app of a site
const ID$ = v => { const id = N(v); return Number.isSafeInteger(id) && id > 0 ? id : 0; }, digest = v => crypto.createHash('sha1').update(v).digest('base64url');

/* q, pool, pub, born: as everywhere.  readable(me)  the words of a query for the intents (`p`) a member may open.  hidden(a)  the same for the links (`a`) whose value nobody is told
   menu(site, me) the apps in the App Menu of a site, in their order, for this member: [{ id, handle, name, cover }].  under(id)  what stands under an entity, in its order.  face(site, me)  what a site is called and wears, and where its privacy policy is read: { name, logo, colors, policy }
   tasks, talks, said, expenses, homes   the apps of the site that write each of these and read them: apps/3897375.js, 3541686.own.js, 7938657.js, 7703504.js, 3900242.homes.js
   message(site, me, body)  apps/3541686.chats.js.  messages(me)  the messages of a member's chats, as a question { sql, args }.  called(me, rows)  what an entity a connection brought in is called to a member
   seen(site, me, { intent })  writes that somebody opened an intent, and act(site, me, { verb, intent, on }) that they like it or save it: apps/3453406.js.  step(site, me, body)  one step of a walk: apps/44328.js
   sayYes(site, me, { intent, say, words })  a yes or a no to what an intent asks: apps/7756197.js
   pages()        the pages of the apps a phone has no part of its own for (3901682.pages.js).  guests(site, me)  how many guests wait for an answer of theirs, and the pages of those.  answer(site, me, { tag, text, moment })  an answer to one.  settle(site, me, { thread, done })  whether one is done
   members()      the lists whoever is a member stands on.  files(ids)  which of these entities are files: Map(id → { url, kind }).  address(cover)  a picture as this member opens it: a sealed one from the site they are on */
module.exports = ({ q, pub, born, readable, hidden, menu, under, face, tasks, talks, said, expenses, homes, message, messages, called, files, seen = async () => ({ ok: true }), act = async () => ({ ok: false }), step = async () => ({ ok: false }), pages = () => null, guests = async () => null, answer = async () => ({ ok: false }), settle = async () => ({ ok: false }), sayYes = async () => ({ ok: false }), members = async () => [ID.ACTIVE], address = c => c, now = Date.now, log = () => {} }) => {
  const { Say, Refuse } = pub, keys = async () => { const at = await born.idsOf(q, Object.values(NAMED).filter(x => typeof x === 'string')); return { ...TYPES, ...Object.fromEntries(Object.entries(NAMED).map(([k, x]) => [k, typeof x === 'number' ? x : N(at[low(x)]) || 0])) }; };
  const worded = async () => { const at = new Map((await mench.entities(q, { id: Object.values(CALLED) }, `id, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), u.name])); return { ...words(), ...Object.fromEntries(Object.entries(CALLED).map(([k, id]) => [k, at.get(id) || ''])) }; };
  const person = me => { if (!me) throw Object.assign(new Say(Sx('SaySignInFirst', "Sign in first")), { status: 401 }); if (me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };

  /* ---------- what a phone holds ---------- */
  // every intent these lead to, however deep, that the member may open
  const down = async (me, roots) => (roots.length ? await q(`WITH RECURSIVE w(id, deep) AS (SELECT unnest($1::bigint[]), 0 UNION SELECT l.intent_out, w.deep + 1 FROM w JOIN mench.active_links l ON l.intent_in = w.id AND l.entity_type = ${NEXT} AND l.intent_out IS NOT NULL AND l.entity_in IS NULL AND l.entity_out IS NULL WHERE w.deep < 12)
    SELECT DISTINCT p.id FROM w JOIN mench.active_intents p ON p.id = w.id WHERE ${readable(me)} LIMIT ${N(MAY.most)}`, [roots]) : []).map(r => N(r.id));
  async function ofTasks(site, me) {
    const { tasks: all = [], spaces: known = [] } = await tasks.list(site, me), near = await spaces.now(), here = new Set([N(site.id), ...spaces.under(near, N(site.id), true)]), own = known.filter(w => (w.member || w.follows) && !w.archived), z = await zones.now(q), last = zones.dayIn(z.site, now() + MAY.tasks * DAY), day = t => String(t.due || t.start || '').slice(0, 10), rank = t => (t.forMe ? 0 : t.pick ? 1 : 2);
    const open = all.filter(t => !t.archived && (t.done ? t.forMe && t.stateAt && now() - Date.parse(t.stateAt) < DAY : (t.forMe || t.pick || t.leads || t.mine) && (!day(t) || day(t) <= last))).sort((a, b) => rank(a) - rank(b) || (day(a) || '9').localeCompare(day(b) || '9') || b.id - a.id).slice(0, Math.floor(MAY.most / 10));
    const ids = open.map(t => t.id), replies = ids.length ? await mench.intents(q, { if: `p.id IN (SELECT l.intent_in FROM mench.active_links l WHERE l.intent_out = ANY(:ids::bigint[]) AND l.entity_type = ANY(:answers::bigint[]) AND l.entity_in IS NULL AND l.entity_out IS NULL) AND ${readable(me)}`, given: { ids, answers: ANSWERS } }, 'p.id', 'p.id DESC', MAY.once) : [];
    // what the member may do with each: set its state, take it, say when it is due, give it to somebody
    const may = Object.fromEntries(open.map(t => [t.id, [t.forMe && 'mine', t.on && 'state', t.pick && 'take', t.dates && 'due'].filter(Boolean).join(' ')]));
    // a new task stands in one of their projects: of this site, where they have one here. It is given to anybody in it
    const projects = (own.some(w => here.has(N(w.id))) ? own.filter(w => here.has(N(w.id))) : own).map(w => N(w.id)), crew = Object.fromEntries(projects.map(id => [id, [...spaces.everyone(near, id).keys()].map(N).slice(0, MAY.once)]));
    return { ids: [...ids, ...await down(me, ids), ...replies.map(r => N(r.id))], tasks: ids, may, projects, crew };
  }
  async function ofForms(me, k, apps) {
    const forms = {}, goes = {}, roots = [], lists = {}, at = id => apps.some(a => a.id === id), work = at(k.operations) || at(k.tasks), want = new Set([...(work ? [k.fix, k.supplies] : []), ...apps.map(a => a.id)]); let homed = work;
    for (const d of want.size ? (await said.look()).values() : []) {
      const f = want.has(d.app.id) && d.forms.length && await said.opens(d.app.born, me) ? await said.form(d) : null; if (!f || !(await said.fills(f, me))) continue; if (f.homes) homed = true;
      else { const { list, open } = await said.spacesFor(me, d, f); if (!list.length && !open) continue; goes[d.app.id] = { spaces: list.map(x => x.id), open: !!open }; }
      forms[d.app.id] = d.forms; roots.push(...d.forms);
    }
    const page = work ? await expenses.page(me, { view: 'form' }).catch(() => null) : null, tags = ((page && page.can && page.asks) || []).map(a => a.form).filter(Boolean); if (tags.length) { const at = (await mench.intents(q, { named: tags, if: readable(me) }, 'p.id')).map(r => N(r.id)); if (at.length) { forms[k.expenses] = at; roots.push(...at); } }
    const ids = await down(me, roots), marks = new Set(Object.values(k)), named = ids.length ? await mench.links(q, { intent_in: ids, entity_type: MENTION, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'DISTINCT l.entity_in') : [];
    for (const { entity_in: e } of named.filter(l => N(l.entity_in) === k.homes || !marks.has(N(l.entity_in)))) lists[N(e)] = N(e) === k.homes ? [] : (await under(N(e))).map(x => x.id);
    // the homes something may be asked for: one of each, by the name whoever looks after them has for it, and the day its next guest leaves. The list holds the ones the member is offered
    const got = homed ? await homes.of(me, { next: true }).catch(() => null) : null, rows = (got && got.rows) || []; if (k.homes && got) lists[k.homes] = (await homes.offered(me, got)).map(x => x.id);
    return { ids, forms, goes, lists: Object.fromEntries(Object.entries(lists).filter(([, l]) => l.length)), homes: new Map(rows.map(x => [x.id, x])) };
  }
  async function ofTalks(me) {
    const m = await messages(me), since = new Date(now() - MAY.said * DAY).toISOString(), chats = await q(`${m.sql} SELECT s.id, s.who FROM msgs s JOIN mench.interactions c ON c.id = s.id WHERE c.time > $${m.args.length + 1} ORDER BY s.id DESC LIMIT ${N(MAY.most)}`, [...m.args, since]);
    // the conversations, each by whom it is with: what was said there, how far the member read, and whether something waits
    const rows = (await talks.index(me)).rows.filter(c => ['people', 'groups', 'spaces'].includes(c.kind) && !c.bare && c.last * 1000 > Date.parse(since)), said = new Map(rows.map(c => [c.key, []])), keyOf = who => [...new Set(who.map(N))].filter(id => id !== me.id).sort((x, y) => x - y).join('+');
    for (const r of chats) { const at = said.get(keyOf(r.who)); if (at) at.push(N(r.id)); }
    const groups = rows.filter(c => c.kind === 'spaces' && c.ids), all = groups.flatMap(c => [...c.ids]), late = new Set((all.length ? await mench.interactions(q, { id: all, 'c.time': { over: since } }, 'c.id') : []).map(r => N(r.id))); for (const c of groups) said.set(c.key, [...c.ids].map(N).filter(id => late.has(id)));
    return { ids: [...said.values()].flat(), rows: rows.map(c => ({ with: c.who, kind: c.kind === 'spaces' ? 'project' : 'people', ids: said.get(c.key).sort((x, y) => x - y), top: c.top, unread: !c.read || undefined })) };
  }
  async function scope(site, me) {
    const [k, apps] = await Promise.all([keys(), menu(site, me)]), has = id => apps.some(a => a.id === id), none = { ids: [] };
    const [t, f, m] = await Promise.all([ofTasks(site, me), ofForms(me, k, apps), has(k.messages) ? ofTalks(me) : none]);
    return { k, apps, may: t.may, forms: f.forms || {}, goes: f.goes || {}, lists: { ...f.lists, ...(t.projects.length && k.projects ? { ...t.crew, [k.projects]: t.projects } : {}) }, homes: f.homes || new Map(), talks: m.rows || [], tasks: t.tasks, ids: [...new Set([...t.ids, ...f.ids, ...m.ids])].slice(0, MAY.most) };
  }

  /* Everything of a phone, as it stands now: { intents: Map(id → row), entities: Map(id → row), … }. A row ends with its stamp.
       an intent   { id, version, creator, time, hashtag, body, links: [[id, type, entity_in, entity_out, intent_in, intent_out, num, value, time]], stamp }
       an entity   { id, version, handle, name, cover, bio, links: [[…]], stamp }, a home with the day its next guest leaves (`next`), a project with the zone its days are said in (`zone`) */
  const KINDS = k => [k.image, k.video, k.listings, k.projects].filter(Boolean), ROW = 'l.id, l.entity_type AS type, l.entity_in, l.entity_out, l.intent_in, l.intent_out, l.num', cut = l => [N(l.id), N(l.type), N(l.entity_in) || 0, N(l.entity_out) || 0, N(l.intent_in) || 0, N(l.intent_out) || 0, l.num === null ? null : N(l.num), l.value || null, ...(l.time ? [new Date(l.time).toISOString()] : [])];
  async function whole(site, me) {
    const s = await scope(site, me), { k } = s, states = [k.pending, k.working, k.finished, k.cancelled].filter(Boolean), value = `CASE WHEN ${await hidden('l')} THEN NULL ELSE l.value END AS value`;
    const rows = s.ids.length ? await mench.intents(q, { id: s.ids, body: mench.SOME, if: readable(me) }, 'p.id, p.version, p.entity_creator AS creator, p.hashtag, p.body, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time') : [], ids = rows.map(r => N(r.id)), has = new Set(ids), by = new Map(ids.map(id => [id, []]));
    const types = [...new Set([MENTION, NEXT, ...ANSWERS, ONLY, ID.INCLUDES_ALL, GRANT, ID.ENTITY_NOTIFY, ...given.TYPES()])];
    for (const l of ids.length ? await mench.links(q, { intent_in: ids, entity_type: types }, ROW + ', ' + value, listOrder.LEADS('l')) : []) if (!l.intent_out || has.has(N(l.intent_out)) || ANSWERS.includes(N(l.type))) by.get(N(l.intent_in)).push(cut(l));
    // how a task stands, and each of its steps in it, is kept with the task: a step can be one of many. A step that is a task by itself stands as that task does
    const own$ = [...new Set([...s.tasks, ...ids.filter(id => by.get(id).some(l => l[1] === MENTION && l[2] === k.todo))])];
    for (const l of own$.length && states.length ? await mench.links(q, { intent_out: own$, entity_type: LISTED, entity_out: [...states, k.yes, k.no].filter(Boolean) }, `${ROW}, ${value}, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS time`, 'l.id') : []) { const at = by.get(N(l.intent_out)); if (at && has.has(N(l.intent_in))) at.push(cut(l)); }
    const intents = new Map(rows.map(r => { const id = N(r.id), links = by.get(id); return [id, { id, version: N(r.version), creator: N(r.creator), time: new Date(r.time).toISOString(), hashtag: r.hashtag, body: r.body, links, stamp: digest(r.version + ':' + links.map(l => l[0]).join()).slice(0, 8) }]; }));
    // who comes next to the home of a task, so that beds and towels are set for as many as were booked: how many, and from which day to which
    const asks = s.tasks.filter(id => has.has(id)).map(id => { const at = by.get(id).filter(l => l[1] === MENTION && l[2]), day = key => (at.find(l => l[2] === k[key]) || [])[7]; return { id, ids: at.map(l => l[2]), day: String(day('start') || day('due') || '').slice(0, 10) }; });
    // no form opens from a task on a phone: so the home of each task held here can be picked as well, whoever cleans it
    if (s.lists[k.homes]) { const had = new Set(s.lists[k.homes]), at = new Set(asks.flatMap(x => x.ids)); s.lists[k.homes] = [...s.homes.values()].filter(x => had.has(x.id) || (x.all || [x]).some(y => at.has(y.id))).map(x => x.id); }
    const comes = homes.ahead && asks.length ? await homes.ahead(me, asks).catch(() => []) : [], ahead = Object.fromEntries(asks.map((x, i) => [x.id, comes[i]]).filter(([, x]) => x));
    // every entity they name, whoever wrote them, what the lists hold, and the apps
    // whom somebody can write to: their teammates in the spaces of this site. What two of a space write to each other is read by whoever runs it too (spaces.js, beside): which that is with each, so that a phone says it before anything is sent
    const near = await spaces.now(), here = new Set([N(site.id), ...spaces.under(near, N(site.id), true)]), team = s.apps.some(a => a.id === k.messages) ? [...spaces.mates(near, me.id, here).keys()].slice(0, MAY.once) : [], beside = {};
    for (const who of new Set([...team, ...s.talks.filter(c => c.kind === 'people' && c.with.length === 1).map(c => c.with[0])])) { const [at] = spaces.beside(near, me.id, who); if (at) beside[who] = at; }
    const want = [...new Set([me.id, N(site.id), ...team, ...Object.values(beside), ...s.apps.map(a => a.id), ...Object.keys(s.forms).map(N), ...Object.values(s.goes).flatMap(g => g.spaces), ...(s.apps.some(a => a.id === k.operations) ? [k.inventory, k.payroll] : []), ...(s.apps.some(a => a.id === k.tasks) ? [k.mytasks, k.unassigned] : []), ...states, ...Object.values(s.lists).flat(), ...s.talks.flatMap(c => c.with), ...rows.map(r => N(r.creator)), ...[...by.values()].flat().flatMap(l => [l[2], l[3]])])].filter(Boolean), found = await mench.entities(q, { id: want }, `id, version, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover, split_part(coalesce(bio, ''), E'\\n', 1) AS bio`);
    // what each stands under, where that decides how it is shown: a photo, a video, a listing, a project, a person (whichever list of members they are on)
    const names = await called(me, found).catch(() => new Map()), folk = (await members()).map(N), stands = new Map(), z = await zones.now(q); for (const l of await mench.links(q, { entity_in: [...KINDS(k), ...folk], entity_out: want, entity_type: INCLUDE, alone: true }, ROW, 'l.id')) {
      const own = cut(l), at = stands.get(own[3]) || stands.set(own[3], []).get(own[3]); if (folk.includes(own[2])) own[2] = k.people; if (!at.some(x => x[2] === own[2])) at.push(own); }
    const entities = new Map(found.map(u => { const id = N(u.id), home = s.homes.get(id), name = home ? home.t : names.has(id) ? names.get(id) || u.handle : u.name, bio = home ? [home.parent, home.city].filter(Boolean).join(', ') : names.has(id) ? '' : u.bio, links = stands.get(id) || [], next = (home && home.next) || undefined, zone = links.some(l => l[2] === k.projects) ? z.of(id) : undefined;
      return [id, { id, version: N(u.version), handle: u.handle, name, cover: address(u.cover), bio, ...(next ? { next } : {}), ...(zone ? { zone } : {}), links, stamp: digest([u.version, name, bio, next, zone, links.map(l => l[0])].join()).slice(0, 8) }]; }));
    // what stands beside Tasks and Messages, each a page of its own: the plan of the day, for whoever has a task at a home, as its tasks stand, and the chats with guests and with AI models
    const all$ = pages(), chats = s.apps.some(a => a.id === k.messages), homes$ = s.tasks.filter(id => (by.get(id) || []).some(l => l[1] === MENTION && (stands.get(l[2]) || []).some(x => x[2] === k.listings))), days = [0, 1].map(i => zones.dayIn(z.site, now() + i * DAY));
    const tasks$ = s.apps.some(a => a.id === k.tasks), beside$ = all$ && all$.beside ? await all$.beside(site, me, { asks: tasks$ ? k.tasks : chats ? k.messages : 0, chats, waits: chats ? await guests(site, me).catch(() => null) : null, walks: s.apps.some(a => a.id === SLIDE), plan: homes$.length && tasks$ ? { app: k.tasks, days, mark: digest(homes$.map(id => intents.get(id).stamp).join()).slice(0, 8) } : null }) : {};
    // what can be reported from a task that is about a home, in the order Mench has it: a form, or what its home has of everything
    const reports = tasks$ && k.reports ? (await under(k.reports)).map(e => e.id).filter(id => s.forms[id] && !s.goes[id] || (id === k.inventory && all$ && all$.has(id))) : [];
    const own = await face(site, me), app = { reports, menu: s.apps.map(a => a.id), pages: all$ ? [...s.apps.map(a => a.id), ...(s.apps.some(a => a.id === k.operations) ? [k.inventory, k.payroll] : [])].filter(id => id && all$.has(id) && ![k.tasks, k.operations, k.messages].includes(id)) : [], ...beside$, site: { id: N(site.id), ...own }, me: me.id, keys: k, lists: s.lists, forms: s.forms, goes: s.goes, may: s.may, talks: s.talks, beside, ahead,
      numbers: { shows: MAY.shows, once: MAY.once, before: MAY.before, wide: MAY.wide, good: MAY.good, waits: MAY.waits } };
    const mark = digest(JSON.stringify(app) + [...intents.values(), ...entities.values()].map(r => r.id + r.stamp).sort().join()).slice(0, 22);
    return { intents, entities, app, mark };
  }

  /** GET /api/phone/site: what an app is made with, and shows before anybody has signed in there: what the site is called and wears, and the words of the app */
  async function about(site) { const says = await worded(), all = pages(), doors = all ? await all.doors(site).catch(() => []) : [], open = all && all.open ? all.open(await menu(site)) : []; return { ok: true, site: { id: N(site.id), ...await face(site), ...(doors.length ? { doors } : {}), ...(open.length ? { open: open.map(a => ({ id: a.id, name: a.name, cover: address(a.cover || '') })) } : {}) }, words: says, said: digest(JSON.stringify(says)).slice(0, 8) }; }

  /** What Apple and Google ask a site for, so that a link to it opens its own app on a phone that has it: `file` is what stands behind /.well-known/. Which app that is, the site says on Mench (@AppOnIPhone, @AppOnAndroid). null where it says none
      @param {{ id: number }} site @param {string} file */
  async function opens(site, file) {
    const apple = file === FILES[0], field = N(await born.idOf(q, apple ? 'AppOnIPhone' : 'AppOnAndroid')) || 0, [l] = field ? await mench.links(q, { entity_in: field, entity_out: N(site.id), entity_type: INCLUDE, alone: true, value: mench.SOME }, 'l.value', 'l.id DESC', 1) : [];
    const [app, ...prints] = String((l && l.value) || '').trim().split(/[\s,]+/).filter(Boolean); if (!app || (!apple && !prints.length)) return null;
    if (!apple) return [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: app, sha256_cert_fingerprints: prints } }];
    const k = await keys(), at = (await menu(site)).filter(a => [k.tasks, k.operations, k.messages].includes(a.id)).map(a => '/' + low(a.handle));      // (only the apps that are made for phones: every other page of the site stays with the browser)
    return { applinks: { details: [{ appIDs: [app], components: at.flatMap(p => [{ '/': p }, { '/': p + '/*' }]) }] } };
  }

  /** POST /api/phone/read */
  async function read(site, me, body = {}) {
    person(me); const x = await whole(site, me), had = body.has && typeof body.has === 'object' ? body.has : null, says = await worded(), told = digest(JSON.stringify(says)).slice(0, 8), at = new Date(now()).toISOString(), said$ = body.words === told ? {} : { words: says, said: told };
    if (body.mark === x.mark) return { ok: true, same: true, at, ...said$ };
    if (!had && body.mark) return { ok: true, ask: true, at };
    const lack = kind => { const h = (had && had[kind]) || {}; return [...x[kind].values()].filter(r => h[r.id] !== r.stamp); }, gone = kind => Object.keys((had && had[kind]) || {}).filter(id => !x[kind].has(N(id))).map(N);
    const all = [...lack('entities').map(r => ['entities', r]), ...lack('intents').map(r => ['intents', r])], part = all.slice(0, MAY.once), more = all.length > part.length;
    return { ok: true, at, mark: more ? undefined : x.mark, more: more ? all.length - part.length : undefined, ...x.app, ...said$, entities: part.filter(p => p[0] === 'entities').map(p => p[1]), intents: part.filter(p => p[0] === 'intents').map(p => p[1]), gone: { intents: gone('intents'), entities: gone('entities') } };
  }

  /* ---------- what was done on a phone ---------- */
  const tagOf = async id => { const [p] = id ? await mench.intents(q, { id }, 'hashtag') : []; if (!p) throw new Say(Sx('SayWhatThisWasAboutIsNotOnMenchAnyMore5efl', "What this was about is not on {Mench} any more")); return p.hashtag; };
  const handles = async ids => { const at = new Map((ids.length ? await mench.entities(q, { id: ids }, 'id, handle') : []).map(u => [N(u.id), u.handle])); if (ids.some(id => !at.has(id))) throw new Say(Sx('SaySomebodyOrSomethingNamedHereIsNotOnMenchAnyM1rzy', "Somebody or something named here is not on {Mench} any more")); return ids.map(id => at.get(id)); };
  // what an intent made on a phone links to: { replies, people, files, steps: [{ step, value }], picked: Map(entity → how many of it, or null) }
  async function linksOf(x) {
    const links = (Array.isArray(x.links) ? x.links : []).slice(0, 400), of = (type, side) => links.filter(l => N(l.type) === type && ID$(l[side])), named = of(MENTION, 'entity_in').map(l => ({ id: ID$(l.entity_in), n: l.value === undefined || l.value === null || l.value === '' ? null : N(l.value) })), are = await files(named.map(l => l.id));
    return { replies: of(REPLY, 'intent_out').map(l => ID$(l.intent_out)), people: of(ONLY, 'entity_in').map(l => ID$(l.entity_in)), files: named.filter(l => are.has(l.id)).map(l => l.id), steps: of(NEXT, 'intent_out').map(l => ({ step: ID$(l.intent_out), value: String(l.value ?? '') })), picked: new Map(named.filter(l => !are.has(l.id)).map(l => [l.id, l.n])) };
  }
  /** What was filled in, by the steps of a form as its app takes it: { a step's hashtag: … }. Whatever was picked goes to the step whose list holds it @param {any} me @param {any} f @param {any} l */
  async function filled(me, f, l) {
    const out = {}, name = new Map([...l.picked.keys()].length ? (await mench.entities(q, { id: [...l.picked.keys()] }, 'id, handle')).map(u => [N(u.id), u.handle]) : []), at = new Map(l.steps.map(s => [s.step, s.value])), shows = await handles(l.files); let first = true;
    for (const s of f.steps) {
      if (s.kind === 'file') { if (first && shows.length) out[s.hashtag] = shows; first = false; continue; }
      if (s.options) { const got = s.options.filter(o => at.has(o.id)).map(o => o.hashtag); if (got.length) out[s.hashtag] = s.kind === 'several' ? got : got[0]; continue; }
      if (s.list) { const own = s.list === f.genie ? null : new Set((await under(s.list)).map(e => e.id)), got = [...l.picked].filter(([id, n]) => name.has(id) && (own ? own.has(id) : n === null)); if (got.length) out[s.hashtag] = s.kind === 'counts' ? Object.fromEntries(got.map(([id, n]) => [name.get(id), n])) : s.kind === 'picks' ? got.map(([id]) => name.get(id)) : name.get(got[0][0]); continue; }
      if (at.has(s.id) && at.get(s.id)) out[s.hashtag] = at.get(s.id);
    }
    return out;
  }
  async function intent(site, me, x, k, moment) {
    const l = await linksOf(x), words$ = String(x.value || ''), app = ID$(x.app);
    // a form of an app whose page is said on Mench: of several, the one whose first intent it names, for the project it names. One that was filled in from a task, such as a cleaning, answers that task (apps/7938657.from.js)
    const d = app && !l.people.length ? [...(await said.look()).values()].find(x => x.app.id === app) : null; if (d) {
      const root = d.forms.find(id => l.steps.some(x => x.step === id)) || d.forms[0], f = root ? await said.form({ ...d, form: root }) : null; if (!f) throw new Say(Sx('SayThisAppHasNoFormToFillIn', "This {app} has no {form} to fill in"));
      const shape = await spaces.now(), space = [...l.picked.keys()].find(id => shape.byId.has(id) && !f.steps.some(x => x.list && x.list === id)); return said.add(site, me, d.app.born, { form: d.forms.length > 1 ? await tagOf(root) : undefined, space: space && !f.homes ? (await handles([space]))[0] : undefined, from: l.replies.length ? await tagOf(l.replies[0]) : undefined, given: await filled(me, f, l) }); }
    if (app && app === k.expenses) {      // the amount is the number that was written, and the rest its words
      const asks = new Map((l.steps.length ? await mench.links(q, { intent_in: l.steps.map(s => s.step), entity_in: ID.NUMBER, entity_type: MENTION }, 'l.intent_in') : []).map(r => [N(r.intent_in), true])), [home] = [...l.picked.keys()];
      return expenses.act(site, me, { do: 'log', amount: (l.steps.find(s => asks.has(s.step)) || {}).value, words: l.steps.filter(s => !asks.has(s.step) && s.value).map(s => s.value).join('. ') || words$, listing: home ? (await handles([home]))[0] : '', from: l.replies.length ? await tagOf(l.replies[0]) : undefined, files: await handles(l.files) }); }
    if (l.people.length) {      // a message, and what it is about, each on a line of its own: what an agent is asked from the page of a home, or from a task, is asked with that as its context
      const about = [...(await handles([...l.picked.keys()])).map(h => '@' + h), ...(await Promise.all(l.steps.map(s => tagOf(s.step)))).map(t => '#' + t)];
      return message(site, me, { to: (await handles(l.people.filter(id => id !== me.id))), text: words$.trim() || l.files.length ? [words$, ...about].filter(Boolean).join('\n') : '', files: await handles(l.files), reply: l.replies.length ? await tagOf(l.replies[0]) : '' }); }
    if (!l.replies.length && app && app === k.tasks) return task(site, me, x, words$, l, k);
    if (l.replies.length && app && app === k.messages) return answer(site, me, { tag: await tagOf(l.replies[0]), text: words$, moment });
    if (!l.replies.length) throw new Say(Sx('SayItSaysNeitherWhomItIsForNorWhatItAnswers', "It says neither whom it is for nor what it answers"));
    const about = await tagOf(l.replies[0]);
    if (l.steps.length) {      // the answer to a step of a task: the first is the step, any other a choice that was picked there
      const [first, ...picks] = l.steps, tags = await Promise.all(picks.map(p => tagOf(p.step)));
      return tasks.answer(site, me, { task: about, step: await tagOf(first.step), files: await handles(l.files), value: first.value, picks: tags, details: Object.fromEntries(picks.map((p, i) => [tags[i], p.value])) }); }
    return tasks.comment(site, me, { task: about, text: [words$, ...(await handles(l.files)).map(h => '@' + h)].filter(Boolean).join('\n') });
  }
  /** A new task, as its links say it: the project it stands in, whoever has it, its day, and what else it is about, such as a home. Kept to the people of its project, as the site begins one @param {any} site @param {any} me @param {any} x @param {string} words$ @param {any} l @param {any} k */
  async function task(site, me, x, words$, l, k) {
    const p = await spaces.now(), links = Array.isArray(x.links) ? x.links : [], names = [...l.picked.keys()].filter(id => id !== k.due), [space] = names.filter(id => p.byId.has(id)), has = links.filter(n => N(n.type) === given.WORK && ID$(n.entity_in)).map(n => ID$(n.entity_in)).slice(0, 30);
    const due = links.find(n => N(n.type) === MENTION && ID$(n.entity_in) === k.due), lines = [...(await handles([...names.filter(id => !p.byId.has(id)), ...l.files])).map(h => '@' + h), ...(await handles(has)).map(h => given.now.mark + h)];
    return tasks.create(site, me, { text: [words$, ...(lines.length ? ['', ...lines] : [])].join('\n'), due: due ? String(due.value || '') : undefined, space: space ? (await handles([space]))[0] : '', private: true });
  }
  /* One of them, handed to what writes it. `moment`: when it was made */
  async function one(site, me, x, k, moment) {
    const type = ID$(x.type), states = { [k.pending]: 'Pending', [k.working]: 'Working', [k.finished]: 'Finished', [k.cancelled]: 'Cancelled' }, yn = { [k.yes]: 'yes', [k.no]: 'no' }, about = ID$(x.intent_out) || ID$(x.intent_in), out = ID$(x.entity_out);
    // (what a loop, an agent or somebody asks by itself, or the same of each step of a task)
    if (type === LISTED && out && yn[out] && ID$(x.app) === k.yesorno) return sayYes(site, me, { intent: await tagOf(ID$(x.intent_in)), say: x.replaces ? '' : yn[out], words: String(x.value || '') });
    if (type === LISTED && out && yn[out]) return tasks.setState(site, me, { task: await tagOf(about), step: await tagOf(ID$(x.intent_in)), say: x.replaces ? '' : yn[out] });
    if (type === LISTED && states[out]) {
      const step = ID$(x.intent_in), [last] = await mench.links(q, { with: { c: 'id' }, entity_type: LISTED, intent_in: step, intent_out: about, entity_out: Object.keys(states).map(N).filter(Boolean) }, 'l.id, l.entity_in, l.entity_out, c.time', 'l.id DESC', 1);
      if (last && N(last.entity_in) !== me.id && Date.parse(last.time) > moment && N(last.entity_out) !== out) return { ok: false, later: true, error: Sx('SaySomebodyElseChangedThisAfterYouDidAndTheirsS38f5', "Somebody else changed this after you did, and theirs stands") };
      return tasks.setState(site, me, { task: await tagOf(about), step: step === about ? undefined : await tagOf(step), state: states[out], switch: true }); }
    if (given.TYPES().includes(type) && ID$(x.entity_in) === me.id) return tasks.assign(site, me, { task: await tagOf(ID$(x.intent_in)), ...(x.replaces ? { leave: true } : { take: true }) });
    if (type === MENTION && ID$(x.entity_in) === k.due) return tasks.edit(site, me, { task: await tagOf(ID$(x.intent_in)), due: String(x.value || '') });
    if ([ID.LIKE, ID.SAVE].includes(type) && ID$(x.entity_in) === me.id) return act(site, me, { verb: type === ID.LIKE ? 'like' : 'save', intent: await tagOf(about), on: !x.replaces });
    if (type === ID.WENT && ID$(x.entity_in) === me.id) {
      const l = await linksOf(x), kinds = { [ID.TEXT]: 'text', [ID.NUMBER]: 'number', [ID.DATE]: 'date', [ID.URL]: 'url' }, values = Object.fromEntries((Array.isArray(x.links) ? x.links : []).filter(n => N(n.type) === MENTION && kinds[N(n.entity_in)]).map(n => [kinds[N(n.entity_in)], String(n.value ?? '')])), words$ = Object.values(values);
      return step(site, me, { root: await tagOf(ID$(x.intent_out)), intent: await tagOf(ID$(x.intent_in)), picks: await Promise.all(l.steps.map(p => tagOf(p.step))), value: words$.length === 1 ? words$[0] : undefined, values, file: (await handles(l.files))[0] }); }
    if (type === SEEN_INTENT && ID$(x.entity_in) === me.id) { const [p] = await mench.intents(q, { id: ID$(x.intent_in) }, 'hashtag'); return p ? seen(site, me, { intent: p.hashtag }) : { ok: true }; }      // (nobody is told that what they looked at is gone)
    if (type === SEEN_ENTITY && ID$(x.entity_out) === me.id) { const who = [].concat(x.with || x.entity_in).map(ID$).filter(Boolean); await talks.act(site, me, (await handles(who)).map(h => '@' + h).join('+'), 'read'); return { ok: true }; }
    if (type === MENTION && k.done && ID$(x.entity_in) === k.done) return settle(site, me, { thread: await tagOf(ID$(x.intent_in)), done: !x.replaces });
    if (type === INTENT) return intent(site, me, x, k, moment);
    throw new Say(Sx('SayThisAppIsTooOldForThatBringItUpToDate03gt', "This {app} is too old for that. Bring it up to date"));
  }
  const wrote = async (me, at) => { const [r] = await mench.interactions(q, { time: at, entity_creator: me.id }, 'id', '', 1); return r ? N(r.id) : 0; };
  /** POST /api/phone/write: what was done, in the order it was done. Each is answered: { ok } or { ok: false, error }, and `again` where it is worth another try. What comes after one of those waits with it */
  async function write(site, me, body = {}) {
    person(me); const did = Array.isArray(body.did) ? body.did.slice(0, 200) : [], k = await keys(), out = []; let stopped = false;
    for (const x of did) {
      if (stopped) { out.push({ ok: false, again: true }); continue; }
      const t = Date.parse(x && x.at), moment = Math.min(t, now()), at = Number.isFinite(t) ? new Date(moment).toISOString() : '';
      if (!at || now() - t > MAY.waits * DAY) { out.push({ ok: false, error: Sx('SayThisWasDoneTooLongAgoToBeWrittenNow', "This was done too long ago to be written now") }); continue; }
      try {
        if (await wrote(me, at)) { out.push({ ok: true, had: true }); continue; }
        const done = await layer.when(at, ID$(x.app), () => one(site, me, x, k, moment));
        out.push(done && done.ok === false ? { ok: false, later: done.later, error: done.error || (done.busy ? Sx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again") : '') } : { ok: true, hashtag: done && done.hashtag });
      } catch (e) {
        if (e instanceof Say || e instanceof Refuse) out.push({ ok: false, error: e.message });
        else { log('[phone] what member ' + me.id + ' did was not written: ' + String(e && e.message).slice(0, 200)); out.push({ ok: false, again: true }); stopped = true; }
      }
    }
    return { ok: true, did: out };
  }
  return { about, opens, read, write, scope, whole, keys, words };
};
Object.assign(module.exports, { NAMED, TYPES, FILES, CALLED, MAY, words });
