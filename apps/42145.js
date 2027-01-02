// Dynamic profiles: what an entity is asked about itself, beyond its handle, name, picture and description.
//
// Mench says all of it, as it did on the earlier platform. Nothing here names a profile or a field: the lists below
// are read each time, so adding a field to a profile on Mench adds it to the editor, and a new dynamic entity gives its
// members a profile with no change to this code.
//
//   @DynamicInputs           the entity that holds the lists below
//   @DynamicEntities            the entities whose members take on a profile: a site (@AtlasCamp), every member (@ActiveMembers),
//                            a kind of organisation. "Member of" is being placed under it (Include or Pin)
//   @DynamicProfiles         the profiles ("Profiles"). A profile lists the dynamic entities it is for, and its fields
//   @FormSettings            every field there is (born @DynamicInputField). A profile's fields are the entities under it
//                            that are also listed here, in the profile's order
//   @AllDataTypes, @DataTypes  a field is placed under one data type: text, a number, a date, a link, or a choice
//   @ChoiceTypes             the two choices, of one (@DataSingleChoice) or of several (@MultiChoice): the field offers
//                            the entities placed under it, and an answer is the entity being placed under the option.
//                            One of a whole list offers what stands there, where the link to its data type names it ("@Languages"), and is drawn as a list to choose from. Where the field is
//                            one of two (@SaysOfTwo), the entity is placed under the field and the option is the number of that link (the currency of a project); where it is a
//                            text too (@DataText), the value is what the option is called in its list (the time zone of a project: America/Vancouver)
//   any other answer         is the value of the link that places the entity under the field
//   @DynamicInputsSetting    what a field can be marked with: @Required, and how many fields one window holds
//                            (@MaximumDynamicFields, a value under @PlatformDefault)
//   @Uneditable              a field that is shown and not changed here
//   @HTMLInputTypes          how each data type is typed in: the value of the link that lists the type there
//   @UniversalDynamicInputs  fields every entity has
//   @DataMenuApps            a site's left menu: said here, how much it holds, and changed in a window of its own
//                            (apps/3904759.js, apps/7661209.page.js: one editor for every menu)
//   @DataPageMenu            which lists the page of every entity shows, or of every intent: said here for the entities that stand for
//                            them all, and changed in a window of its own as well (apps/31916.js, apps/31916.page.js)
//
// Who reads and writes a profile: the entity itself, whoever may change what it is (a project: whoever runs it), and whoever may change any entity and read private values (rights.js). A value is kept as
// the earlier platform kept it, on the link, where the site shows it to those alone. A choice
// is a link like any other, so it is read as Mench's links are read.
'use strict';
const mench = require('../interactions'); const { may, mayAll } = require('../rights');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { made } = require('../memory'), entities = require('../entities'), { web } = require('./4592');
const listOrder = require('../listorder');      // the one order of a list on Mench, as its followers are shown
const N = Number;
// Several names said as one: "A", "A and B", "A, B and C". The word that joins the last two is a text like any other, so
// nothing said here is put together from words that are not on Mench.
const named = names => { const n = (names || []).map(String).filter(Boolean); return n.length < 2 ? (n[0] || '') : Sx('SayAnd8uyy', "{} and {}", n.slice(0, -1).join(', '), n[n.length - 1]); };
const ID = require('../ids'), born = require('../born'), { INCLUDE, PIN_ENTITY: PIN, REMOVAL, DYNAMIC_ENTITIES, PROFILES, FORM_SETTINGS: FIELDS, DATA_TYPES, ALL_TYPES, CHOICE_TYPES, DATA_SINGLE: SINGLE, DATA_MULTI: MULTI, UNIVERSAL, REQUIRED, UNEDITABLE, HTML_TYPES, MAX_FIELDS, SETTINGS: DEFAULTS, SUPERPOWERS } = ID;
// the data types this code checks a value against, by their ids on Mench
const TYPE = { text: ID.DATA_TEXT, url: ID.DATA_URL, decimal: ID.DATA_DECIMAL, time: ID.DATA_TIME, date: ID.DATA_DATE, phone: ID.DATA_PHONE, email: ID.DATA_EMAIL, percent: ID.DATA_PERCENT, flag: ID.DATA_BOOLEAN };
const KNOWN = new Set(Object.values(TYPE));
const PLACED = [INCLUDE, PIN];                                 // the two links that place one entity under another
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const SECRETISH = /(secret|token|password|passcode|api ?key|\bauth\b|credential|private ?key|\bsid\b)/i;      // a field that reads like a credential, by any name it ever had, is shown locked and its value is never sent, whoever asks: a rename never opens one
const MAY = require('../numbers')({ value: 'CharactersInAValue', options: 'OptionsInOneChoice', list: 'OptionsOfAWholeList' });                                              // the most options one choice offers, and the most fields one profile shows

/* fixed(me, u)   the fields of this entity that this member may not change, where these keep rules of their own: a Set of their numbers. One that says nothing is not shown.  holds(me, u)   what holds where nothing was chosen, in words: Map(field → words), as the time zone of the project above */
module.exports = ({ q, pub, under, contact = [], kept = [], reveal = async () => [], open = null, change = null, unique = async () => '', wrong = async () => '', menus = [], fixed = async () => new Set(), holds = async () => new Map() }) => {
  const { Say } = pub;
  class Ask extends Error { constructor(list) { super('ask'); this.list = list; } }      // a save that takes something back: asked once more before it is written
  const first = s => String(s || '').split('\n')[0].trim();
  // the data types of a menu that has a window of its own, each with what says it: `of` gives { may, on, … } for whoever may open that window, or null where this entity has no such menu
  const menuTypes = async () => new Map((await Promise.all(menus.map(async m => [N(await Promise.resolve(m.type()).catch(() => 0)) || 0, m.of]))).filter(x => x[0]));

  // The profile of one entity: its profiles in Mench's order, each with its fields, what each offers and what it holds.
  // `site` is the site being visited: the profiles pinned to that site come first, and open. `only`: one of its profiles alone, by its number
  async function of(run, me, u, site, only = 0) {
    const id = N(u.id), out = { profiles: [], count: 0 };
    const dyn = await run(`SELECT DISTINCT ON (d.entity_out) d.entity_out AS id, x.handle, x.name FROM mench.active_links m
        JOIN mench.active_links d ON d.entity_in = $2 AND d.entity_out = m.entity_in AND d.entity_type = ANY($3) AND ${LIVE('d')} JOIN mench.active_entities x ON x.id = d.entity_out
      WHERE m.entity_out = $1 AND m.entity_type = ANY($3) AND ${LIVE('m')}`, [id, DYNAMIC_ENTITIES, PLACED]);
    const universal = only ? [] : (await mench.links(run, { entity_in: UNIVERSAL, entity_type: PLACED, alone: true }, 'l.entity_out AS id')).map(r => N(r.id));
    if (!dyn.length && !universal.length) return out;
    const dynOf = new Map(dyn.map(d => [N(d.id), d]));
    // the profiles those dynamic entities are listed under, in the order @DynamicProfiles keeps
    const links = dyn.length ? await run(`SELECT p.entity_in AS id, p.entity_out AS via, p.entity_type AS type, x.handle, x.name, coalesce(x.cover, '') AS cover, x.bio, o.num, o.id AS place FROM mench.active_links p
        JOIN mench.active_links o ON o.entity_in = $2 AND o.entity_out = p.entity_in AND o.entity_type = ANY($3) AND ${LIVE('o')} JOIN mench.active_entities x ON x.id = p.entity_in
      WHERE p.entity_out = ANY($1::bigint[]) AND p.entity_type = ANY($3) AND ${LIVE('p')}${only ? ' AND p.entity_in = ' + N(only) : ''} ORDER BY ${listOrder.UNDER('o')}, p.id`, [[...dynOf.keys()], PROFILES, PLACED]) : [];
    const profiles = new Map();
    for (const r of links) {
      const p = profiles.get(N(r.id)) || { id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: first(r.bio), via: [], here: false, fields: [] };
      const d = dynOf.get(N(r.via));
      if (!p.via.some(v => v.handle === d.handle)) p.via.push({ handle: d.handle, name: d.name || d.handle });
      if (site && N(r.via) === N(site.id) && N(r.type) === PIN) p.here = true;            // pinned to the site being visited
      profiles.set(p.id, p);
    }
    if (universal.length) profiles.set(UNIVERSAL, { id: UNIVERSAL, handle: '', name: '', cover: '', about: '', via: [], here: false, universal: true, fields: [] });
    const pids = [...profiles.keys()].filter(p => p !== UNIVERSAL);
    // their fields: the entities under each profile that @FormSettings lists, in the profile's order (a field is shown once, where it first comes)
    const rows = pids.length ? await mench.links(run, { with: { u: 'entity_out' }, entity_in: pids, entity_type: PLACED, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links s WHERE s.entity_in = :fields AND s.entity_out = l.entity_out AND s.entity_type = ANY(:placed) AND ${LIVE('s')})`, given: { fields: FIELDS, placed: PLACED } }, `l.entity_in AS profile, l.entity_out AS id, u.handle, u.name, coalesce(u.cover, '') AS cover, u.bio`, listOrder.UNDER('l')) : [];
    const uni = universal.length ? await mench.entities(run, { id: universal, given: { universal: UNIVERSAL } }, `:universal::bigint AS profile, u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, u.bio`) : [];
    const seen = new Set([...dynOf.keys(), ...pids]), fields = [];
    for (const p of [...pids, UNIVERSAL]) for (const r of [...rows, ...uni].filter(x => N(x.profile) === p)) {
      if (seen.has(N(r.id))) continue;
      seen.add(N(r.id));
      fields.push({ profile: p, id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: first(r.bio) });
    }
    if (!fields.length) return out;
    const fids = fields.map(f => f.id);
    // each field's data type: the one entity it is placed under that is a data type. The value of that link is what the empty box says
    const kinds = new Set((await mench.links(run, { entity_in: [DATA_TYPES, ALL_TYPES, CHOICE_TYPES], entity_type: PLACED, alone: true }, 'l.entity_out AS id')).map(r => N(r.id)));
    kinds.delete(DATA_TYPES); kinds.delete(CHOICE_TYPES);
    const typed = await mench.links(run, { with: { u: 'entity_in' }, entity_out: fids, entity_in: [...kinds], entity_type: PLACED, alone: true }, 'l.entity_out AS field, l.entity_in AS type, l.value, u.handle, u.name', 'l.id');
    const two = N(await born.idOf(q, 'SaysOfTwo').catch(() => 0)) || 0, marks = await mench.links(run, { entity_in: [REQUIRED, UNEDITABLE, ...(two ? [two] : [])], entity_out: fids, entity_type: PLACED, alone: true }, 'l.entity_in AS mark, l.entity_out AS field');
    const marked = m => new Set(marks.filter(r => N(r.mark) === m).map(r => N(r.field)));
    const required = marked(REQUIRED), locked = marked(UNEDITABLE), ofTwo = two ? marked(two) : new Set(), elsewhere = await fixed(me, u), unsaid = await holds(me, u);
    const html = new Map((await under(HTML_TYPES)).map(x => [x.id, String(x.value || '').trim().toLowerCase()]));
    const most = Math.max(10, Math.min(MAY.options, N(((await under(DEFAULTS)).find(x => x.id === MAX_FIELDS) || {}).value) || MAY.options));
    const kept$ = new Set([...contact, ...kept].map(N)), called = await made('every name of the fields ' + fids.join(' '), () => entities.called(q, fids)), secret = f => kept$.has(f.id) || SECRETISH.test([f.name, f.handle, ...(called.get(f.id) || [])].join(' '));
    const menuOf = await menuTypes();
    const ready = [];
    for (const f of fields) {
      const ts = typed.filter(t => N(t.field) === f.id), t = ts.find(x => [SINGLE, MULTI].includes(N(x.type))) || ts[0];
      if (!t) continue;                                        // not placed under a data type: Mench has not said how it is answered
      if (ready.length >= most) break;
      const type = N(t.type), choice = type === SINGLE || type === MULTI;
      if (menuOf.has(type)) {                                   // a menu: what it holds, for whoever may change it to open its window
        const had = await menuOf.get(type)(run, me, u).catch(e => { console.error('[profiles] a menu was not read: ' + e.message); return null; });
        if (had) { const { may: mine, on, ...holds } = had; ready.push({ ...f, type: { id: type, handle: t.handle, name: t.name || t.handle }, kind: 'menu', multi: false, input: '', hint: '', required: false, locked: !mine, kept: false, options: [], values: [], on, links: [], holds }); }
        continue;
      }
      if (!choice && !KNOWN.has(type)) continue;                 // a data type this code does not know how to ask for yet (survey() names them at the start)
      const from = choice ? N((/^@(\d+)$/.exec(String(t.value || '').trim()) || [])[1]) : 0;      // a choice of all that stands on a list, which its type names (@Currency, of what a connection brings in: apps/3900164.named.js)
      const input = /^(text|number|url|email|tel|date|time|datetime-local|month|color)$/.test(html.get(type) || '') ? html.get(type)
        : type === TYPE.decimal || type === TYPE.percent ? 'number' : type === TYPE.url ? 'url' : type === TYPE.email ? 'email' : type === TYPE.phone ? 'tel' : type === TYPE.date ? 'date' : 'text';
      const by = !from || type !== SINGLE ? '' : ofTwo.has(f.id) ? 'num' : ts.some(x => N(x.type) === TYPE.text) ? 'value' : '';      // how the answer is said: by the option over it, or by the field, with the option as its number or its value
      ready.push({ ...f, type: { id: type, handle: t.handle, name: t.name || t.handle }, kind: choice ? 'choice' : type === TYPE.flag ? 'flag' : 'value', multi: type === MULTI, input, from, by, unsaid: unsaid.get(f.id) || '',
        hint: choice ? '' : first(t.value), required: required.has(f.id), locked: (locked.has(f.id) && !may(me, 'MayChangeEntities')) || elsewhere.has(f.id) || secret(f), kept: secret(f), options: [], values: [], on: false });
    }
    // what a choice offers: the entities under the field, or on the list it chooses from, in the order they have there, and the ones chosen wherever they stand. An option placed under a superpower is offered to administrators only
    const choices = [...new Set(ready.filter(f => f.kind === 'choice').map(f => f.from || f.id))], said = ready.filter(f => f.by).map(f => f.id);
    if (choices.length) {
      const says = said.length ? await mench.links(run, { entity_out: id, entity_in: said, entity_type: PLACED, alone: true }, 'l.id, l.entity_in AS field, l.num, l.value', 'l.id') : [];      // (the newest of them is the answer)
      const opts = await run(`SELECT o.entity_in AS field, o.value AS called, x.id, x.handle, x.name, coalesce(x.cover, '') AS cover, x.bio,
          EXISTS (SELECT 1 FROM mench.active_links s JOIN mench.active_links g ON g.entity_in = $3 AND g.entity_out = s.entity_in AND ${LIVE('g')} WHERE s.entity_out = x.id AND s.entity_type = ANY($2) AND ${LIVE('s')}) AS power,
          ARRAY(SELECT a.id FROM mench.active_links a WHERE a.entity_in = x.id AND a.entity_out = $4 AND a.entity_type = ANY($2) AND ${LIVE('a')}) AS links
        FROM (SELECT o.*, row_number() OVER (PARTITION BY o.entity_in ORDER BY ${listOrder.UNDER('o')}) AS place FROM mench.active_links o WHERE o.entity_in = ANY($1::bigint[]) AND o.entity_type = ANY($2) AND ${LIVE('o')}) o
        JOIN mench.active_entities x ON x.id = o.entity_out WHERE o.place <= CASE WHEN o.entity_in = ANY($5::bigint[]) THEN ${MAY.list} ELSE ${MAY.options} END OR EXISTS (SELECT 1 FROM mench.active_links a WHERE a.entity_in = o.entity_out AND a.entity_out = $4 AND a.entity_type = ANY($2) AND ${LIVE('a')}) ORDER BY o.entity_in, o.place`, [choices, PLACED, SUPERPOWERS, id, ready.filter(f => f.from).map(f => f.from)]), usual = await entities.usual(q);
      for (const f of ready) if (f.kind === 'choice') { const had = new Set(), its = says.filter(l => N(l.field) === f.id), now = its[its.length - 1], is = o => !!now && (f.by === 'num' ? N(now.num) === N(o.id) : !!o.called && String(now.value || '') === String(o.called));
        if (f.by) f.links = its.map(l => String(l.id));
        f.options = opts.filter(o => N(o.field) === (f.from || f.id) && (!o.power || mayAll(me)) && !had.has(N(o.id)) && had.add(N(o.id)))
          .map(o => ({ id: N(o.id), handle: o.handle, name: o.name || o.handle, cover: o.cover, about: first(o.bio), on: f.by ? is(o) : o.links.length > 0, ...(f.by === 'value' ? { called: String(o.called || '') } : {}), ...(usual.has(N(o.id)) ? { usual: true } : {}), links: f.by ? [] : o.links.map(String) })); }
    }
    // what the others hold: the value on each link that places this entity under the field
    const held = await mench.links(run, { entity_out: id, entity_in: ready.filter(f => f.kind !== 'choice' && f.kind !== 'menu').map(f => f.id), entity_type: PLACED, alone: true }, 'l.id, l.entity_in AS field, l.value, l.entity_creator AS creator', 'l.id');
    // an entity an import keeps (a listing, a booking, a guest): its values are what its connection wrote, shown to a reader
    // who may read that connection and to nobody else. Its profile is read here and changed in the PMS (apps/3900164.js profileOf)
    const fromPms = open ? await open(me, id, held.filter(h => h.value !== null && h.value !== '').map(h => ({ id: h.id, field: N(h.field), creator: N(h.creator), value: h.value }))).catch(e => { console.error('[profiles] what a connection keeps was not opened: ' + String(e && e.message).slice(0, 200)); return null; }) : null;
    const opened = (fromPms && fromPms.values) || new Map(), shut = (fromPms && fromPms.hidden) || new Set();
    for (const f of ready) if (f.kind !== 'choice' && f.kind !== 'menu') {
      const mine = held.filter(h => N(h.field) === f.id);
      f.on = mine.length > 0;
      f.values = mine.filter(h => f.kind === 'value' && String(h.value || '') !== '').map(h => { const o = f.kept ? null : opened.get(String(h.id));
        return o ? { link: String(h.id), value: o.value, fixed: true, by: o.by } : shut.has(String(h.id)) || f.kept ? { link: String(h.id), value: '', fixed: true, hidden: true } : { link: String(h.id), value: String(h.value) }; });      // what a connection the reader does not read wrote, and a field that held a service secret, are never sent: but for what a connection this reader may read holds
      if (f.values.some(v => v.by)) f.values = f.values.filter(v => v.by || !v.hidden);      // beside what the reader's connection holds, what another one holds on the same field is left out
      f.links = mine.map(h => String(h.id));
      // a member's email and phone are shown to the member alone, to read: they are changed by signing in, not here
      if (contact.map(N).includes(f.id)) f.values = me.id === id ? (await reveal(id, f.id)).map(v => ({ link: '', value: v, fixed: true })) : f.values.slice(0, 1);
    }
    for (const f of ready) if (!elsewhere.has(f.id) || f.on || f.options.some(o => o.on)) profiles.get(f.profile).fields.push(f);
    const list = [...profiles.values()].filter(p => p.fields.length);
    if (fromPms && fromPms.kept) {
      // What an import keeps is changed through its PMS: a field the connection can write there is open to the member who made
      // the connection, and a change of it is sent to the PMS when the editor is saved (apps/3900164.js record). Every other field is
      // read here: a change made only here would be written over by the next update.
      const k = fromPms.kept, writes = new Set((k.writes || []).map(N)), pend = k.pending || new Map(), short = v => { const t = String(v || '').replace(/\s+/g, ' ').trim(); return t ? (t.length > 90 ? t.slice(0, 90) + '…' : t) : 'nothing'; };
      for (const f of ready) {
        f.locked = !(f.kind === 'value' && writes.has(f.id) && !f.kept);
        if (f.from) f.options = k.by.length ? f.options.filter(o => o.on) : [];      // of a whole list, what its app says, and that to whoever reads the connection
        if (f.locked) continue;
        const cur = f.values.find(v => v.by === k.conn) || null, p = pend.get(f.id);
        f.pms = true; f.held = cur ? cur.value : '';
        f.values = [{ link: cur ? cur.link : '', value: p ? p.to : f.held }];      // one box: what the PMS holds, or what waits to be sent there
        if (p) f.about = [f.about, p.state === 'asks' ? Sx('SayChangedInAsWellWhichHoldsSayInYourTasksWhich0v79', "Changed in {} as well, which holds: {}. Say in your {tasks} which of the two stands.", k.pms, short(f.held)) : p.state === 'refused' ? Sx('SayNotTakenByItStillHolds3m94', "Not taken by {}. It still holds: {}.", k.pms + (p.error ? ': ' + p.error : ''), short(f.held))
          : p.sent ? Sx('SaySentToMenchTakesItOverWhenWhatIsUnderWayOnIt07kb', "Sent to {}. {Mench} takes it over when what is under way on its {connection} ends.", k.pms) : Sx('SayWaitingToBeSentToItHolds8ixf', "Waiting to be sent to {}. It holds: {}.", k.pms + (p.error ? ' (' + p.error + ')' : ''), short(f.held))].filter(Boolean).join(' ');
      }
      const by = fromPms.kept.by, pms = named([...new Set(by.map(c => c.pms).filter(Boolean))]) || Sx('SayItsPMS1vmy', "its {PMS}");
      const note = by.length ? Sx('SayKeptByWhatItHoldsIsOpenedHereForYou8hj0', "Kept by {}: what it holds is opened here for you.", named(by.map(c => '@' + c.handle))) + (writes.size ? ' ' + Sx('SayAFieldThatIsOpenIsChangedHereSavingSendsItTo031i', "A field that is open is changed here: saving sends it to {}, and {Mench} takes over what {} then holds. The others are changed in {}.", pms, pms, pms)
          : ' ' + Sx('SayItIsChangedInAndTheNextUpdateBringsTheChange5a5u', "It is changed in {}, and the next update brings the change here.", pms))
        : Sx('SayKeptByAConnectionYouDoNotReadItsValuesAreNot4ysr', "Kept by {a connection} you do not read: its values are not shown.");
      for (const p of list) if (!p.universal) p.about = [p.about, note].filter(Boolean).join(' ');
      out.kept = fromPms.kept;
    }
    out.profiles = [...list.filter(p => p.here), ...list.filter(p => !p.here)];
    out.count = ready.length;
    return out;
  }
  // what the page is sent: the profile without the ids of its links to options (those are the server's to find again)
  const shown = p => ({ count: p.count, kept: p.kept || undefined, profiles: p.profiles.map(x => ({ id: x.id, handle: x.handle, name: x.name, cover: x.cover, about: x.about, via: x.via, here: x.here || undefined, universal: x.universal,
    fields: x.fields.map(f => ({ id: f.id, handle: f.handle, name: f.name, cover: f.cover, about: f.about, type: f.type, kind: f.kind, multi: f.multi || undefined, input: f.input, hint: f.hint, required: f.required || undefined,
      whole: !!f.from || undefined, unsaid: f.unsaid || undefined, locked: f.locked || undefined, on: f.on || undefined, values: f.values, options: f.options.map(o => ({ id: o.id, handle: o.handle, name: o.name, cover: o.cover, about: o.about, on: o.on || undefined, usual: o.usual, called: o.called })), holds: f.holds })) })) });

  // Whether a value fits its data type: said in words when it does not.
  function fits(type, value, name) {
    const digits = value.replace(/\D/g, '');
    if (type === TYPE.url) { if (!web(value)) return Sx('SayIsAWebAddressSuchAsExampleCom8mex', "{} is a web address, such as example.com", name); }
    else if (type === TYPE.decimal && !/^-?(\d+\.?\d*|\.\d+)$/.test(value)) return Sx('SayIsANumber1eec', "{} is a number", name);
    else if (type === TYPE.percent && !(/^(\d+\.?\d*|\.\d+)$/.test(value) && N(value) >= 0 && N(value) <= 1)) return Sx('SayIsANumberFrom0To15l01', "{} is a number from 0 to 1", name);
    else if (type === TYPE.phone && (digits.length < 10 || digits.length > 14)) return Sx('SayIsAPhoneNumberOf10To14DigitsWithItsCountryCo8003', "{} is a phone number of 10 to 14 digits, with its country code", name);
    else if ((type === TYPE.time || type === TYPE.date) && Number.isNaN(Date.parse(value))) return Sx('SayIsADate08xq', "{} is a date", name);
    else if (type === TYPE.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return Sx('SayIsAnEmailAddress6wac', "{} is an email address", name);
    return '';
  }

  // Save what the editor holds of a profile, inside the transaction that saves the entity. Only what changed is written,
  // by whoever pressed save: a new value replaces the one before it, an option chosen places the entity under it, and one
  // given up takes back that link. Anything taken back is asked once more first (`sure`), and nothing is written until then.
  // body: { fields: { <field id>: { values: [{ link, value }], options: [ids], on } }, sure }
  async function save(run, site, me, u, body, only = 0) {
    if (!body || typeof body !== 'object' || !body.fields || typeof body.fields !== 'object') return 0;
    const id = N(u.id), now = await of(run, me, u, site, only), fields = new Map(now.profiles.flatMap(p => p.fields).map(f => [f.id, f]));
    const add = [], gone = [], lost = [];                      // links to write, links to take back, and what the member is told is being taken back
    const toPms = [];                                          // what is changed of something a PMS keeps: sent there
    for (const [key, got] of Object.entries(body.fields).slice(0, MAY.options)) {
      const f = fields.get(N(key));
      if (!f || f.locked || f.kind === 'menu' || !got || typeof got !== 'object') continue;
      if (f.kind === 'choice') {
        const want = new Set((Array.isArray(got.options) ? got.options : []).map(N).filter(o => f.options.some(x => x.id === o)));
        if (!f.multi && want.size > 1) throw new Say(Sx('SayTakesOneAnswer984o', "{} takes one answer", f.name));
        const has = f.options.filter(o => o.on);
        if (!want.size && has.length && f.required) throw new Say(Sx('SayNeedsAnAnswer19wr', "{} needs an answer", f.name));
        if (f.by) {                                              // said by the field, with the option as its number or its value: the new link takes the place of the one before
          const [to] = f.options.filter(o => want.has(o.id)), last = f.links[f.links.length - 1]; if (to ? to.on : !f.links.length) continue;
          if (to) { add.push({ entity_in: f.id, ...(f.by === 'num' ? { num: to.id, value: null } : { value: to.called }), replaces: last }); gone.push(...f.links.slice(0, -1)); } else { gone.push(...f.links); lost.push(f.name + (has[0] ? ': ' + has[0].name : '')); }
          continue;
        }
        for (const o of f.options) {
          if (want.has(o.id) && !o.on) add.push({ entity_in: o.id, value: null });
          if (!want.has(o.id) && o.on) { gone.push(...o.links); if (f.multi || !want.size) lost.push(f.name + ': ' + o.name); }      // one answer replaced by another is a change, not something taken back
        }
      } else if (f.kind === 'flag') {
        if (got.on && !f.on) { const no = await wrong(f.id, true, f.name, u); if (no) throw new Say(no); add.push({ entity_in: f.id, value: null }); }
        if (!got.on && f.on) { gone.push(...f.links); lost.push(f.name); }
      } else if (f.pms) {                                        // kept by a PMS: the change is written as one to send there, not as a value of its own
        const v = (Array.isArray(got.values) ? got.values : [])[0]; if (!v) continue;
        const to = String(v.value ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim().slice(0, MAY.value);
        if (to !== String((f.values[0] || {}).value ?? '')) toPms.push({ field: f.id, name: f.name, to });
      } else {
        const typed = (Array.isArray(got.values) ? got.values : []).slice(0, 20).map(v => ({ link: /^\d{1,18}$/.test(String(v && v.link || '')) ? String(v.link) : '', value: String(v && v.value || '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim().slice(0, MAY.value) }));
        const left = new Set(f.values.map(v => v.value));
        for (const v of typed) {
          const was = v.link ? f.values.find(x => x.link === v.link) : null;
          if (v.link && !was) continue;                        // not a link of this field and this entity
          if (was && was.fixed) continue;
          if (v.value && Number(f.type.id) === TYPE.url) v.value = web(v.value) || v.value;      // kept whole, however it was typed
          if (v.value) { const no = fits(f.type.id, v.value, f.name) || await wrong(f.id, v.value, f.name); if (no) throw new Say(no); }
          if (was && v.value === was.value) continue;
          if (was && !v.value) { gone.push(was.link); lost.push(f.name + ': ' + was.value.slice(0, 60)); left.delete(was.value); }
          else if (was) { add.push({ entity_in: f.id, value: v.value, replaces: was.link }); left.delete(was.value); left.add(v.value); }
          else if (v.value && !left.has(v.value)) { add.push({ entity_in: f.id, value: v.value }); left.add(v.value); }
        }
        if (f.required && !left.size && (f.values.length || typed.length)) throw new Say(Sx('SayNeedsAnAnswer19wr', "{} needs an answer", f.name));
      }
    }
    if (add.length + gone.length > 300) throw new Say(Sx('SayThatIsALotToChangeAtOnceSaveItInParts69w3', "That is a lot to change at once. Save it in parts"));
    if (lost.length && body.sure !== true) throw new Ask(lost.slice(0, 40));
    // a value under a field that is unique per entity (apps/7660794.js) is not written while another entity holds it
    for (const a of add) if (a.value) { const no = await unique(run, a.entity_in, id, a.value); if (no) throw new Say(no); }
    for (const a of add) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: a.entity_in, entity_out: id, value: a.value, ...(a.num ? { num: a.num } : {}), replaces: a.replaces || null });
    if (gone.length) await mench.takeBack(run, site.id, me.id, [...new Set(gone)]);
    const sent = toPms.length && change ? await change(run, site, me, u, toPms) : 0;
    return add.length + new Set(gone).size + sent;
  }

  // What Mench holds of all this, said once when the server starts: each profile, the dynamic entities it is for, its
  // fields with their data types, and the fields that are not shown because Mench gives them no data type this code asks for.
  async function survey() {
    const kinds = (await mench.links(q, { entity_in: [DATA_TYPES, ALL_TYPES, CHOICE_TYPES], entity_type: PLACED, alone: true }, 'l.entity_out AS id')).map(r => N(r.id)).filter(t => t !== DATA_TYPES && t !== CHOICE_TYPES);
    const rows = await q(`SELECT pu.handle AS profile, cu.handle, c.entity_out AS id,
        EXISTS (SELECT 1 FROM mench.active_links d WHERE d.entity_in = $2 AND d.entity_out = c.entity_out AND d.entity_type = ANY($4) AND ${LIVE('d')}) AS dynamic,
        EXISTS (SELECT 1 FROM mench.active_links s WHERE s.entity_in = $3 AND s.entity_out = c.entity_out AND s.entity_type = ANY($4) AND ${LIVE('s')}) AS field,
        (SELECT string_agg(tu.handle || ':' || t.entity_in, '+' ORDER BY t.id) FROM mench.active_links t JOIN mench.active_entities tu ON tu.id = t.entity_in WHERE t.entity_out = c.entity_out AND t.entity_in = ANY($5::bigint[]) AND t.entity_type = ANY($4) AND ${LIVE('t')}) AS types
      FROM mench.active_links p JOIN mench.active_entities pu ON pu.id = p.entity_out JOIN mench.active_links c ON c.entity_in = p.entity_out AND c.entity_type = ANY($4) AND ${LIVE('c')} JOIN mench.active_entities cu ON cu.id = c.entity_out
      WHERE p.entity_in = $1 AND p.entity_type = ANY($4) AND ${LIVE('p')} ORDER BY ${listOrder.UNDER('p')}, ${listOrder.UNDER('c')}`, [PROFILES, DYNAMIC_ENTITIES, FIELDS, PLACED, kinds]);
    const by = new Map(), menuOf = await menuTypes();
    for (const r of rows) { const e = by.get(r.profile) || { entities: [], fields: [], out: [] }; by.set(r.profile, e);
      if (r.dynamic) { e.entities.push('@' + r.handle); continue; }
      if (!r.field) continue;
      const types = String(r.types || '').split('+').filter(Boolean).map(t => ({ handle: t.split(':')[0], id: N(t.split(':')[1]) })), t = types.find(x => x.id === SINGLE || x.id === MULTI) || types[0];
      if (t && (t.id === SINGLE || t.id === MULTI || KNOWN.has(t.id) || menuOf.has(t.id))) e.fields.push('@' + r.handle + ' (' + t.handle + ')'); else e.out.push('@' + r.handle + (t ? ' (' + t.handle + ')' : ' (no data type)')); }
    return [...by].map(([name, e]) => '@' + name + ' for ' + (e.entities.join(' ') || 'nobody') + ': ' + (e.fields.join(', ') || 'no fields') + (e.out.length ? '. Not shown: ' + e.out.join(', ') : ''));
  }

  return { of, shown, save, survey, fits, Ask, TYPE, DYNAMIC_ENTITIES, PROFILES };
};
// the entities of Mench this file reads by id: the server keeps them from being removed by hand
