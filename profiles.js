// Dynamic profiles: what an entity is asked about itself, beyond its handle, name, picture and description.
//
// The ledger says all of it, as it did on the earlier platform. Nothing here names a profile or a field: the lists below
// are read each time, so adding a field to a profile on the ledger adds it to the editor, and a new dynamic entity gives its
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
//                            the entities placed under it, and an answer is the entity being placed under the option
//   any other answer         is the value of the link that places the entity under the field
//   @DynamicInputsSetting    what a field can be marked with: @Required, and how many fields one window holds
//                            (@MaximumDynamicFields, a value under @PlatformDefault)
//   @Uneditable              a field that is shown and not changed here
//   @HTMLInputTypes          how each data type is typed in: the value of the link that lists the type there
//   @UniversalDynamicInputs  fields every entity has
//   @DataMenuApps            a field answered by checking apps: the site's default left menu (leftmenu.js checklist),
//                            kept as the follows and blocks of the entity whose profile it is, and changed by holders of
//                            the superpower of Ideation alone
//
// Who reads and writes a profile: the entity itself and administrators, as with the rest of the editor. A value is kept as
// the earlier platform kept it, on the link, where the site shows it to the member and to administrators only. A choice
// is a link like any other, so it is read as the ledger's links are read.
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text an entity on the ledger
const { made } = require('./memory'), entities = require('./entities');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const N = Number;
// Several names said as one: "A", "A and B", "A, B and C". The word that joins the last two is a text like any other, so
// nothing said here is put together from words that are not on the ledger.
const named = names => { const n = (names || []).map(String).filter(Boolean); return n.length < 2 ? (n[0] || '') : Sx('SayAnd8uyy', "{} and {}", n.slice(0, -1).join(', '), n[n.length - 1]); };
const INCLUDE = 4230, PIN = 41011, VOID = 44395;
const DYNAMIC_ENTITIES = 42178, PROFILES = 42145, FIELDS = 42179, DATA_TYPES = 4592, ALL_TYPES = 3455311, CHOICE_TYPES = 42188, SINGLE = 33331, MULTI = 33332;
const UNIVERSAL = 42776, REQUIRED = 28239, UNEDITABLE = 32145, HTML_TYPES = 42291, MAX_FIELDS = 42206, DEFAULTS = 6404, SUPERPOWERS = 10957;
// the data types this code checks a value against, by their ids on the ledger
const TYPE = { text: 4255, url: 4256, decimal: 4319, time: 4318, date: 43939, phone: 42181, email: 32097, percent: 42947, flag: 43940 };
const KNOWN = new Set(Object.values(TYPE));
const PLACED = [INCLUDE, PIN];                                 // the two links that place one entity under another
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const SECRETISH = /(secret|token|password|passcode|api ?key|\bauth\b|credential|private ?key|\bsid\b)/i;      // a field that reads like a credential, by any name it ever had, is shown locked and its value is never sent, whoever asks: a rename never opens one
const MOST = 400;                                              // the most options one choice offers, and the most fields one profile shows

module.exports = ({ q, pub, under, contact = [], kept = [], reveal = async () => [], open = null, change = null, unique = async () => '', wrong = async () => '', menu = null }) => {
  const { Say } = pub;
  class Ask extends Error { constructor(list) { super('ask'); this.list = list; } }      // a save that takes something back: asked once more before it is written
  const first = s => String(s || '').split('\n')[0].trim();

  // The profile of one entity: its profiles in the ledger's order, each with its fields, what each offers and what it holds.
  // `site` is the site being visited: the profiles pinned to that site come first, and open.
  async function of(run, me, u, site) {
    const id = N(u.id), out = { profiles: [], count: 0 };
    const dyn = await run(`SELECT DISTINCT ON (d.entity_out) d.entity_out AS id, x.handle, x.name FROM mench.links m
        JOIN mench.links d ON d.entity_in = $2 AND d.entity_out = m.entity_in AND d.type = ANY($3) AND ${LIVE('d')} JOIN mench.entities x ON x.id = d.entity_out
      WHERE m.entity_out = $1 AND m.type = ANY($3) AND ${LIVE('m')}`, [id, DYNAMIC_ENTITIES, PLACED]);
    const universal = (await run(`SELECT l.entity_out AS id FROM mench.links l WHERE l.entity_in = $1 AND l.type = ANY($2) AND ${LIVE('l')}`, [UNIVERSAL, PLACED])).map(r => N(r.id));
    if (!dyn.length && !universal.length) return out;
    const dynOf = new Map(dyn.map(d => [N(d.id), d]));
    // the profiles those dynamic entities are listed under, in the order @DynamicProfiles keeps
    const links = dyn.length ? await run(`SELECT p.entity_in AS id, p.entity_out AS via, p.type, x.handle, x.name, coalesce(x.cover, '') AS cover, x.bio, o.num, o.id AS place FROM mench.links p
        JOIN mench.links o ON o.entity_in = $2 AND o.entity_out = p.entity_in AND o.type = ANY($3) AND ${LIVE('o')} JOIN mench.entities x ON x.id = p.entity_in
      WHERE p.entity_out = ANY($1::bigint[]) AND p.type = ANY($3) AND ${LIVE('p')} ORDER BY ${ledgerOrder.UNDER('o')}, p.id`, [[...dynOf.keys()], PROFILES, PLACED]) : [];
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
    const rows = pids.length ? await run(`SELECT f.entity_in AS profile, f.entity_out AS id, x.handle, x.name, coalesce(x.cover, '') AS cover, x.bio FROM mench.links f JOIN mench.entities x ON x.id = f.entity_out
      WHERE f.entity_in = ANY($1::bigint[]) AND f.type = ANY($3) AND ${LIVE('f')}
        AND EXISTS (SELECT 1 FROM mench.links s WHERE s.entity_in = $2 AND s.entity_out = f.entity_out AND s.type = ANY($3) AND ${LIVE('s')})
      ORDER BY ${ledgerOrder.UNDER('f')}`, [pids, FIELDS, PLACED]) : [];
    const uni = universal.length ? await run(`SELECT $2::bigint AS profile, x.id, x.handle, x.name, coalesce(x.cover, '') AS cover, x.bio FROM mench.entities x WHERE x.id = ANY($1::bigint[])`, [universal, UNIVERSAL]) : [];
    const seen = new Set([...dynOf.keys(), ...pids]), fields = [];
    for (const p of [...pids, UNIVERSAL]) for (const r of [...rows, ...uni].filter(x => N(x.profile) === p)) {
      if (seen.has(N(r.id))) continue;
      seen.add(N(r.id));
      fields.push({ profile: p, id: N(r.id), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: first(r.bio) });
    }
    if (!fields.length) return out;
    const fids = fields.map(f => f.id);
    // each field's data type: the one entity it is placed under that is a data type. The value of that link is what the empty box says
    const kinds = new Set((await run(`SELECT l.entity_out AS id FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.type = ANY($2) AND ${LIVE('l')}`, [[DATA_TYPES, ALL_TYPES, CHOICE_TYPES], PLACED])).map(r => N(r.id)));
    kinds.delete(DATA_TYPES); kinds.delete(CHOICE_TYPES);
    const typed = await run(`SELECT t.entity_out AS field, t.entity_in AS type, t.value, x.handle, x.name FROM mench.links t JOIN mench.entities x ON x.id = t.entity_in
      WHERE t.entity_out = ANY($1::bigint[]) AND t.entity_in = ANY($2::bigint[]) AND t.type = ANY($3) AND ${LIVE('t')} ORDER BY t.id`, [fids, [...kinds], PLACED]);
    const marks = await run(`SELECT l.entity_in AS mark, l.entity_out AS field FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_out = ANY($2::bigint[]) AND l.type = ANY($3) AND ${LIVE('l')}`, [[REQUIRED, UNEDITABLE], fids, PLACED]);
    const marked = m => new Set(marks.filter(r => N(r.mark) === m).map(r => N(r.field)));
    const required = marked(REQUIRED), locked = marked(UNEDITABLE);
    const html = new Map((await under(HTML_TYPES)).map(x => [x.id, String(x.value || '').trim().toLowerCase()]));
    const most = Math.max(10, Math.min(MOST, N(((await under(DEFAULTS)).find(x => x.id === MAX_FIELDS) || {}).value) || MOST));
    const kept$ = new Set([...contact, ...kept].map(N)), called = await made('every name of the fields ' + fids.join(' '), () => entities.called(q, fids)), secret = f => kept$.has(f.id) || SECRETISH.test([f.name, f.handle, ...(called.get(f.id) || [])].join(' '));
    const menuType = menu ? N(await menu.type().catch(() => 0)) || 0 : 0;      // @DataMenuApps: a field answered by checking apps
    const ready = [];
    for (const f of fields) {
      const ts = typed.filter(t => N(t.field) === f.id), t = ts.find(x => [SINGLE, MULTI].includes(N(x.type))) || ts[0];
      if (!t) continue;                                        // not placed under a data type: the ledger has not said how it is answered
      if (ready.length >= most) break;
      const type = N(t.type), choice = type === SINGLE || type === MULTI;
      if (menuType && type === menuType) {                       // the apps of a left menu, each checked or not (leftmenu.js checklist)
        const got = await menu.options(run, me, u, site).catch(e => { console.error('[profiles] the menu\'s apps were not read: ' + e.message); return null; });
        if (!got) continue;
        const options = Array.isArray(got) ? got : got.apps, widgets = Array.isArray(got) ? [] : got.widgets || [];      // the apps, and the widgets, each in the site's order
        ready.push({ ...f, type: { id: type, handle: t.handle, name: t.name || t.handle }, kind: 'menu', multi: true, input: '', hint: '', required: false, locked: !me.admin, kept: false,
          options, widgets, values: [], on: options.some(o => o.on), links: [] });
        continue;
      }
      if (!choice && !KNOWN.has(type)) continue;                 // a data type this code does not know how to ask for yet (survey() names them at the start)
      const input = /^(text|number|url|email|tel|date|time|datetime-local|month|color)$/.test(html.get(type) || '') ? html.get(type)
        : type === TYPE.decimal || type === TYPE.percent ? 'number' : type === TYPE.url ? 'url' : type === TYPE.email ? 'email' : type === TYPE.phone ? 'tel' : type === TYPE.date ? 'date' : 'text';
      ready.push({ ...f, type: { id: type, handle: t.handle, name: t.name || t.handle }, kind: choice ? 'choice' : type === TYPE.flag ? 'flag' : 'value', multi: type === MULTI, input,
        hint: first(t.value), required: required.has(f.id), locked: (locked.has(f.id) && !me.admin) || secret(f), kept: secret(f), options: [], values: [], on: false });
    }
    // what a choice offers: the entities under the field, in its order. An option placed under a superpower is offered to administrators only
    const choices = ready.filter(f => f.kind === 'choice').map(f => f.id);
    if (choices.length) {
      const opts = await run(`SELECT o.entity_in AS field, x.id, x.handle, x.name, coalesce(x.cover, '') AS cover, x.bio,
          EXISTS (SELECT 1 FROM mench.links s JOIN mench.links g ON g.entity_in = $3 AND g.entity_out = s.entity_in AND ${LIVE('g')} WHERE s.entity_out = x.id AND s.type = ANY($2) AND ${LIVE('s')}) AS power,
          ARRAY(SELECT a.id FROM mench.links a WHERE a.entity_in = x.id AND a.entity_out = $4 AND a.type = ANY($2) AND ${LIVE('a')}) AS links
        FROM (SELECT o.*, row_number() OVER (PARTITION BY o.entity_in ORDER BY ${ledgerOrder.UNDER('o')}) AS place FROM mench.links o WHERE o.entity_in = ANY($1::bigint[]) AND o.type = ANY($2) AND ${LIVE('o')}) o
        JOIN mench.entities x ON x.id = o.entity_out WHERE o.place <= ${MOST} ORDER BY o.entity_in, o.place`, [choices, PLACED, SUPERPOWERS, id]);
      for (const f of ready) if (f.kind === 'choice') { const had = new Set();
        f.options = opts.filter(o => N(o.field) === f.id && (!o.power || me.admin) && !had.has(N(o.id)) && had.add(N(o.id)))
          .map(o => ({ id: N(o.id), handle: o.handle, name: o.name || o.handle, cover: o.cover, about: first(o.bio), on: o.links.length > 0, links: o.links.map(String) })); }
    }
    // what the others hold: the value on each link that places this entity under the field
    const held = await run(`SELECT l.id, l.entity_in AS field, l.value, l.creator FROM mench.links l WHERE l.entity_out = $1 AND l.entity_in = ANY($2::bigint[]) AND l.type = ANY($3) AND ${LIVE('l')} ORDER BY l.id`,
      [id, ready.filter(f => f.kind !== 'choice' && f.kind !== 'menu').map(f => f.id), PLACED]);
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
    for (const f of ready) profiles.get(f.profile).fields.push(f);
    const list = [...profiles.values()].filter(p => p.fields.length);
    if (fromPms && fromPms.kept) {
      // What an import keeps is changed through its PMS: a field the connection can write there is open to the member who made
      // the connection, and a change of it is sent to the PMS when the editor is saved (apps/3900164.js record). Every other field is
      // read here: a change made only here would be written over by the next update.
      const k = fromPms.kept, writes = new Set((k.writes || []).map(N)), pend = k.pending || new Map(), short = v => { const t = String(v || '').replace(/\s+/g, ' ').trim(); return t ? (t.length > 90 ? t.slice(0, 90) + '…' : t) : 'nothing'; };
      for (const f of ready) {
        f.locked = !(f.kind === 'value' && writes.has(f.id) && !f.kept);
        if (f.locked) continue;
        const cur = f.values.find(v => v.by === k.conn) || null, p = pend.get(f.id);
        f.pms = true; f.held = cur ? cur.value : '';
        f.values = [{ link: cur ? cur.link : '', value: p ? p.to : f.held }];      // one box: what the PMS holds, or what waits to be sent there
        if (p) f.about = [f.about, p.state === 'refused' ? Sx('SayNotTakenByItStillHolds3m94', "Not taken by {}. It still holds: {}.", k.pms + (p.error ? ': ' + p.error : ''), short(f.held))
          : p.sent ? Sx('SaySentToTheLedgerTakesItWhenWhatIsUnderWayOnIt56bh', "Sent to {}. The {ledger} takes it when what is under way on its {connection} ends.", k.pms) : Sx('SayWaitingToBeSentToItHolds8ixf', "Waiting to be sent to {}. It holds: {}.", k.pms + (p.error ? ' (' + p.error + ')' : ''), short(f.held))].filter(Boolean).join(' ');
      }
      const by = fromPms.kept.by, pms = named([...new Set(by.map(c => c.pms).filter(Boolean))]) || Sx('SayItsPMS1vmy', "its {PMS}");
      const note = by.length ? Sx('SayKeptByWhatItHoldsIsOpenedHereForYou8hj0', "Kept by {}: what it holds is opened here for you.", named(by.map(c => '@' + c.handle))) + (writes.size ? ' ' + Sx('SayAFieldThatIsOpenIsChangedHereSavingSendsItTo1sih', "A field that is open is changed here: saving sends it to {}, and the {ledger} takes what {} then holds. The others are changed in {}.", pms, pms, pms)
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
      locked: f.locked || undefined, on: f.on || undefined, values: f.values, options: f.options.map(o => ({ id: o.id, handle: o.handle, name: o.name, cover: o.cover, about: o.about, on: o.on || undefined })),
      widgets: f.kind === 'menu' ? (f.widgets || []).map(o => ({ id: o.id, handle: o.handle, name: o.name, cover: o.cover, about: o.about, on: o.on || undefined })) : undefined })) })) });

  // Whether a value fits its data type: said in words when it does not.
  function fits(type, value, name) {
    const digits = value.replace(/\D/g, '');
    if (type === TYPE.url) { let ok = false; try { ok = /^https?:$/.test(new URL(value).protocol); } catch (e) { /* not an address */ } if (!ok) return Sx('SayIsAWebAddressStartingWithHttps160q', "{} is a web address, starting with https://", name); }
    else if (type === TYPE.decimal && !/^-?(\d+\.?\d*|\.\d+)$/.test(value)) return Sx('SayIsANumber1eec', "{} is a number", name);
    else if (type === TYPE.percent && !(/^(\d+\.?\d*|\.\d+)$/.test(value) && N(value) >= 0 && N(value) <= 1)) return Sx('SayIsANumberFrom0To15l01', "{} is a number from 0 to 1", name);
    else if (type === TYPE.phone && (digits.length < 10 || digits.length > 14)) return Sx('SayIsAPhoneNumberOf10To14DigitsWithItsCountryCo8003', "{} is a phone number of 10 to 14 digits, with its country code", name);
    else if ((type === TYPE.time || type === TYPE.date) && Number.isNaN(Date.parse(value))) return Sx('SayIsADate08xq', "{} is a date", name);
    else if (type === TYPE.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return Sx('SayIsAnEmailAddress6wac', "{} is an email address", name);
    return '';
  }

  // Save what the editor holds of a profile, inside the transaction that saves the entity. Only what changed is written,
  // by whoever pressed save: a new value voids the one before it, an option chosen places the entity under it, and one
  // given up voids that link. Anything taken back is asked once more first (`sure`), and nothing is written until then.
  // body: { fields: { <field id>: { values: [{ link, value }], options: [ids], on } }, sure }
  async function save(run, site, me, u, body) {
    if (!body || typeof body !== 'object' || !body.fields || typeof body.fields !== 'object') return 0;
    const id = N(u.id), now = await of(run, me, u, site), fields = new Map(now.profiles.flatMap(p => p.fields).map(f => [f.id, f]));
    const add = [], gone = [], lost = [];                      // links to write, links to void, and what the member is told is being taken back
    const toPms = [];                                          // what is changed of something a PMS keeps: sent there
    const menus = [];                                          // a left menu's apps checked or not: written once nothing is left to ask
    for (const [key, got] of Object.entries(body.fields).slice(0, MOST)) {
      const f = fields.get(N(key));
      if (!f || f.locked || !got || typeof got !== 'object') continue;
      if (f.kind === 'menu') {
        // the apps checked, in the order the page has them, and the widgets on, in theirs
        const order = [...new Set((Array.isArray(got.options) ? got.options : []).map(N))].filter(o => f.options.some(x => x.id === o)), want = new Set(order);
        const widgetsOn = Array.isArray(got.widgets) ? [...new Set(got.widgets.map(N))].filter(o => (f.widgets || []).some(x => x.id === o)) : (f.widgets || []).filter(w => w.on).map(w => w.id);
        if (!want.size) throw new Say(Sx('SayNeedsAtLeastOneApp5wi9', "{} needs at least one {app}", f.name));
        for (const o of f.options) if (o.on && !want.has(o.id)) lost.push(f.name + ': ' + o.name);      // an app taken out of the menu is asked about once more
        for (const w of f.widgets || []) if (w.on && !widgetsOn.includes(w.id)) lost.push(f.name + ': ' + w.name);      // and so is a widget turned off
        menus.push({ f, want, order, widgetsOn });
        continue;
      }
      if (f.kind === 'choice') {
        const want = new Set((Array.isArray(got.options) ? got.options : []).map(N).filter(o => f.options.some(x => x.id === o)));
        if (!f.multi && want.size > 1) throw new Say(Sx('SayTakesOneAnswer984o', "{} takes one answer", f.name));
        const has = f.options.filter(o => o.on);
        if (!want.size && has.length && f.required) throw new Say(Sx('SayNeedsAnAnswer19wr', "{} needs an answer", f.name));
        for (const o of f.options) {
          if (want.has(o.id) && !o.on) add.push({ entity_in: o.id, value: null });
          if (!want.has(o.id) && o.on) { gone.push(...o.links); if (f.multi || !want.size) lost.push(f.name + ': ' + o.name); }      // one answer replaced by another is a change, not something taken back
        }
      } else if (f.kind === 'flag') {
        if (got.on && !f.on) add.push({ entity_in: f.id, value: null });
        if (!got.on && f.on) { gone.push(...f.links); lost.push(f.name); }
      } else if (f.pms) {                                        // kept by a PMS: the change is written as one to send there, not as a value of its own
        const v = (Array.isArray(got.values) ? got.values : [])[0]; if (!v) continue;
        const to = String(v.value ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim().slice(0, 4000);
        if (to !== String((f.values[0] || {}).value ?? '')) toPms.push({ field: f.id, name: f.name, to });
      } else {
        const typed = (Array.isArray(got.values) ? got.values : []).slice(0, 20).map(v => ({ link: /^\d{1,18}$/.test(String(v && v.link || '')) ? String(v.link) : '', value: String(v && v.value || '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim().slice(0, 4000) }));
        const left = new Set(f.values.map(v => v.value));
        for (const v of typed) {
          const was = v.link ? f.values.find(x => x.link === v.link) : null;
          if (v.link && !was) continue;                        // not a link of this field and this entity
          if (was && was.fixed) continue;
          if (v.value) { const no = fits(f.type.id, v.value, f.name) || await wrong(f.id, v.value, f.name); if (no) throw new Say(no); }
          if (was && v.value === was.value) continue;
          if (was && !v.value) { gone.push(was.link); lost.push(f.name + ': ' + was.value.slice(0, 60)); left.delete(was.value); }
          else if (was) { add.push({ entity_in: f.id, value: v.value, voids: was.link }); left.delete(was.value); left.add(v.value); }
          else if (v.value && !left.has(v.value)) { add.push({ entity_in: f.id, value: v.value }); left.add(v.value); }
        }
        if (f.required && !left.size && (f.values.length || typed.length)) throw new Say(Sx('SayNeedsAnAnswer19wr', "{} needs an answer", f.name));
      }
    }
    if (add.length + gone.length > 300) throw new Say(Sx('SayThatIsALotToChangeAtOnceSaveItInParts69w3', "That is a lot to change at once. Save it in parts"));
    if (lost.length && body.sure !== true) throw new Ask(lost.slice(0, 40));
    // a value under a field that is unique per entity (unique.js) is not written while another entity holds it
    for (const a of add) if (a.value) { const no = await unique(run, a.entity_in, id, a.value); if (no) throw new Say(no); }
    for (const a of add) await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_voids => $7)`, [site.id, me.id, INCLUDE, a.entity_in, id, a.value, a.voids || null]);
    if (gone.length) await run(`SELECT count(mench.append($1, $2, $3, p_voids => x.id)) FROM (SELECT unnest($4::bigint[]) AS id ORDER BY 1) x`, [site.id, me.id, VOID, [...new Set(gone)]]);
    const sent = toPms.length && change ? await change(run, site, me, u, toPms) : 0;
    let menued = 0;
    for (const m of menus) menued += await menu.save(run, site, me, u, m.f.options, m.want, { order: m.order, widgets: m.f.widgets || [], widgetsOn: m.widgetsOn });
    return add.length + new Set(gone).size + sent + menued;
  }

  // What the ledger holds of all this, said once when the server starts: each profile, the dynamic entities it is for, its
  // fields with their data types, and the fields that are not shown because the ledger gives them no data type this code asks for.
  async function survey() {
    const kinds = (await q(`SELECT l.entity_out AS id FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.type = ANY($2) AND ${LIVE('l')}`, [[DATA_TYPES, ALL_TYPES, CHOICE_TYPES], PLACED])).map(r => N(r.id)).filter(t => t !== DATA_TYPES && t !== CHOICE_TYPES);
    const rows = await q(`SELECT pu.handle AS profile, cu.handle, c.entity_out AS id,
        EXISTS (SELECT 1 FROM mench.links d WHERE d.entity_in = $2 AND d.entity_out = c.entity_out AND d.type = ANY($4) AND ${LIVE('d')}) AS dynamic,
        EXISTS (SELECT 1 FROM mench.links s WHERE s.entity_in = $3 AND s.entity_out = c.entity_out AND s.type = ANY($4) AND ${LIVE('s')}) AS field,
        (SELECT string_agg(tu.handle || ':' || t.entity_in, '+' ORDER BY t.id) FROM mench.links t JOIN mench.entities tu ON tu.id = t.entity_in WHERE t.entity_out = c.entity_out AND t.entity_in = ANY($5::bigint[]) AND t.type = ANY($4) AND ${LIVE('t')}) AS types
      FROM mench.links p JOIN mench.entities pu ON pu.id = p.entity_out JOIN mench.links c ON c.entity_in = p.entity_out AND c.type = ANY($4) AND ${LIVE('c')} JOIN mench.entities cu ON cu.id = c.entity_out
      WHERE p.entity_in = $1 AND p.type = ANY($4) AND ${LIVE('p')} ORDER BY ${ledgerOrder.UNDER('p')}, ${ledgerOrder.UNDER('c')}`, [PROFILES, DYNAMIC_ENTITIES, FIELDS, PLACED, kinds]);
    const by = new Map(), menuType = menu ? N(await menu.type().catch(() => 0)) || 0 : 0;      // a site's Default Left Menu is a list of apps to check
    for (const r of rows) { const e = by.get(r.profile) || { entities: [], fields: [], out: [] }; by.set(r.profile, e);
      if (r.dynamic) { e.entities.push('@' + r.handle); continue; }
      if (!r.field) continue;
      const types = String(r.types || '').split('+').filter(Boolean).map(t => ({ handle: t.split(':')[0], id: N(t.split(':')[1]) })), t = types.find(x => x.id === SINGLE || x.id === MULTI) || types[0];
      if (t && (t.id === SINGLE || t.id === MULTI || KNOWN.has(t.id) || (menuType && t.id === menuType))) e.fields.push('@' + r.handle + ' (' + t.handle + ')'); else e.out.push('@' + r.handle + (t ? ' (' + t.handle + ')' : ' (no data type)')); }
    return [...by].map(([name, e]) => '@' + name + ' for ' + (e.entities.join(' ') || 'nobody') + ': ' + (e.fields.join(', ') || 'no fields') + (e.out.length ? '. Not shown: ' + e.out.join(', ') : ''));
  }

  return { of, shown, save, survey, fits, Ask, TYPE, DYNAMIC_ENTITIES, PROFILES };
};
// the entities of the ledger this file reads by id: the server keeps them from being removed by hand
module.exports.IDS = [DYNAMIC_ENTITIES, PROFILES, FIELDS, DATA_TYPES, ALL_TYPES, CHOICE_TYPES, SINGLE, MULTI, UNIVERSAL, REQUIRED, UNEDITABLE, HTML_TYPES, MAX_FIELDS, PIN, ...Object.values(TYPE)];
