// https://mench.com/@10957 Superpowers
// The proof that every superpower opens what it is for, and nothing stands open without it. What Mench is, in full: https://mench.com/about
//
//   node tools/superpowers.js <the address of a site> <a file its log is written to> <the address of a made-up Guesty> [some of them, by name: GuestAnswering,Deleting]
//
// On a new Mench (tools/begin.js) that nobody joined yet: its first person, who administers it; a head, who makes a project and connects Guesty (tools/guesty.js, in which everything is made up); a mate, who is in that project and runs
// nothing; and a stranger to it. What everybody has on a new Mench is taken back first. Then the mate does the one thing each superpower is for (TRIES), and it has to be so:
//   without it        refused, and the answer names this superpower, so that it can be asked for (`lacks`)
//   with it           done, or at least not refused for that
//   taken back        refused again
//   for one project   where it can be given so (@HeldWithinSpaces), by the head and not by the administrator: done there
//   with a yes first  where it can wait (@CanWaitForAYes): nothing is done, a message waits for the yes of the head, and nothing is done after their no. Of some the yes is said, and it is done then
// and a stranger who was given one for that project does nothing in it. Nor does whoever presses Follow on one hold it by that: they are told which one to ask for. A superpower that stands on Mench and is not tried here is a fault as well: whoever makes one says here how it is tried.
// GitHub runs it every night on the file mench.com gives out, and after every push with the code that was pushed (.github/workflows/superpowers.yml), and a door that is open and should be shut, or shut and should be open, is told to whoever runs the site by Mench Tests (@TestEverySuperpower).
'use strict';
const { people, byHand } = require('./proof'), { noted } = require('./iphone'), sleep = ms => new Promise(r => setTimeout(r, ms)), word = () => Math.random().toString(36).slice(2, 7), short = (r, n = 260) => JSON.stringify(r === undefined ? null : r).slice(0, n);
const day = k => new Date(Date.now() + k * 86400000).toISOString().slice(0, 10), CLIENT = 'demoCustomer', HELD = 1300;      // HELD: how long a site takes, at the most, to hear of what was just said (ms)
const good = (r, what) => { if (!r || r.error || r.ok === false) throw new Error(what + ': ' + ((r && r.error) || short(r))); return r; };
const idea = (title, lines, text = 'So it is.') => ({ text: title + ' ' + word() + '\n\n' + text + '\n\n' + lines });

/* What each is tried with: [what somebody does, was it done?]. `x`: what stands ready (ready, below); `as`: who does it. Where the second is left out it was done as long as the answer does not name a superpower that is missing: what it says
   besides, such as that the other service refused it, is no matter of who may. `yes`: a yes is said to it once it waits, and this is asked to see that it was done */
const TRIES = x => {
  const { space, home, stay, later, head, boss } = x, page = action => [as => as.get('/api/me'), r => ((r.entity || {}).powers || []).includes(action)];      // (a button of the page alone: what the page is told is all there is)
  const edit = (k, to, p = 'Listings') => as => as.post('/api/listings/editor', { changes: [{ h: home.h, p, k, to }], confirmed: true }), made = async (who, body) => good(await who.post('/api/intents', body), 'an intent').hashtag, entity = async (who, name) => good(await who.post('/api/manage/entity', { name: name + ' ' + word() }), 'an entity');
  const intents = lines => [as => as.post('/api/intents', idea('Try ' + word(), lines + '\n;@' + as.handle))], task = (body = {}) => x.task(body);
  return {
    // guests
    GuestAnswering: [as => as.post('/api/msg/send', { thread: x.thread, text: 'Hello there, ' + word(), way: '' })],
    ContactSeeing: [as => as.get('/api/people?kind=Guests'), r => /@example|"(?:phone|email)":"[^"]/i.test(short(r, 1e6))],
    MoneySeeing: [as => as.get('/api/reservations?status=booked&sort=in'), r => (r.rows || []).some(s => s.total !== null && s.total !== undefined)],
    GuestPageSetup: [as => as.post('/api/gueststay/set', { space, do: 'first', on: false })],
    GuestIDOpening: [async as => ({ status: (await fetch(x.base + '/api/gueststay/id?stay=' + stay.h, { headers: as.head })).status }), r => r.status !== 403],      // (a file, and no answer of its own: whoever may open it is told that there is none)
    DepositCharging: [as => as.post('/api/gueststay/set', { do: 'charge', stay: stay.h, price: '10', why: 'A broken lamp', confirmed: true })],
    UpsellDeciding: [as => as.post('/api/upsells', { space, do: 'own', own: '', title: 'A bottle of wine ' + word(), about: 'Red or white', price: '30', each: false, homes: [] })],
    PhoneAnswering: [as => as.post('/api/msg/line', { connection: x.connection, number: '+16045550100', what: 'assistant', agent: 'Genie', on: true })],
    GenieTeaching: [as => as.post('/api/intents', idea('Say where to park', '@Skill\n;@' + space, 'There is a stall behind the home.'))],
    GenieAutopilot: [as => as.post('/api/genieai', { do: 'auto', space, auto: true, from: 90 })],
    // reservations
    ReservationMaking: [as => as.post('/api/reservations/new', { kind: 'guest', listing: home.h, in: day(700), out: day(702), guests: { adults: 1 }, guest: { first: 'New', last: 'Guest', email: 'new@example.com', phone: '+16045550000' }, status: 'reserved', confirm: true })],
    ReservationChanging: [as => as.post('/api/reservations/change', { do: 'dates', booking: later.h, in: day(710), out: day(713), why: 'They asked for it', confirm: true })],
    ReservationCancelling: [as => as.post('/api/reservations/change', { do: 'end', booking: later.h, why: 'They asked for it', confirm: true })],
    NightBlocking: [as => { x.off = 715 + 3 * x.turn++; return as.post('/api/reservations/nights', { listing: home.h, in: day(x.off), out: day(x.off + 2), why: 'Painting', confirm: true }); }, undefined, { yes: async () => (await (await fetch(x.guesty + '/__told')).json()).some(a => a.changes.some(c => /calendar/.test(c.what) && c.body.includes(day(x.off)))) }],      // (Guesty was told of exactly these nights)
    ReservationSyncing: [as => as.post('/api/tasks/checkoutsync', { dry: true })],
    // homes
    ListingEditing: [edit(x.tag, 1, 'ListingTags')], ListingContent: [edit('Title', 'A title by ' + word())],
    ListingCustomFields: [as => as.post('/api/listings/editor', { changes: [{ h: home.h, p: x.field.p, k: x.field.k, to: x.field.is === 'number' ? '120' : x.field.choices ? x.field.choices[0] : 'Said ' + word() }], confirmed: true })],
    ListingMatching: [as => as.post('/api/listings/mapping', { do: 'map', kind: 'unit', homes: [[x.homes[2].h, x.homes[3].h]], confirmed: true })],
    ChannelChoosing: [as => as.post('/api/listingchannels', { do: 'cells', cells: [{ listing: home.h, channel: x.channel }], set: x.turn++ % 2 ? 'counts' : 'na' })],
    PriceChanging: [as => as.post('/api/pms/settings', { connection: x.connection, changes: [{ h: home.h, k: 'PMSPriceBase', to: '200' }], confirmed: true })],
    LeaseEditing: [as => as.post('/api/directrentals', { do: 'set', listing: home.h, what: 'rent', value: '1200' })],
    StockSetting: [as => as.post('/api/inventory', { do: 'track', name: 'Bath towels ' + word(), should: '6', listings: [home.h] }), undefined, { yes: async () => /Bath towels/.test(short(await head.get('/api/inventory'), 1e6)) }],
    QRCodeRenewing: [as => as.post('/api/homecodes/set', { do: 'anew', home: home.h, confirmed: true })],
    // tasks and leads
    TaskAssigning: [async as => as.post('/api/tasks/assign', { task: await task(), people: [x.third.handle] })],
    TaskArchiving: [async as => as.post('/api/tasks/archive', { task: x.last = await task(), on: true }), undefined, { yes: async () => /"archived":true/.test(short(await boss.get('/api/tasks/' + x.last), 1e6)) }],
    EarlyTaskFinishing: [async as => as.post('/api/tasks/state', { task: await task({ for: as.handle, steps: true }), state: 'Finished' })],
    TaskListEditing: page('maychangedatesinthelist'),
    TimeCorrecting: [as => as.post('/api/tasks/time', { entry: x.entry, start: new Date(Date.now() - 7200000 - Math.floor(Math.random() * 9e5)).toISOString(), end: new Date(Date.now() - 3600000).toISOString() })],
    LeadHandling: [as => as.post('/api/people/leads', { do: 'change', lead: x.lead, kind: 'HomeOwners', values: { name: 'Lena Lead', email: 'lena@example.com', details: 'Said ' + word() } })],
    // money
    EarningsReading: [as => as.get('/api/pacereport?day=' + day(0)), r => (r.lines || []).length > 0],
    PayrollRunning: [as => as.get('/api/payroll'), r => (r.spaces || []).some(s => [s.handle, s.h].includes(space))],
    ExpenseApproving: [as => as.post('/api/expenses', { do: 'decide', space, item: x.expense, to: 'yes' })],
    ExpenseLogging: [as => as.get('/api/expenses'), r => !!r.any],
    GenieBillPaying: [as => as.get('/api/geniebilling'), r => (r.companies || []).some(c => c.handle === space)],
    Billing: [as => as.post('/api/geniebilling/admin', { do: 'nothing' })],
    AgentFunding: [as => as.post('/api/customagents', { do: 'gives', agent: x.agent, model: 'ChatGPT', on: true })],
    // projects
    ProjectManagement: [as => as.post('/api/spaces', { do: 'new', name: 'Crew ' + word() })],
    ProjectRunning: [as => as.get('/api/spaces/one?space=' + x.other), r => r.ok === true],
    ProjectSettings: [as => as.post('/api/spaces', { do: 'settings', space, fields: { [x.currency.field]: { options: [x.currency.options[x.turn++ % 2]] } } }), undefined, { yes: async () => true }],
    AdministratorGiving: [as => as.post('/api/spaces', { do: 'role', space, member: x.third.handle, role: x.turn++ % 2 ? 'member' : 'admin' })],
    MemberAdding: [as => as.post('/api/spaces', { do: 'teammate', space: x.own(as), name: 'Tess ' + word(), email: word() + word() + '@example.com' })],
    ProjectMenuEditing: [as => as.post('/api/leftmenu', { of: 'space', space: x.own(as), items: x.menu })],
    // AI
    GenieAsking: page('mayaskgenie'), SeeingWhatIsInPlay: page('mayreadskillsinplay'),
    AIModelConnecting: [as => as.post('/api/ai/connect', { app: 'ChatGPT', key: 'sk-proj-' + 'x'.repeat(40) })],
    AgentMaking: [as => as.post('/api/customagents', { do: 'new', name: 'Helper ' + word(), says: 'Helps.' })],
    SkillWriting: intents('@Skill'), LoopStarting: intents('@Skill\n@Loops 0 9 * * *'), FormMaking: intents('@start'),
    SkillApproving: [async as => { const tag = await x.skill(); return as.post('/api/skills/decide', { skill: tag.tag, space, version: tag.version, yes: true }); }],
    LoopManaging: [as => as.get('/api/loops'), r => short(r, 1e6).includes(x.loop)],
    OutsideAgents: page('mayuseoutsideagents'),
    // what is connected
    AppManagement: [as => as.post('/api/pms/connect', { pms: 'PriceLabs', spaces: [x.own(as)], values: { PMSAPIKey: 'x'.repeat(30) }, permissions: {} })],
    ConnectionManaging: [as => as.post('/api/pms/serve', { connection: x.connection, on: true })],
    APIKeyMaking: [as => as.post('/api/keys', { name: 'Script ' + word(), may: 'read' })],
    PasswordKeeping: [as => as.post('/api/vault', { do: 'open' })],
    WebsiteVerifying: [as => as.post('/api/website', { domain: word() + '.example.com' })],
    // what they write
    LeftMenuEditing: [as => as.post('/api/pins', { intent: x.intent, on: true })], Publishing: page('mayusenewbutton'),
    TreeBuilding: [as => as.post('/api/treemap/keep', { root: '*1', changes: {}, made: { '*1': { words: 'A tree ' + word(), form: '', parts: [] } } })],
    EntityMaking: [as => as.post('/api/manage/entity', { name: 'A Thing ' + word() })], ListSending: [as => as.post('/api/tolist', { do: 'send', intent: x.intent, list: as.handle, by: '' })],
    // the whole site
    EntityEditing: [as => as.post('/api/manage/entity/' + x.thing.id, { name: 'Renamed ' + word(), handle: x.thing.handle, cover: x.thing.cover, bio: '' })],
    EntityMerging: [async as => as.post('/api/manage/merge/' + (await entity(boss, 'One of Two')).id, { into: (await entity(boss, 'Two of Two')).handle, confirmed: true })],
    IntentEditing: [as => as.post('/api/intents', { edit: x.open.id, text: 'Said otherwise ' + word() })],
    Deleting: [async as => as.post('/api/manage/entity/' + (await entity(boss, 'Goes')).id + '/remove', { confirm: 'asked' })],
    RuleWriting: [as => as.post('/api/intents', { edit: x.rule.id, text: x.rule.text.replace(/\n\n/, '\n\nSaid again ' + word() + '.\n\n') })],
    DefaultMenuEditing: [as => as.post('/api/leftmenu', { of: 'site', items: x.menu })],
    ReportReading: [as => as.get('/api/intent/' + x.report), r => /is no good/.test(r.text || '')],
    PrivateReading: [as => as.get('/api/intent/' + x.loop), r => /So it is/.test(r.text || '')],
    HistoryReading: [as => as.get('/api/interactions'), r => !r.locked && Array.isArray(r.rows)],
    LoggingInAsOthers: [as => as.post('/api/loginas', { who: 'nobody' + word() })],
    ErasingOnRequest: [as => as.post('/api/mydata/erase', { entity: x.third.handle, confirm: '' })],      // (their handle is not typed, so nobody is erased)
    SiteUpkeep: [as => as.get('/api/background'), r => !r.locked && Array.isArray(r.jobs)],
    GoingPastTheLimits: page('maygopastlimits'),
    SuperpowerGiving: [async as => { const of = x.ids.publishing; await x.set(boss, { do: 'give', power: of, who: as.handle }); const r = await as.post('/api/superpowers', { do: 'give', power: of, who: x.third.handle }); for (const who of [as, x.third]) await x.back(boss, of, who.handle); return r; }]      // (one they hold themselves)
  };
};
/* What is made anew each time something is pressed: a task of the project, and a skill somebody else asks its Genie to follow */
const ways = x => { const say = async (who, body) => good(await who.post('/api/intents', body), 'an intent'); return {
  own: as => x.mine[as.handle],
  task: async ({ for: who = '', steps = false } = {}) => { const under = steps ? ['#' + (await say(x.boss, { text: 'Look at it ' + word() })).hashtag] : []; return (await say(x.boss, idea('Mend the tap', [...under, '@todo', ';@' + x.space, ...(who ? ['+@' + who] : [])].join('\n')))).hashtag; },
  skill: async () => { const w = await say(x.third, idea('Say where the bins are', '@Skill\n;@' + x.space)), of = ((await x.head.get('/api/skills')).skills || []).find(k => k.tag === w.hashtag) || {}; return { tag: w.hashtag, version: of.version || w.id }; }
}; };
/* What the presses need: the people, a project with its homes, and one of each thing that is pressed on */
async function ready(base, logged, guesty, log) {
  const own = people(base, logged), boss = await own.join('first@example.com', 'First Person', 'FirstPerson'), me = await boss.get('/api/me'); if (!me.entity || !me.entity.admin) throw new Error('whoever joins a new Mench first is its administrator, and was not');
  await byHand(boss).placeIs('MemberLimits', 'DaysAnAccountIsNew', { value: '0' });      // (how little a new account may write in its first days is no matter of this: nobody here is new)
  const head = await own.join('head@example.com', 'Head One', 'HeadOne'), mate = await own.join('mate@example.com', 'Mate One', 'MateOne'), third = await own.join('third@example.com', 'Third One', 'ThirdOne'), stranger = await own.join('stranger@example.com', 'Stranger One', 'StrangerOne'), start = async (who, name) => good(await who.post('/api/spaces', { do: 'new', name }), 'a project').handle;
  const space = await start(head, 'One Company'), mine = { MateOne: await start(mate, 'A Crew of Mate'), HeadOne: space }, other = await start(boss, 'Somewhere Else'); for (const m of [mate, third]) good(await head.post('/api/spaces', { do: 'add', space, member: m.handle, role: 'member' }), m.handle + ' was not added');
  const state = async () => good(await head.get('/api/pms?app=Guesty'), 'the connections were not read'), app = (await state()).pmss[0]; if (!app || !app.connectable) throw new Error('Guesty cannot be connected on this Mench');
  const connection = good(await head.post('/api/pms/connect', { pms: app.handle, values: { ClientID: CLIENT, ClientSecret: 'demo'.repeat(8) }, spaces: [space], permissions: Object.fromEntries(app.kinds.map(k => [k.handle, k.sends ? 'write' : 'read'])) }), 'Guesty was not connected').connection;
  for (const t0 = Date.now(); ;) { const c = (await state()).connections.find(c$ => c$.handle === connection), r = (c && c.run) || {}; if (r.state && r.state !== 'running') { if (r.state !== 'done') throw new Error('what Guesty holds was not brought in: ' + (r.error || short(r))); break; } if (Date.now() - t0 > 15 * 60000) throw new Error('what Guesty holds was not in after a quarter of an hour'); await sleep(2000); }
  log('A project stands, with what Guesty holds.');

  const homes = (await head.get('/api/listings')).listings || []; if (homes.length < 2) throw new Error('the project has no homes: ' + short(await head.get('/api/listings'))); good(await head.post('/api/listings/genie', { on: true, listings: homes.map(l => l.h) }), 'Genie was not switched on'); const home = homes[0], stays = (await head.get('/api/reservations?status=booked&sort=in')).rows || [], today = day(0), stay = stays.find(r => r.in <= today && r.out >= today) || stays[0], later = stays.find(r => r.src === 'manual' && r.out > today) || stays.find(r => r.src === 'manual') || stay;
  const settings = (good(await head.get('/api/spaces/one?space=' + space), 'the settings').settings || []).find(f => /currency/i.test(f.handle)); if (!settings || settings.options.length < 2) throw new Error('a project is asked for no currency: ' + short(settings)); const currency = { field: settings.id, options: settings.options.map(o => o.id) };
  good(await head.post('/api/spaces', { do: 'settings', space, fields: { [currency.field]: { options: [currency.options[0]] } } }), 'the currency'); good(await head.post('/api/payroll', { do: 'start', space }), 'the payroll'); good(await head.post('/api/gueststay/set', { space, do: 'pages', on: true }), 'the pages of guests');
  const lead = good(await head.post('/api/people/leads', { do: 'add', space, won: false, kind: 'HomeOwners', values: { name: 'Lena Lead', email: 'lena@example.com' } }), 'a lead'), say = async (who, body) => good(await who.post('/api/intents', body), 'an intent');
  const { task } = ways({ boss, space });
  const timed = await task({ for: 'ThirdOne' }), entry = good(await third.post('/api/tasks/time', { task: timed, start: new Date(Date.now() - 7200000).toISOString(), end: new Date(Date.now() - 5400000).toISOString() }), 'time'), loop = (await say(boss, idea('Look at everything', '@Skill\n@Loops 0 9 * * *\n;@FirstPerson'))).hashtag;
  const report = good(await third.post('/api/report', { entity: stranger.handle, reason: 'It is no good' }), 'a report').hashtag, agent = good(await mate.post('/api/customagents', { do: 'new', name: 'Helper ' + word(), about: 'Helps.' }), 'an agent').agent, open = await say(boss, { text: 'Said by the first ' + word() }), rule = await say(boss, idea('Keep it short', '@Skill\n@MENCH')), thing = good(await boss.post('/api/manage/entity', { name: 'A Thing of Theirs ' + word() }), 'an entity'), intent = (await say(head, { text: 'Anything ' + word() })).hashtag;
  const inbox = await head.get('/api/inbox?state=all'), thread = (/"tag":"([^"~]+)"/.exec(JSON.stringify(inbox.threads || [])) || [])[1];
  const editor = await head.get('/api/listings/editor?part=custom'), marks = await head.get('/api/listings/editor?part=checklist'), channels = await head.get('/api/listingchannels');
  const x = { base, guesty, boss, head, mate, third, stranger, space, other, mine, connection, homes, home, stay, later, currency, lead: lead.lead || lead.h || lead.handle, entry: entry.entry || entry.id, loop, open, rule: { id: rule.id, text: (await boss.get('/api/source/' + rule.hashtag)).text }, thing: { ...thing, cover: 'far fa-circle' }, intent, report, agent, menu: ['@Tasks', '@Messages'], thread, field: (editor.cols || [])[0] || {}, tag: ((marks.cols || []).find(c => c.p === 'ListingTags') || {}).k, channel: ((channels.channels || [])[0] || {}).id, site: (await boss.get('/api/me')).site, turn: 1, ids: {} };
  return Object.assign(x, ways(x));
}

/* Tries them all, or `only` some, with what stands ready (`x`, above): { n, wrong }. `pause`: how long is waited after something was given or taken back */
async function proof(x, { log = () => {}, only = null, tries: all$ = TRIES(x), pause = HELD } = {}) {
  const { boss, head, mate, stranger, space } = x, wrong = [], all = async who => (good(await (who || boss).get('/api/superpowers'), 'the superpowers')).powers, no = (what, got) => { wrong.push(what + (got === undefined ? '' : ': ' + short(got))); log('NOT  ' + what + (got === undefined ? '' : ': ' + short(got))); };
  const set = async (who, body) => { const r = await who.post('/api/superpowers', body); await sleep(pause); return r; }, link = async (who, id, of) => ((await all(who)).find(p => p.id === id).people.find(y => y.handle === of) || {}).link, back = async (who, id, of) => { const l = await link(who, id, of); return l ? set(who, { do: 'take', power: id, link: l }) : { ok: false, error: 'it is not there' }; };
  for (const p of await all()) { x.ids[p.born.slice('superpowerof'.length)] = p.id; const l = p.people.find(y => y.all); if (l) good(await boss.post('/api/superpowers', { do: 'take', power: p.id, link: l.link }), 'what everybody had was not taken back'); } Object.assign(x, { set, back });
  good(await boss.post('/api/superpowers', { do: 'give', power: x.ids.appmanagement, who: head.handle }), 'whoever connected Guesty may not go on'); good(await boss.post('/api/superpowers', { do: 'give', power: x.ids.skillwriting, who: x.third.handle }), 'nobody writes a skill'); await sleep(pause);      // (a connection works while whoever made it may connect apps, and a skill somebody else wrote is there to be approved)
  const tries = new Map(Object.entries(all$).map(([k, t]) => [k.toLowerCase(), { name: k, t }])), powers = (await all()).filter(p => !p.all && (!only || only.some(n => n.toLowerCase() === p.born.slice('superpowerof'.length)))); let n = 0;
  const probe$ = async (name, p, as, did) => { const t0 = Date.now(), seen = [], under = ((await all(boss)).find(y => y.id === p.id) || {}).people || [], me$ = JSON.stringify(await mate.get('/api/me')).match(/"powers":\[[^\]]*\]/);
    log('[probe] ' + t0 + ' ' + name + ' is still done as @' + mate.handle + '. Whoever runs Mench sees under it: ' + JSON.stringify(under.map(y => y.handle)) + '. What they are told they may: ' + (me$ ? me$[0].slice(0, 200) : 'nothing'));
    for (const wait of [300, 500, 1000, 2000, 3000]) { await sleep(wait); const r = await as(mate); seen.push((Date.now() - t0) + ' ms ' + (did(r) ? 'done' : 'refused')); if (!did(r)) break; }
    log('[probe] then: ' + seen.join(', '));
    if (/done$/.test(seen[seen.length - 1])) { await boss.post('/api/intents', { text: 'Something else ' + word() }); await sleep(1500); log('[probe] after somebody wrote something else: ' + (did(await as(mate)) ? 'done' : 'refused')); }
    try { for (const l of require('fs').readFileSync(process.env.PROBE_LOG || '', 'utf8').split('\n').filter(l$ => l$.startsWith('[probe] ')).filter(l$ => { const ts = Number(l$.split(' ')[1]); return ts > t0 - 5000 && ts < t0 + 300; })) log('   site ' + (Number(l.split(' ')[1]) - t0) + ' ms: ' + l.split(' ').slice(2).join(' ').slice(0, 600)); } catch (e) { log('[probe] the log was not read: ' + e.message); } };
  for (const p of powers) {
    const born = p.born.slice('superpowerof'.length), one = tries.get(born); if (!one) { no('nothing tries @' + p.handle + ': say in tools/superpowers.js what somebody does with it'); continue; }
    const { name, t: [go, done, more = {}] } = one, held = r => !!r && r.ok === false && typeof r.waits === 'string', did = r => (done ? !!done(r) : !!r && !r.lacks && !held(r) && ![401, 404, 500].includes(r.status)), named = r => !!done || (r && r.lacks && r.lacks.power === p.id), was = wrong.length, as = async who => go(who).catch(e => ({ ok: false, error: 'failed: ' + e.message, status: 500 }));
    const off = async who => { const r = await back(who, p.id, mate.handle); if (!r.ok) no(name + ' was not taken back', r); };
    const first = await as(mate); if (did(first)) no(name + ': somebody does it who was not given it', first); else if (!named(first)) no(name + ': refused, and not for lack of it', first);
    const given = await set(boss, { do: 'give', power: p.id, who: mate.handle }); if (!given.ok) { no(name + ' was not given', given); continue; }
    const then = await as(mate); if (!did(then)) no(name + ': given, and refused all the same', then); if (process.env.SHOW) log('     ' + name + ': ' + short(then)); await off(boss);
    const gone = await as(mate); if (did(gone)) { no(name + ': taken back, and done all the same', gone); if (process.env.PROBE) await probe$(name, p, as, did); }
    if (p.one) {
      const here = await set(head, { do: 'give', power: p.id, who: mate.handle, space }); if (!here.ok) no(name + ' was not given for one project by its head', here); else { const r = await as(mate); if (!did(r)) no(name + ': given for one project, and refused there', r); await off(head); }
      const far = await head.post('/api/superpowers', { do: 'give', power: p.id, who: stranger.handle, space }); if (far.ok) no(name + ' was given in a project to somebody who is not in it', far);
    }
    if (p.waits) {
      const by = p.one ? head : boss, yes = !!more.yes, asks = await set(by, { do: 'give', power: p.id, who: mate.handle, first: true, ...(p.one ? { space } : {}) }); if (!asks.ok) { no(name + ' was not given with a yes first', asks); continue; }
      const r = await as(mate); if (!held(r)) no(name + ': done or refused, and not kept for a yes', r);
      else {
        await sleep(pause); const card = (await by.get('/api/intent/' + r.waits)).waits || {}, mine = (await mate.get('/api/intent/' + r.waits)).waits || {}; if (!card.yours || mine.yours) no(name + ': what waits is not for the one who says yes', { card, mine });
        const self = await mate.post('/api/superpowers', { do: 'answer', ask: r.waits, yes: true }); if (self.ok) no(name + ': somebody said yes to what they asked for themselves', self);
        const said = await by.post('/api/superpowers', { do: 'answer', ask: r.waits, yes }); if (!said.ok || said.state !== (yes ? 'done' : 'no')) no(name + ': the ' + (yes ? 'yes' : 'no') + ' was not taken', said); else if (yes && !(await more.yes())) no(name + ': a yes was said, and it was not done', said);
        const twice = await by.post('/api/superpowers', { do: 'answer', ask: r.waits, yes: true }); if (twice.ok) no(name + ': a yes after it was decided', twice);
      }
      await off(by);
    }
    n++; if (wrong.length === was) log('ok   ' + name + (p.one ? ', for one project' : '') + (p.waits ? ', with a yes first' : ''));
  }
  // one that is asked for, in a project: whoever runs it is asked, and their yes gives it as they say
  if (!only) {
    const p = powers.find(x$ => x$.born === 'superpowerofguestanswering'), press = () => all$.GuestAnswering[0](mate), r = await mate.post('/api/superpowers', { do: 'ask', power: p.id, space, why: 'They write to me' }), again = await mate.post('/api/superpowers', { do: 'ask', power: p.id, space });
    if (!r.ok || again.ok) no('a superpower was not asked for, or twice', { r, again }); else { await sleep(pause); const card = (await head.get('/api/intent/' + r.ask)).waits || {}, self = await mate.post('/api/superpowers', { do: 'answer', ask: r.ask, yes: true }), yes = await head.post('/api/superpowers', { do: 'answer', ask: r.ask, yes: true, first: true }); await sleep(pause); const now = await press();
      if (!card.yours || card.kind !== 'power' || self.ok || !yes.ok || typeof now.waits !== 'string') no('a superpower that was asked for was not given by the yes of whoever runs the project, with a yes first as they said', { card, self, yes, now }); else log('ok   asked for, and given'); }
  }
  // somebody's own Follow of a superpower gives nothing: it is refused and not written, the refusal names that superpower so that it can be asked for, and its page says that its Follow asks
  if (!only) {
    const p = powers.find(x$ => x$.born === 'superpowerofguestanswering'), r = await stranger.post('/api/act', { verb: 'follow', entity: p.handle, on: true }); await sleep(pause);
    const page = await stranger.get('/api/entity/' + p.handle), so = page.social || {}, may = (((await stranger.get('/api/me')).entity || {}).powers || []).includes('mayanswerguests');
    if (r.ok !== false || !r.lacks || r.lacks.power !== p.id || so.asks !== p.id || (so.rel || {}).follow || may) no('Follow on a superpower gave it, or did not say which one to ask for', { r, asks: so.asks, follows: (so.rel || {}).follow, may }); else log('ok   followed, and asked for in place of that');
  }
  for (const [born, { name }] of tries) if (!only && !powers.some(p => p.born.slice('superpowerof'.length) === born)) no('there is no superpower for what tries ' + name);
  return { n, wrong };
}
/** What is said of it, as GitHub keeps it with the run: a line for each thing that is not as it should be, or one that all of it is. Mench Tests finds them by the file they name (nights in apps/6287.updates.js) @param {{ n: number, wrong: string[] }} r */
const told = ({ n, wrong }) => { const line = noted('tools/superpowers.js'); return wrong.length ? wrong.map(w => line('error', w.split(': ')[0], w.split(': ').slice(1).join(': ') || w)) : [line('notice', 'Superpowers', n + ' superpowers were tried, and each opens what it is for and nothing else')]; };
module.exports = { proof, ready, ways, told, TRIES };

if (require.main === module) (async () => {
  const [base, logged, guesty, some] = process.argv.slice(2); if (!base || !logged || !guesty) { console.error('node tools/superpowers.js <address> <the file the log of the site is written to> <the address of a made-up Guesty> [some of them]'); process.exit(1); }
  const log = l => console.log(l);
  if (process.env.PROBE === 'rounds') {
    const x = await ready(base, logged, guesty, log), own = people(base, logged), quiet = label => l => { if (!/^ok   /.test(l)) log(label + ' ' + l); }; let bad = 0, rounds = 0;
    for (let i = 0; i < Number(process.env.PROBE_C || 40); i++) {
      try { const m = await own.join('m' + i + word() + '@example.com', 'Mate ' + i, 'Mate' + i + word()); good(await x.head.post('/api/spaces', { do: 'add', space: x.space, member: m.handle, role: 'member' }), m.handle + ' was not added');
        const r$ = await proof({ ...x, mate: m }, { log: quiet('C' + i), only: ['ConnectionManaging', 'WebsiteVerifying', 'ProjectRunning'] }); bad += r$.wrong.length; rounds++; } catch (e) { log('C' + i + ' stopped: ' + e.message); break; }
      if (i % 10 === 9) log('C rounds so far: ' + (i + 1) + ', wrong ' + bad); }
    log('C rounds: ' + rounds + ', wrong ' + bad); const was = bad;
    for (let i = 0; i < Number(process.env.PROBE_B || 60); i++) { const r$ = await proof(x, { log: quiet('B' + i), only: ['ProjectRunning'] }); bad += r$.wrong.length; }
    log('B rounds: ' + Number(process.env.PROBE_B || 60) + ', wrong ' + (bad - was)); process.exit(0);
  }
  const r = await proof(await ready(base, logged, guesty, log), { log, only: some ? some.split(',') : null }); for (const l of told(r)) console.log(l); process.exit(r.wrong.length ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
