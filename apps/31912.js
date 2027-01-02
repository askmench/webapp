// Managing Mench by hand: changing and removing entities and intents, and adding, changing and removing the links
// between entities. This is what the earlier platform offered behind its dropdowns, and the dropdowns are still Mench's
// own lists (@EntityDropdown, @IntentDropdown and the six beside them, all under @Dropdowns).
//
// Nothing here edits a row. A change is a new version that replaces the one before, a removal is one that takes it away, and each is
// appended through mench.append() by the member who did it, on the site they did it on. Mench keeps all of it.
//
// Who may do what (rights.js):
//   an administrator ........ everything here
//   whoever was given it .... changing, deleting, placing or copying any entity, deleting any intent: each is a key action of its own
//   a member ................ their own name, handle, picture and words, and those of an entity they made or a space they run (`owns`)
//   an intent's author ......... removing their own intent
// Who holds a superpower, and who may take a key action, is changed by an administrator alone, whoever may place the rest.
// An intent's references to entities and to other intents are not changed here: they are written in its text, and the text is
// where they are changed (the Intent Editor).
'use strict';
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const together = require('../together'), { onTop } = require('../merge');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const engine = require('../skills');                           // which intents the site works by: those are changed, never removed

const ID = require('../ids'), { ENTITY, INTENT, REMOVAL, INCLUDE, DROPDOWNS, INTERACTION_DOMAIN: DOMAINS } = ID;
const WHERE = { [ID.INTENT_DROPDOWN]: 'intent', [ID.INTENT_LINK_DROPDOWN]: 'intentLink', [ID.INTENT_VIEW_DROPDOWN]: 'intentView', [ID.INTENT_ENTITY_DROPDOWN]: 'intentEntity', [ID.ENTITY_DROPDOWN]: 'entity', [ID.ENTITY_LINK_DROPDOWN]: 'entityLink', [ID.ENTITY_VIEW_DROPDOWN]: 'entityView', [ID.ENTITY_INTENT_DROPDOWN]: 'entityIntent' };
const DOES = { [ID.ENTITY_EDITOR]: 'editEntity', [ID.INTENT_EDITOR]: 'editIntent', [ID.TREE_MAP]: 'treeMap', [ID.UNLINK]: 'unlink', [ID.DELETE_ENTITY]: 'removeEntity', [ID.DELETE_INTENT]: 'removeIntent', [ID.HISTORY]: 'history',
  [ID.SUBSCRIBE]: 'subscribe', [ID.MUTE]: 'mute', [ID.BLOCK]: 'block', [ID.REPORT_ENTITY]: 'reportEntity', [ID.REPORT_INTENT]: 'reportIntent' };   // the entries this code knows how to carry out
// Bulk: Mench lists what can be done to many entities at once (@EntityMassUpdates, "Entity Mass Updates") and to many intents at once
// (@IntentMassUpdates, "Intent Mass Updates"). These are the entries of those two lists this code carries out, and what each asks for.
const BULK_LISTS = { entities: ID.MANY_ENTITIES, intents: ID.MANY_INTENTS };
const BULK_ENTRIES = {
  [ID.PLACE_UNDER]: { does: 'under', ask: ['entity'] }, [ID.TAKE_FROM_UNDER]: { does: 'notUnder', ask: ['entity'] },
  [ID.NAME_PREFIX]: { does: 'namePrefix', ask: ['text'] }, [ID.NAME_SUFFIX]: { does: 'namePostfix', ask: ['text'] }, [ID.NAME_REPLACE]: { does: 'nameReplace', ask: ['find', 'with'] },
  [ID.COVER_ALL]: { does: 'cover', ask: ['cover'] }, [ID.COVER_IF_NONE]: { does: 'coverIfNone', ask: ['cover'] }, [ID.COVER_REPLACE]: { does: 'coverReplace', ask: ['find', 'with'] },
  [ID.ADD_REFERENCE]: { does: 'mention', ask: ['entity'] }, [ID.DROP_REFERENCE]: { does: 'unmention', ask: ['entity'] } };
// and the entries of the dropdowns that also work on many: removing, and unlinking
const BULK_ALSO = { entities: [[ID.DELETE_ENTITY, 'removeEntity']], intents: [[ID.DELETE_INTENT, 'removeIntent']], links: [[ID.UNLINK, 'unlink']] };
const MAY = require('../numbers')({ name: 'CharactersInAName', value: 'CharactersInAValue', address: 'CharactersInTheAddressOfAWebPage', many: 'ChangedInBulkAtOnce', copied: 'LinksCopiedAtOnce', removed: 'LinksTakenBackAtOnce', typed: 'LinksThatAskForTheName', about: 'CharactersInADescription' });                                            // the most one bulk action takes
const CONTACT = [ID.EMAIL, ID.PHONE];                                // @EmailAddress, @Phone: a member's contact, written when they sign in or sign up
const SECRET = [ID.OLD_TWILIO_TOKEN, ID.OLD_TWILIO_SID, ID.OLD_PAYPAL_SECRET, ID.OLD_PAYPAL_ID];                 // fields that once held service secrets. Those live in a connection, locked; nothing is written here
const OWN = new Set([DROPDOWNS, DOMAINS, ...CONTACT, ...SECRET, ...Object.keys(WHERE).map(Number), ...Object.keys(DOES).map(Number), ...Object.keys(BULK_ENTRIES).map(Number), ...Object.values(BULK_LISTS)]);   // the entities this file finds by id

const ICON = /^(?=.*(?:^| )fa-[a-z0-9-]+(?: |$))[A-Za-z0-9_ -]{1,80}$/;      // a picture kept as icon classes
const isEmoji = c => c.length <= 16 && !/[\w<>&"'\s]/.test(c);
const line = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const N = Number;

const born = require('../born'), { may, mayAll, needs, refused, shut, theirs } = require('../rights'), spaces = require('../spaces'), linksSay = require('../named'), facts = require('./5736774.facts'), oneByOne = require('../onebyone');
module.exports = ({ powered = async () => false, gives = async () => false, idsOf = null, pool, q, pub, limits = [], hidden = async () => false, limited = async () => false, under, legend, freeHandle, holds = () => false, sourceOf = null, owns = async () => false, names = async () => false, profiles = null, unique = async () => '', after = async () => ({}), leftMenus = null }) => {
  const { Say, Refuse } = pub;
  const PLACE = 'MayPlaceEntities', CHANGE = 'MayChangeEntities', edits = async (me, u) => await owns(me, u) || !!(await names(me, u)), personal = async (me, u) => me.id === N(u.id) || may(me, 'MayReadPrivateValues') || await edits(me, u),      // (personal: may they read its profile, whose values are private to it)
     // ...and which of its profiles: all of them (0), or the one alone that goes with what it is called, where no more of it is theirs (`names` gives its number: a space's settings, for whoever was given these)
     part = async (me, u) => (me.id === N(u.id) || may(me, 'MayReadPrivateValues') || await owns(me, u) ? 0 : await names(me, u) || -1),
     BULK = { removeEntity: 'MayRemoveEntities', under: PLACE, notUnder: PLACE, removeIntent: 'MayRemoveIntents' };
  // Placed under a superpower or a key action, or taken out from under one: an administrator's alone, since it says who may do what. But for a member under a superpower that `gives` says somebody may give (rights.js, mayGive), and take back where
  // they gave it themselves (`by`: who placed it there)
  // (nor is a person put into a space here, or taken out of one: that is for whoever runs the space, in Spaces)
  // Without that key action, a member places under one another what is theirs: an entity they made or are, under an entity they made or are (`both`)
  const both = async (run, me, ends) => { const of = me && !ends.includes(undefined) ? await mench.entities(run, { id: ends }, 'id, entity_creator AS creator') : []; for (const u of of) if (N(u.id) !== me.id && !(await owns(me, u))) return false; return of.length === 2; };
  const placing = async (run, me, upper, lower, by = 0) => {
    if (!mayAll(me) && lower !== undefined && await powered(run, N(upper)) && await gives(run, me, N(upper), N(lower), by)) return;
    if (!may(me, PLACE) && !(await both(run, me, [upper, lower]))) needs(me, PLACE); if (mayAll(me)) return;
    if (await powered(run, N(upper))) throw new Refuse(theirs());
    if ((await spaces.now()).byId.has(N(upper))) throw new Refuse(Sx('SayWhoAndWhatIsInASpaceIsForWhoeverRunsItToSayI4yal', "Who and what is in {a space} is for whoever runs it to say, in {Spaces}")); };

  // One change to Mench: every check and every interaction inside one transaction, under the writer lock.
  async function write(work) {
    return together(pool, work).catch(e => { throw e && e.code === 'MT003' ? new Say(Sx('SayOnlyWhoeverMadeTheFourKindsOfLinkAddsATypeOf208y', "Only whoever made the four kinds of {link} adds a type of {link} to them")) : e && e.code === 'MT005' ? new Say(Sx('SayLinksOfThatTypeStandSoWhatItDoesToWhoMayRead5gfk', "{Links} of that type stand, so what it does to who may read stays as it is. Take them back first")) : e && e.code === 'MT002' ? new Say(Sx('SayLinksOfThatTypeStandSoItStaysUnderOneOfTheFo39gg', "{Links} of that type stand, so it stays under one of the four kinds of {link}. Take them back first")) : e; });      // (mench.append_via, db/schema.sql)
  }
  const removeAll = async (run, site, me, ids) => !ids.length ? 0
    : await mench.takeBack(run, site.id, me.id, ids);
  const findEntity = async (run, ref) => {
    const s = String(ref ?? '').trim().replace(/^@/, '');
    if (!s) return null;
    return (await run(/^\d{1,18}$/.test(s) ? `SELECT id, version, handle, name, cover, bio, entity_creator AS creator FROM mench.active_entities WHERE id = $1` : `SELECT id, version, handle, name, cover, bio, entity_creator AS creator FROM mench.active_entities WHERE lower(handle) = lower($1)`, [s]))[0] || null;
  };
  const followTypes = async () => (await pub.types(q)).kinds.find(k => k.key === 'follows').types.map(t => ({ id: t.id, name: t.name, mark: t.prefix === null ? '' : t.prefix + t.sign }));
  const viewTypes = async () => (await pub.types(q)).kinds.find(k => k.key === 'views').types.map(t => t.id);

  /* ---------- the dropdowns: Mench's lists, cut down to what this code can carry out ---------- */
  // Each is an entity under @Dropdowns that lists its entries. The page shows a dropdown under that entity's name and
  // picture, and in it the entries it has a use for, in Mench's order. Names only: nothing here is private.
  // A type of link (Report, Mute) wears the mark it is written with, which is no icon: in a dropdown it has the one that its place there says, the value of that link.
  const iconIn = e => !/^[^\w\s]{1,2}[@#]$/.test(e.cover || '') ? e.cover : ICON.test(e.value || '') ? e.value : '';
  async function menus() {
    // entries this code wrote itself (Duplicate, Copy handle, Copy hashtag), found by the handles they were born with
    const out = {};
    const BORN_DOES = { linkmap: 'linkMap', asitwas: 'asItWas', beginanarticle: 'articleBegin', duplicatecopy: 'duplicate', copyhandle: 'copyHandle', copyhashtag: 'copyHashtag', invitelink: 'inviteLink', downloadmydata: 'downloadData', verifywebsite: 'verifyWebsite', loginas: 'loginAs', masseditlinks: 'linkValues', mergeusers: 'mergeEntities', aiedit: 'aiEdit', checkanswer: 'checkAnswer', noteversions: 'versions', proposeachange: 'propose', takeaskillout: 'skillFile', askapage: 'askPage', sendtolist: 'toList', markasdecided: 'keepDecided', markasstillopen: 'keepOpen', keepasaskill: 'keepSkill', aisources: 'aiSources', addtocontext: 'addContext', sortfollowers: 'sortFollowers', masseditor: 'massEditor', signouteverywhere: 'leaveEverywhere', eraseentity: 'erase', pintoleftmenu: 'pin', unpinfromleftmenu: 'unpin', customizemenu: 'pageMenu', slide: 'walk:slide', tree: 'walk:tree' };
    const BORN_WHERE = { messagedropdown: 'message' };      // and a dropdown that was added since
    const born = idsOf ? await idsOf(q, [...Object.keys(BORN_DOES), ...Object.keys(BORN_WHERE)]).catch(() => ({})) : {}, doesOf = new Map(Object.entries(born).filter(([h]) => BORN_DOES[h]).map(([h, id]) => [Number(id), BORN_DOES[h]])), whereOf = new Map(Object.entries(born).filter(([h]) => BORN_WHERE[h]).map(([h, id]) => [Number(id), BORN_WHERE[h]]));
    for (const d of await under(DROPDOWNS)) {
      const key = WHERE[d.id] || whereOf.get(Number(d.id));
      if (!key) continue;
      out[key] = { id: d.id, name: d.name, cover: d.cover, items: (await under(d.id)).filter(e => DOES[e.id] || doesOf.has(Number(e.id))).map(e => ({ id: e.id, name: e.name, cover: iconIn(e), does: DOES[e.id] || doesOf.get(Number(e.id)) })) };
    }
    // what can be done to many at once, for the bar that appears when rows are selected
    const named = new Map((await mench.entities(q, { id: Object.values(BULK_ALSO).flat().map(x => x[0]) }, 'id, name, cover')).map(r => [N(r.id), r]));
    out.bulk = {};
    for (const kind of ['entities', 'intents', 'links']) {
      const list = BULK_LISTS[kind] ? (await under(BULK_LISTS[kind])).filter(e => BULK_ENTRIES[e.id]).map(e => ({ id: e.id, name: e.name, cover: e.cover, ...BULK_ENTRIES[e.id] })) : [];
      const also = BULK_ALSO[kind].filter(([id]) => named.has(id)).map(([id, does]) => ({ id, name: named.get(id).name, cover: named.get(id).cover || '', does, ask: [] }));
      out.bulk[kind] = [...list, ...also];
    }
    out.many = MAY.many;
    return out;
  }

  /* ---------- an entity ---------- */
  // A cover is an emoji, icon classes, the address of an image (who may change any entity), or a reference to an entity that stands
  // for a photo ("@Image0ba0…"): the picture is then that entity's, and changes with it.
  const coverOk = async (cover, me, was) => cover === '' || cover === was || isEmoji(cover) || ICON.test(cover) || (may(me, CHANGE) && cover.length <= MAY.address && /^https:\/\/[^\s"'<>]{4,}$/.test(cover))
    || (/^@[A-Za-z0-9]{1,55}$/.test(cover) && (await mench.entities(q, { named: cover.slice(1), if: `u.cover ~* '^https://[^[:space:]]+[.](jpe?g|png|gif|webp)([?][^[:space:]]*)?$'` }, '1')).length > 0);
  // The value of a link as a person reads it, each entity it names said by its handle; and as it is kept, those that links say something by (named.js) by their number, so that
  // renaming one changes nothing
  const read$ = async value => { const v = String(value || ''); return /@\d/.test(v) ? pub.named(v, await pub.lookup(q, [v], [])) : v; };
  const kept$ = async (run, value) => { const names = [...new Set([...String(value || '').matchAll(/(?<![A-Za-z0-9_@.])@([A-Za-z0-9_]+)/g)].map(m => m[1]).filter(h => !/^\d+$/.test(h)))].slice(0, 20), of = new Map((names.length ? await mench.entities(run, { named: names }, 'id, handle') : []).filter(u => linksSay.asks(u.id)).map(u => [u.handle.toLowerCase(), N(u.id)]));
    return of.size ? value.replace(/(?<![A-Za-z0-9_@.])@([A-Za-z0-9_]+)/g, (all, h) => (of.has(h.toLowerCase()) ? '@' + of.get(h.toLowerCase()) : all)) : value; };
  const valueOf = u => '@' + u.handle + '\n' + u.cover + '\n' + u.name + (u.bio ? '\n' + u.bio : '');
  async function readFields(body, was) {
    const set = await legend();
    const name = line(body.name, 4000), handle = String(body.handle ?? '').trim().replace(/^@/, ''), cover = String(body.cover ?? '').trim();
    const bio = String(body.bio ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').trim();
    if (name.length < (set.nameMin || 2) && !(name && was && name === was.name)) throw new Say(Sx('SayEnterAName', "Enter a name"));
    if (name.length > MAY.name) throw new Say(Sx('SayANameIsCharactersAtMost1wq2', "A name is {} characters at most", MAY.name));
    if (bio.length > MAY.about) throw new Say(Sx('SayThatIsTooLongCharactersAtMost2jtm', "That is too long: {} characters at most", MAY.about.toLocaleString('en-US')));
    if (was === undefined && !handle) return { name, handle: '', cover, bio };          // a new entity: the handle is made from the name
    if (!/^[A-Za-z0-9]{1,55}$/.test(handle) || !/[A-Za-z]/.test(handle)) throw new Say(Sx('SayAHandleIsLettersAndDigitsOnlyWithAtLeastOneL2crp', "{A handle} is letters and digits only, with at least one letter, 55 at most"));
    return { name, handle, cover, bio };
  }

  // What the editor opens with: the entity, the link it was opened on (between two entities, for who may place any), and
  // the types that link may have.
  async function entityEditor(me, ref, linkId, site) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const u = await findEntity(q, ref);
    if (!u) return null;
    const any = may(me, CHANGE), own = me.id === N(u.id) || (!any && await edits(me, u));
    if (!own && !any) throw new Refuse(refused());
    const [at] = await mench.entities(q, { id: u.id }, 'version');      // (v: the interaction it stands in, which whoever changes it says they began from)
    const out = { entity: { id: N(u.id), v: at ? N(at.version) : 0, handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '', own, pictures: may(me, CHANGE) }, link: null };
    // its dynamic profile: the fields Mench asks of the members of the entities it is placed under (apps/42145.js), whose values are private to it
    if (profiles && await personal(me, u)) out.profile = profiles.shown(await profiles.of(q, me, u, site, await part(me, u)));
    if (/^\d{1,18}$/.test(String(linkId || ''))) {
      const [l] = !may(me, PLACE) ? [] : await mench.links(q, { with: { u: 'entity_in', u2: 'entity_out' }, id: linkId, alone: true }, 'l.id, l.entity_type AS type, l.entity_in, l.entity_out, l.num, l.value, u.handle AS above, u.name AS above_name, u2.handle AS below, u2.name AS below_name');
      if (l && (N(l.entity_in) === N(u.id) || N(l.entity_out) === N(u.id))) {
        const fixed = CONTACT.includes(N(l.entity_in)), kept = fixed || (await hidden(l)) || SECRET.includes(N(l.entity_in));
        out.link = { id: String(l.id), type: N(l.type), num: fixed || l.num === null ? '' : String(l.num), value: kept ? '' : await read$(l.value), hidden: kept && !!l.value || undefined, fixed, kept,
          above: { handle: l.above, name: l.above_name || '' }, below: { handle: l.below, name: l.below_name || '' }, types: await followTypes() };
      }
      // ...or the link of an intent that references this entity: the value is what the intent says after "@handle" on that line
      const [m] = l || !may(me, 'MayChangeIntents') ? [] : await mench.links(q, { with: { p: 'intent_in', 'u?': 'entity_type' }, id: linkId, entity_in: u.id, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.id, l.entity_type AS type, l.value, l.intent_in, p.hashtag, u.name AS type_name');
      const shut = m ? await limited(m.intent_in) : false;      // the words of a limited intent, and so the values of its links, are read by its own readers alone
      if (m) out.link = { id: String(m.id), type: N(m.type), typeName: m.type_name || '', intent: m.hashtag, value: shut ? '' : await read$(m.value), hidden: shut || undefined, kept: shut };
    }
    return out;
  }

  // A new entity, written by the member who makes it: a name, and a handle, cover and description if they are given. With no
  // handle one is made from the name. `under` places it at once above or under another entity, as the box on a profile does.
  // Who may (`makes`, asked by the server): whoever was given the key action @MayMakeEntities (rights.js), while Mench keeps
  // New Entity (@NewEntity) under no superpower. An upload makes an entity of its file for whoever sends it.
  async function createEntity(site, me, body) {
    if (!me || !me.makes) throw new Refuse(shut(me, 'MayMakeEntities'));
    const copyOf = String(body.copyOf ?? '').trim().replace(/^@/, '');
    if (body.under && body.under.of) needs(me, PLACE);             // placed as it is made: asked before anything is written, or a member's entity was made and its place then refused
    if (copyOf) needs(me, PLACE);                           // a copy is placed where the other stands, and carries other members' links (their follows)
    const views = copyOf ? new Set(((await pub.types(q)).kinds.find(k => k.key === 'views') || { types: [] }).types.map(t => N(t.id))) : null;
    const typed = await readFields({ ...body, handle: String(body.handle ?? '').trim() || undefined }, undefined);
    if (typed.cover && !(await coverOk(typed.cover, me))) throw new Say(Sx('SayACoverIsAnEmojiAnIconSuchAsFarFaUserOrTheHtt9b5b', "A cover is an emoji, an icon such as far fa-user, or the https address of an image"));
    const made = await write(async run => {
      if (typed.handle && (await mench.entities(run, { named: typed.handle }, '1')).length) throw new Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", typed.handle));
      const from = copyOf ? (await mench.entities(run, { named: copyOf }, 'id, handle'))[0] : null;
      if (copyOf && !from) throw new Say(Sx('SayNoLongerExists75oh', "@{} no longer exists", copyOf));
      const handle = typed.handle || await freeHandle(run, typed.name);
      if (!mayAll(me) && born.kept(handle)) throw new Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", handle));
      const id = await mench.write(run, site.id, me.id, ENTITY, { value: valueOf({ ...typed, handle, cover: typed.cover || picture('PictureOfAnEntity') }) });
      const out = { ok: true, id: N(id), handle, interactions: 1 };
      if (from) { const c = await copyLinks(run, site, me, N(from.id), from.handle, N(id), views); out.copied = c.copied; out.notCopied = c.notCopied; out.interactions += c.copied;
        if (leftMenus) out.interactions += await leftMenus.copy(run, { domain: site.id, by: me.id, from: N(from.id), to: { id: N(id), name: typed.name } }); }      // a site's copy has a left menu of its own, that says the same (apps/3904759.js copy)
      return out;
    });
    const u = body.under;
    if (u && u.of) { const placed = await addLink(site, me, { of: u.of, side: u.side === 'above' ? 'above' : 'under', who: '@' + made.handle, type: u.type, value: u.value }); made.interactions += placed.interactions; }
    return made;
  }

  // Duplicate, for an entity: "When I copy the entity, it did not copy the links that connect that entity to other entities, like
  // following and followers. All of those links need to be copied as well, along with their values. The only links that
  // do not get copied are views or discoveries and references, because if it's a new entity, it's not going to have it."
  //
  // Every link between the entity and another entity is written again for the copy, in the order it was written: the same
  // type, number and value, at the same other entity, and written by the member who duplicates. Every copied link
  // is written by the one who duplicates, whoever wrote the original. A follow is found by its two ends, so a member can
  // still take back a follow of the copy that somebody else wrote; a value a connection wrote is theirs who duplicates
  // on the copy, and the copy is not read as coming from that connection. Not copied: views (kind 'views', moments of a
  // person), what links it to an intent (references, discoveries: a link with an intent at either end), a member's email or
  // phone (each belongs to one entity: apps/7660794.js), and a value kept private (credentials, keys, drafts), a link whose
  // other end or type is no longer an entity, and a place the member may not put anything in (a key action, a space: `placing`). Said back: how many were copied, and how many were not, and why.
  async function copyLinks(run, site, me, from, fromHandle, to, views = new Set()) {
    const links = await run(`SELECT id, entity_type AS type, entity_creator AS creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.active_links WHERE entity_in = $1 AND intent_in IS NULL AND intent_out IS NULL AND entity_out IS NOT NULL
      UNION SELECT id, entity_type, entity_creator, entity_in, entity_out, intent_in, intent_out, num, value FROM mench.active_links WHERE entity_out = $1 AND intent_in IS NULL AND intent_out IS NULL AND entity_in IS NOT NULL ORDER BY id`, [from]);
    if (links.length > MAY.copied) throw new Say(Sx('SayHasMoreThanLinksToOtherEntitiesTooManyToCopy3x5d', "@{} has more than {} {links} to other {entities}: too many to copy at once", fromHandle, MAY.copied));
    const swap = x => (N(x) === from ? to : N(x));
    const live = new Set((await mench.entities(run, { id: [...new Set(links.flatMap(l => [l.type, l.entity_in, l.entity_out]).map(N))] }, 'id')).map(r => N(r.id)));
    const held = leftMenus ? await leftMenus.entities(run) : new Set();      // the entities that keep a left menu: each belongs to one site, and what stands in one was put there by somebody
    const out = { copied: 0, notCopied: { views: 0, contact: 0, private: 0, gone: 0 } }, open = new Map(), opens = async up => { if (!open.has(up)) open.set(up, await placing(run, me, up).then(() => true, () => false)); return open.get(up); };
    for (const l of links) {
      if (views.has(N(l.type))) { out.notCopied.views++; continue; }
      if (held.has(N(l.entity_in)) || (N(l.entity_in) === from && held.has(N(l.entity_out)))) continue;
      if (![l.type, l.entity_in, l.entity_out].map(N).every(x => x === from || live.has(x))) { out.notCopied.gone++; continue; }      // its other end, or its type, is no longer an entity
      if (CONTACT.includes(N(l.entity_in)) && N(l.entity_out) === from) { out.notCopied.contact++; continue; }
      if (SECRET.includes(N(l.entity_in)) || (l.value && await hidden(l))) { out.notCopied.private++; continue; }
      if (N(l.entity_in) !== from && !(await opens(N(l.entity_in)))) { out.notCopied.kept = (out.notCopied.kept || 0) + 1; continue; }
      await mench.write(run, site.id, me.id, N(l.type), { entity_in: swap(l.entity_in), entity_out: swap(l.entity_out), num: l.num, value: l.value });
      out.copied++;
    }
    return out;
  }

  // The value on the link of an intent that references an entity. An intent's links are written in its text, so that is where the
  // value is changed: the rest of the line that starts with the reference. The intent is saved as an edit by whoever changed
  // it, which takes back the old link and writes the new one. An intent between two intents has no value to change: there the
  // intents themselves say everything.
  async function changeIntentLink(site, me, want, entity) {
    needs(me, 'MayChangeIntents');
    const [l] = await mench.links(q, { with: { u: 'entity_in' }, id: String(want.id), entity_in: entity, intent_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.id, l.entity_type AS type, l.value, l.intent_in, u.handle');
    if (!l) throw new Say(Sx('SayThatLinkNoLongerExists', "That {link} no longer exists"));
    if (await limited(l.intent_in)) throw new Say(Sx('SayAValueOfALimitedIntentIsChangedByItsOwnReade9528', "A value of a limited {intent} is changed by its own readers, not here"));
    const value = String(want.value ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim().slice(0, MAY.value), was = (await read$(l.value)).trim();
    if (value === was) return 0;
    const pid = String(l.intent_in), src = await sourceOf(pid), rows = src.split('\n');
    const line = new RegExp('^(\\s*[^\\sA-Za-z0-9@#]{0,2}@' + l.handle + ')(?![A-Za-z0-9])(.*)$', 'i');
    const at = rows.findIndex(r => { const m = line.exec(r); return !!m && m[2].trim() === was; });
    const differ = new Say(Sx('SayTheTextOfThatIntentAndItsLinksDifferOpenItIn7nv3', "The text of that {intent} and its {links} differ. Open it in the {Editor}"));
    if (at < 0) throw differ;
    rows[at] = line.exec(rows[at])[1] + (value ? ' ' + value : '');
    const next = rows.join('\n'), pv = await pub.preview(q, next, me, pid);
    if (!pv.editing || pv.problems.length || pv.removes.length !== 1 || pv.refs.filter(x => x.state === 'new').length !== 1) throw differ;
    const r = await pub.publish(pool, q, { site, me, text: next, edit: pid });
    return r.interactions || 0;
  }

  // A link between two entities, changed: its type, its value, its number. The new link replaces the old one.
  async function changeLink(run, site, me, want, entity) {
    const [l] = await mench.links(run, { id: String(want.id) }, 'id, entity_type AS type, entity_in, entity_out, intent_in, intent_out, num, value');
    if (!l) throw new Say(Sx('SayThatLinkNoLongerExists', "That {link} no longer exists"));
    if (l.intent_in !== null || l.intent_out !== null || l.entity_in === null || l.entity_out === null) throw new Say(Sx('SayOnlyALinkBetweenTwoEntitiesIsChangedHere', "Only {a link} between two {entities} is changed here"));
    if (N(l.entity_in) !== entity && N(l.entity_out) !== entity) throw new Say(Sx('SayThatLinkIsNotThisEntitys4g4c', "That {link} is not this {entity}'s"));
    await placing(run, me, l.entity_in);
    const fixed = CONTACT.includes(N(l.entity_in)), kept = fixed || (await hidden(l)) || SECRET.includes(N(l.entity_in));
    const type = want.type === undefined || want.type === null || want.type === '' ? N(l.type) : N(want.type);
    if (!(await followTypes()).some(t => t.id === type) && type !== N(l.type)) throw new Say(Sx('SayThatIsNotATypeOfLinkBetweenTwoEntities', "That is not a type of {link} between two {entities}"));
    const typedNum = String(want.num ?? '').trim();
    if (typedNum && !/^-?\d{1,15}$/.test(typedNum)) throw new Say(Sx('SayTheNumberOfALinkIsAWholeNumber', "The number of {a link} is a whole number"));
    const num = fixed ? l.num : typedNum === '' ? null : typedNum;
    const value = kept ? l.value : await kept$(run, String(want.value ?? '').replace(/\r/g, '').trim().slice(0, MAY.value) || null);
    if (fixed && type !== N(l.type)) throw new Say(Sx('SayAMembersContactIsNotChangedHereTheyChangeItB9g14', "{A member}'s contact is not changed here: they change it by signing in"));
    if (type === N(l.type) && String(num ?? '') === String(l.num ?? '') && (value ?? '') === (l.value ?? '')) return 0;
    if (value && (value ?? '') !== (l.value ?? '')) { const no = await unique(run, N(l.entity_in), N(l.entity_out), value); if (no) throw new Say(no); }      // a value no two entities may share (apps/7660794.js)
    // what it says now is a fact that names an entity: it ties the two of them (addLink, below)
    const ties = type === INCLUDE && !kept ? await facts.typed(run, N(l.entity_in), value, N(l.entity_out)) : null; if (ties) for (const [of] of ties) await placing(run, me, of, l.entity_out);
    const ones = type === INCLUDE && !kept && value ? (await oneByOne.lists(run)).get(N(l.entity_in)) : undefined, all = ties || (ones !== undefined ? oneByOne.parts(value, ones) : [value]).map(says => [l.entity_in, says, num]);      // (several things typed on one link, in a list that says each by itself: onebyone.js)
    await mench.writeAll(run, site.id, me.id, all.map(([of, says, at], i) => ({ type, entity_in: of, entity_out: l.entity_out, num: at, value: says, replaces: i ? undefined : l.id })));
    return all.length;
  }

  // ...and by itself: what one cell of a sheet says (apps/13790.edit.js)
  const setLink = (site, me, want, entity) => write(run => changeLink(run, site, me, want, entity));

  // Save what the editor holds. Only what changed is written: a new version of the entity, a new version of the link.
  // A rename writes the entity and nothing else: whatever references it does so by its number, and shows the name of today (apps/31912.refnames.js).
  async function saveEntity(site, me, id, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!/^\d{1,18}$/.test(String(id))) throw new Say(Sx('SayNoSuchEntity', "No such {entity}"));
    const typed = await readFields(body, (await mench.entities(q, { id: String(id) }, 'name'))[0] || null);      // (a name of one letter, as X has, stays as it is)
    const onIntent = !!(body.link && body.link.id) && /^\d{1,18}$/.test(String(body.link.id)) && (await mench.links(q, { id: String(body.link.id), intent_in: mench.SOME }, '1')).length > 0;
    const saved = await write(async run => {
      const [u] = await mench.entities(run, { id: String(id) }, 'id, version, handle, name, cover, bio, entity_creator AS creator');
      if (!u) throw new Say(Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists"));
      const any = may(me, CHANGE), own = me.id === N(u.id) || (!any && await edits(me, u));
      if (!own && !any) throw new Refuse(refused());      // (what was asked last is what is missing: rights.js, lacks)
      const was = { handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '' };
      // what somebody else changed of it since this member began (`from`, and what it said then, `was`) stands beside what they change. Where both changed the same, they are shown the two and say which stands (merge.js, page/newer.js)
      const on = await onTop(run, me, N(u.id), body, () => was, { handle: typed.handle, name: typed.name, cover: typed.cover, bio: typed.bio }); if (on.newer) return { ok: false, error: Sx('SayItWasChangedMeanwhileThisIsHowItStandsNow93i7', "It was changed meanwhile. This is how it stands now"), newer: on.newer };
      Object.assign(typed, on.texts);
      if (!(await coverOk(typed.cover, me, was.cover))) throw new Say(may(me, CHANGE) ? Sx('SayAPictureIsAnEmojiAnIconSuchAsFarFaUserAPhoto0zbd', "A picture is an emoji, an icon such as \"far fa-user\", a photo you send, or the https address of an image") : Sx('SayAPictureIsAnEmojiOrAnIconSuchAsFarFaUser39zs', "A picture is an emoji or an icon such as \"far fa-user\""));
      if (typed.handle !== was.handle) {
        if (typed.handle.toLowerCase() !== was.handle.toLowerCase() && (await mench.entities(run, { named: typed.handle, id: { not: u.id } }, '1')).length) throw new Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", typed.handle));
        // an app is opened at /handle, where an intent is opened by its hashtag: an app does not take the name of an intent
        if (typed.handle.toLowerCase() !== was.handle.toLowerCase() && (await mench.links(run, { entity_in: ID.APPS, entity_out: u.id, entity_type: INCLUDE, alone: true }, '1', '', 1)).length
          && (await mench.intents(run, { named: typed.handle }, '1', '', 1)).length) throw new Say(Sx('SayIsAnIntentAndAnAppIsOpenedAtTheSameAddressCh53d9', "#{} is {an intent}, and {an app} is opened at the same address. Choose another {handle}", typed.handle));
      }
      let interactions = 0;
      if (typed.handle !== was.handle || typed.name !== was.name || typed.cover !== was.cover || typed.bio !== was.bio) {
        await mench.write(run, site.id, me.id, ENTITY, { entity_in: u.id, value: valueOf(typed), replaces: u.version });
        interactions++;
      }
      if (body.link && body.link.id && !onIntent) interactions += await changeLink(run, site, me, body.link, N(u.id));
      if (profiles && body.profile && await personal(me, u)) interactions += await profiles.save(run, site, me, u, body.profile, await part(me, u));      // its dynamic profile, written with the rest or not at all
      return { ok: true, id: N(u.id), handle: typed.handle, interactions };
    }).catch(e => { if (e.code === '23505') throw new Say(Sx('SayIsTakenChooseAnotherHandle4oss', "@{} is taken. Choose another {handle}", typed.handle)); if (profiles && e instanceof profiles.Ask) return { ok: false, ask: e.list }; throw e; });
    if (!saved.ok) return saved;                                    // answers were given up: nothing is written until the member says so
    if (onIntent) saved.interactions += await changeIntentLink(site, me, body.link, saved.id);      // after the entity is saved, so the intent is written with the handle it now has
    return saved;
  }

  // One field of one entity, as its editor has it (a step of a workflow: apps/5706747.js). Without `to`, what it says now: { name, was, pms }, or null where the entity has no such field or it is not this
  // member's to change. With it, it says that from now on, checked and saved as the editor does
  async function field(site, me, id, key, to) {
    const [u] = profiles && me ? await mench.entities(q, { id }, 'id, handle, name, entity_creator AS creator') : []; if (!u || !(await personal(me, u)) || !(may(me, CHANGE) || me.id === N(u.id) || await edits(me, u))) return null;
    const only = await part(me, u), f = (await profiles.of(q, me, u, site, only)).profiles.flatMap(p => p.fields).find(x => x.id === N(key)); if (!f || f.locked || f.kind === 'menu') return null;
    if (to === undefined) return { name: f.name, was: f.kind === 'choice' ? f.options.filter(o => o.on).map(o => o.name).join(', ') : f.kind === 'flag' ? '' : f.values.map(v => v.value).join(', '), pms: f.pms || undefined };
    const said = String(to).trim(), low = s => String(s).trim().replace(/^@/, '').toLowerCase(), options = f.kind !== 'choice' ? [] : (f.multi ? said.split(',') : [said]).map(s => { const o = f.options.find(x => [x.handle, x.name].some(n => low(n) === low(s))); if (!o) throw new Say(Sx('SayIsNoChoiceOf8ke5', "{} is no choice of {}", s.trim() || '""', f.name)); return o.id; });
    if (f.kind === 'value' && !said) throw new Say(Sx('SayTakesAValueAfterItOnTheSameLine2a4r', "{} takes a value after it, on the same line", f.name));
    if (f.kind === 'value' && f.values.length > 1) throw new Say(Sx('SaySaysSeveralThingsAlreadyChangeItByHand14h2', "{} says several things already. Change it by hand", f.name));
    return { interactions: await write(run => profiles.save(run, site, me, u, { fields: { [f.id]: f.kind === 'choice' ? { options } : f.kind === 'flag' ? { on: true } : { values: [{ link: (f.values[0] || {}).link || '', value: said }] } }, sure: true }, only)) };
  }

  /* ---------- a link between two entities ---------- */
  // Add one. `who` is "@handle" for an entity that exists, or a name: then the entity is made first, as the earlier platform
  // made one (a handle from the name, the plain picture), by whoever typed it.
  async function addLink(site, me, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const side = body.side === 'above' ? 'above' : body.side === 'under' ? 'under' : null, who = String(body.who ?? '').trim();
    if (!side || !/^\d{1,18}$/.test(String(body.of ?? ''))) throw new Say(Sx('SaySayWhichEntityThisIsAddedTo', "Say which {entity} this is added to"));
    if (!who) throw new Say(Sx('SayTypeHandleForAnEntityThatExistsOrANameForANe0ty4', "Type @{handle} for {an entity} that exists, or a name for a new one"));
    const type = body.type === undefined || body.type === null || body.type === '' ? INCLUDE : N(body.type);
    if (!(await followTypes()).some(t => t.id === type)) throw new Say(Sx('SayThatIsNotATypeOfLinkBetweenTwoEntities', "That is not a type of {link} between two {entities}"));
    if (type !== INCLUDE) needs(me, PLACE);                 // (whom somebody follows, mutes or blocks is theirs to press: apps/3453406.js)
    const typedNum = String(body.num ?? '').trim();
    if (typedNum && !/^-?\d{1,15}$/.test(typedNum)) throw new Say(Sx('SayTheNumberOfALinkIsAWholeNumber', "The number of {a link} is a whole number"));
    const value = String(body.value ?? '').replace(/\r/g, '').trim().slice(0, MAY.value) || null;
    const fresh = who.startsWith('@') ? null : await freshEntity(me, who, body.cover);
    return write(async run => {
      const [focus] = await mench.entities(run, { id: String(body.of) }, 'id, handle');
      if (!focus) throw new Say(Sx('SayThatEntityNoLongerExists', "That {entity} no longer exists"));
      let other, created = false;
      if (who.startsWith('@')) {
        other = await findEntity(run, who.slice(1).split(/\s/)[0]);
        if (!other) throw new Say(Sx('SayDoesNotExistTypeANameWithoutToMakeANewEntity9cnh', "{} does not exist. Type a name without @ to make a new {entity}", (who.split(/\s/)[0])));
      } else {
        other = await fresh.make(run, site); created = true;
      }
      if (N(other.id) === N(focus.id)) throw new Say(Sx('SayAnEntityIsNotPlacedUnderItself', "{An entity} is not placed under itself"));
      const upper = side === 'above' ? other : focus, lower = side === 'above' ? focus : other; await placing(run, me, upper.id, lower.id);
      if (CONTACT.includes(N(upper.id))) throw new Say(Sx('SayAContactIsAddedByTheMemberWhenTheySignInOrSi5jq1', "A contact is added by the {member}, when they sign in or sign up"));
      if (SECRET.includes(N(upper.id)) && value) throw new Say(Sx('SayTheSecretOfAServiceBelongsInAConnectionWhere4j9e', "The secret of {a service} belongs in {a connection}, where it is locked. It is not written here"));
      if (value) { const no = await unique(run, N(upper.id), N(lower.id), value); if (no) throw new Say(no); }      // a value no two entities may share (apps/7660794.js)
      // a fact that names an entity ties the two of them, whichever way it was typed (apps/5736774.facts.js). One may stand under another by several, and by one that is none
      // So may it in a list that says several things of one entity, each by itself (onebyone.js)
      const ties = type === INCLUDE ? await facts.typed(run, N(upper.id), value, N(lower.id)) : null, tells = (await facts.ties(run)).by, says$ = await kept$(run, value), mark = type === INCLUDE && !ties && says$ ? (await oneByOne.lists(run)).get(N(upper.id)) : undefined, each = mark !== undefined, want = ties || (each ? oneByOne.parts(says$, mark) : [says$]).map(says => [N(upper.id), says, typedNum === '' ? null : typedNum]);
      const there = await mench.links(run, { entity_in: want.map(x => x[0]), entity_out: lower.id, entity_type: type, alone: true }, 'entity_in, value'), fresh$ = want.filter(([of, says]) => !there.some(l => N(l.entity_in) === of && (ties || each || tells.has(l.value) ? l.value === says : true)));
      if (!fresh$.length) throw new Say(Sx('SayIsAlreadyUnderWithThatType8na3', "@{} is already under @{} with that type", lower.handle, upper.handle));
      if (ties) for (const [of] of fresh$) await placing(run, me, of, lower.id);
      // placed under @apps an entity becomes an app, opened at /handle: not while an intent has that name
      if (N(upper.id) === ID.APPS && N(type) === INCLUDE && (await mench.intents(run, { named: lower.handle }, '1', '', 1)).length) throw new Say(Sx('SayIsAnIntentAndAnAppIsOpenedAtTheSameAddressRe3qha', "#{} is {an intent}, and {an app} is opened at the same address. Rename one of the two first", lower.handle));
      const [link] = await mench.writeAll(run, site.id, me.id, fresh$.map(([of, says, num]) => ({ type, entity_in: of, entity_out: lower.id, num, value: says })));
      return { ok: true, created, handle: other.handle, link: String(link), interactions: fresh$.length + (created ? 1 : 0) };
    });
  }

  // An entity that is made as it is added somewhere: its name is read before anything is written, and `make` writes it in the change that adds it
  async function freshEntity(me, name, cover) {
    if (!may(me, PLACE) && !me.makes) throw new Refuse(shut(me, ['MayMakeEntities', PLACE]));
    const typed = await readFields({ name, handle: '', cover: cover || picture('PictureOfAnEntity'), bio: '' }); if (!(await coverOk(typed.cover, me))) typed.cover = picture('PictureOfAnEntity');
    return { name: typed.name, make: async (run, site) => { const handle = await freeHandle(run, typed.name); return { id: N(await mench.write(run, site.id, me.id, ENTITY, { value: valueOf({ ...typed, handle }) })), handle }; } };
  }

  // Remove one: a link between two entities, or a view. The link is removed; what it joined stays.
  async function unlink(site, me, id) {
    if (!/^\d{1,18}$/.test(String(id))) throw new Say(Sx('SayNoSuchLink', "No such {link}"));
    const views = await viewTypes();
    return write(async run => {
      const [l] = await mench.links(run, { id: String(id) }, 'id, entity_type AS type, entity_in, entity_out, intent_in, intent_out, entity_creator AS creator');
      if (!l) throw new Say(Sx('SayThatLinkIsAlreadyGone', "That {link} is already gone"));
      const between = l.entity_in !== null && l.entity_out !== null && l.intent_in === null && l.intent_out === null;
      if (between) await placing(run, me, l.entity_in, N(l.type) === INCLUDE ? l.entity_out : undefined, N(l.creator)); else needs(me, 'MayRemoveIntents');      // (what somebody did with an intent, a view)
      if (!between && !views.includes(N(l.type))) throw new Say(Sx('SayAnIntentsReferencesAreWrittenInItsTextChange6ajw', "{An intent}'s references are written in its text. Change them in the {Editor}"));
      await removeAll(run, site, me, [l.id]);
      return { ok: true, interactions: 1 };
    });
  }

  /* ---------- removing an entity or an intent ---------- */
  // What a removal would take with it, told before anything is done.
  // Who may remove an entity. Whoever was given that may remove any that can be removed at all. Anyone else may remove only an
  // entity they wrote themselves (a photo they sent, say), never a member, and only while nobody else has linked to it:
  // once another person's intent shows that photo, it is no longer theirs alone to take away.
  async function removerOf(run, u, me) {
    if (may(me, 'MayRemoveEntities')) return !mayAll(me) && await powered(run, N(u.id)) ? theirs() : '';
    if (N(u.creator) !== me.id) return null;                                             // not theirs: refused outright
    const [c] = await run(`SELECT EXISTS (SELECT 1 FROM mench.active_links m WHERE m.entity_out = $1 AND m.entity_in = ANY($2)) AS member,
      EXISTS (SELECT 1 FROM mench.active_links l WHERE (l.entity_in = $1 OR l.entity_out = $1) AND l.entity_creator <> $3) AS others`, [u.id, CONTACT, me.id]);
    return c.member ? Sx('SayAMemberIsRemovedByWhoeverMayDeleteAnyEntity', "{A member} is removed by whoever may delete any {entity}") : c.others ? Sx('SayOthersHaveLinkedToSoOnlyWhoeverMayDeleteAnyE81xc', "Others have linked to @{}, so only whoever may delete any {entity} can remove it now", u.handle) : '';
  }
  /* What is deleted opens nothing. A link that keeps an intent to an entity, or to whoever saw another intent, stands when that one is deleted: nobody stands behind it
     any more, and the intent is read by whoever wrote it. Taken back with the rest, it would leave a message to somebody, or the work of a space, open to everyone (publish.js, goneReaders) */
  const KEEPS = side => `(l.entity_type = ANY($2::bigint[]) AND l.intent_in IS NOT NULL AND ${side === 'intent' ? 'l.intent_out = $1 AND l.intent_in <> $1' : 'l.entity_in = $1'})`;
  // Where the entity is a type of link, the links of that type that stand go with it: no link is left without a type.
  const OF_TYPE = `SELECT t.id FROM mench.interactions t WHERE t.entity_type = $1 AND NOT EXISTS (SELECT 1 FROM mench.interactions v WHERE v.replaces = t.id)`;
  async function entityRemoval(run, u, me) {
    const mine = await removerOf(run, u, me);
    if (mine === null) throw new Refuse(refused());
    const [c] = await run(`SELECT (SELECT count(*) FROM mench.active_links l WHERE (l.entity_in = $1 OR l.entity_out = $1) AND NOT ${KEEPS('entity')}) AS links, (SELECT count(DISTINCT l.intent_in) FROM mench.active_links l WHERE ${KEEPS('entity')}) AS closed,
        (SELECT count(*) FROM mench.active_intents WHERE entity_creator = $1) AS intents, EXISTS (SELECT 1 FROM mench.active_links d WHERE d.entity_in = $3 AND d.entity_out = $1 AND d.value ~ '[.]') AS site,
        (SELECT count(*) FROM (${OF_TYPE} LIMIT ${MAY.removed + 1}) x) AS typed, $1 = ANY($4::bigint[]) AS typing`, [u.id, limits, DOMAINS, [ENTITY, INTENT, REMOVAL]]);
    const typed = N(c.typed), links = N(c.links) + typed, intents = N(c.intents);
    const why = N(u.id) === me.id ? Sx('SayYouCannotRemoveYourself', "You cannot remove yourself")
      : mine ? mine
      : holds(N(u.id)) || OWN.has(N(u.id)) ? Sx('SayIsAnEntityTheSiteItselfReadsSoItStaysItCanSt2nwa', "@{} is {an entity} the {site} itself reads, so it stays. It can still be renamed", u.handle)
      : c.site ? Sx('SayIsASiteTakeItsDomainOffItFirst0oir', "@{} is {a site}. Take its {domain} off it first", u.handle)
      : c.typing || typed > MAY.removed || (typed && !mayAll(me)) ? Sx('SayIsATypeThatInteractionsOnMenchCarrySoItStays8yjd', "@{} is a type that {interactions} on {Mench} carry, so it stays", u.handle)
      : intents === 1 ? Sx('SayWrote1IntentRemoveItFirst6sp4', "@{} wrote 1 {intent}. Remove it first", u.handle)
      : intents ? Sx('SayWroteIntentsRemoveThemFirst7qlh', "@{} wrote {} {intents}. Remove them first", u.handle, intents.toLocaleString('en'))
      : links > MAY.removed ? Sx('SayHasLinksMoreThanOneRemovalMayTakeWithItUnlin9g98', "@{} has {} {links}, more than one removal may take with it ({}). Unlink some first", u.handle, links.toLocaleString('en'), MAY.removed.toLocaleString('en')) : '';
    return { kind: 'entity', id: N(u.id), name: '@' + u.handle, may: !why, why, links, closed: N(c.closed) || undefined, ofType: typed || undefined, intents, typed: links > MAY.typed };
  }
  async function intentRemoval(run, p) {
    const [c] = await run(`SELECT (SELECT count(*) FROM mench.active_links l WHERE (l.intent_in = $1 OR l.intent_out = $1) AND NOT ${KEEPS('intent')}) AS links, (SELECT count(DISTINCT l.intent_in) FROM mench.active_links l WHERE ${KEEPS('intent')}) AS closed`, [p.id, limits]);
    const links = N(c.links), why = engine.needed(p.id) ? Sx('SayMenchWorksByTheSkillChangeItsWordsInstead4q7i', "{Mench} works by the {skill} {}: change its words instead", '#' + p.hashtag) : links > MAY.removed ? Sx('SayHasLinksMoreThanOneRemovalMayTakeWithIt1miy', "#{} has {} {links}, more than one removal may take with it ({})", p.hashtag, links.toLocaleString('en'), MAY.removed.toLocaleString('en')) : '';
    return { kind: 'intent', id: N(p.id), name: '#' + p.hashtag, may: !why, why, links, closed: N(c.closed) || undefined, intents: 0, typed: links > MAY.typed };
  }
  const findIntent = async (run, ref) => {
    const s = String(ref ?? '').trim().replace(/^#/, '');
    if (!s) return null;
    return (await run(/^\d{1,18}$/.test(s) ? `SELECT id, version, hashtag, entity_creator AS creator FROM mench.active_intents WHERE id = $1` : `SELECT id, version, hashtag, entity_creator AS creator FROM mench.active_intents WHERE lower(hashtag) = lower($1)`, [s]))[0] || null;
  };
  async function removalOf(me, kind, ref) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (kind === 'entity') { const u = await findEntity(q, ref); return u ? entityRemoval(q, u, me) : null; }
    const p = await findIntent(q, ref);
    if (!p) return null;
    if (!may(me, 'MayRemoveIntents') && N(p.creator) !== me.id) throw new Refuse(Sx('SayOnlyItsAuthorOrWhoeverMayDeleteAnyCanRemoveA0xbk', "Only its author, or whoever may delete any, can remove {an intent}"));
    return intentRemoval(q, p);
  }
  const sameName = (typed, name) => String(typed ?? '').trim().replace(/^[@#]/, '').toLowerCase() === name.slice(1).toLowerCase();
  function confirmRemoval(r, body) {
    if (!r.may) throw new Say(r.why);
    if (r.typed && !sameName(body.confirm, r.name)) throw new Say(Sx('SayTypeToRemoveIt1y82', "Type {} to remove it", r.name));
    if (!body.confirm) throw new Say(Sx('SayConfirmThatIsToBeRemoved6uui', "Confirm that {} is to be removed", r.name));
  }

  // Remove an entity: every link of its type is removed, where it is one, and every link that has it above or under, but the ones that keep an intent closed; then the entity itself.
  // Nothing is removed on a bare request: the page asks first, and the request says that it did (`confirm`).
  async function removeEntity(site, me, id, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    return write(async run => {
      const u = /^\d{1,18}$/.test(String(id)) ? await findEntity(run, String(id)) : null;
      if (!u) throw new Say(Sx('SayThatEntityIsAlreadyGone', "That {entity} is already gone"));
      const r = await entityRemoval(run, u, me);
      confirmRemoval(r, body);
      const typed = r.ofType ? (await run(OF_TYPE, [u.id])).map(x => x.id) : [];
      const links = (await run(`SELECT l.id FROM mench.active_links l WHERE (l.entity_in = $1 OR l.entity_out = $1) AND NOT ${KEEPS('entity')} AND l.id <> ALL($3::bigint[])`, [u.id, limits, typed])).map(x => x.id);
      const interactions = await removeAll(run, site, me, typed) + await removeAll(run, site, me, links) + await removeAll(run, site, me, [u.version]);
      return { ok: true, name: r.name, interactions };
    });
  }
  // Remove an intent: every link to it and from it is removed, but the ones that keep another intent closed, then the intent itself.
  async function removeIntent(site, me, id, body) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    return write(async run => {
      const p = /^\d{1,18}$/.test(String(id)) ? await findIntent(run, String(id)) : null;
      if (!p) throw new Say(Sx('SayThatIntentIsAlreadyGone', "That {intent} is already gone"));
      if (!may(me, 'MayRemoveIntents') && N(p.creator) !== me.id) throw new Refuse(Sx('SayOnlyItsAuthorOrWhoeverMayDeleteAnyCanRemoveA0xbk', "Only its author, or whoever may delete any, can remove {an intent}"));
      const r = await intentRemoval(run, p);
      confirmRemoval(r, body);
      const links = (await run(`SELECT l.id FROM mench.active_links l WHERE (l.intent_in = $1 OR l.intent_out = $1) AND NOT ${KEEPS('intent')}`, [p.id, limits])).map(x => x.id);
      const interactions = await removeAll(run, site, me, links) + await removeAll(run, site, me, [p.version]);
      return { ok: true, name: r.name, interactions };
    });
  }

  /* ---------- many at once ---------- */
  // One action on many entities, intents or links (MAY.many of them). Each is changed on its own, by the same rules as one at a time, so one
  // that cannot be changed is left as it was and named in the answer with the reason. For whoever may do that to one of them.
  async function bulk(site, me, body) {
    const kind = ['entities', 'intents', 'links'].includes(body.on) ? body.on : null, action = N(body.action);
    const ids = [...new Set((Array.isArray(body.ids) ? body.ids : []).map(x => String(x).replace(/^[@#]/, '')).filter(x => (kind === 'links' ? /^\d{1,18}$/ : /^[A-Za-z0-9]{1,55}$/).test(x)))];      // entities by handle, intents by hashtag, links by id
    const entry = kind && (await menus()).bulk[kind].find(e => e.id === action);
    if (!entry) throw new Say(Sx('SayThatIsNotSomethingThatCanBeDoneToManyAtOnceH7pnf', "That is not something that can be done to many at once here"));
    needs(me, kind === 'links' ? PLACE : BULK[entry.does] || (kind === 'entities' ? CHANGE : 'MayChangeIntents'));      // (and each one asks again, for the one it changes)
    if (!ids.length) throw new Say(Sx('SayNothingIsSelected', "Nothing is selected"));
    if (ids.length > MAY.many) throw new Say(Sx('SayThatIsMoreThanAtOnceDoItInParts3e9s', "That is more than {} at once. Do it in parts", MAY.many));
    const text = k => String(body[k] ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, 400);
    const other = entry.ask.includes('entity') ? await findEntity(q, text('entity')) : null;
    if (entry.ask.includes('entity') && !other) throw new Say(text('entity') ? Sx('SayDoesNotExistTypeHandle2tkf', "{} does not exist. Type @{handle}", text('entity')) : Sx('SayThatEntityDoesNotExistTypeHandle8r81', "That {entity} does not exist. Type @{handle}"));
    if ((entry.ask.includes('text') && !text('text')) || (entry.ask.includes('find') && !text('find'))) throw new Say(entry.ask.includes('find') ? Sx('SayFillInWhatToFind', "Fill in what to find") : Sx('SayFillInWhatToAdd', "Fill in what to add"));
    if (/^remove/.test(entry.does) && String(body.confirm ?? '').trim() !== String(ids.length)) throw new Say(Sx('SayTypeToRemove2z41', "Type {} to remove {}", ids.length, ids.length));
    const out = { ok: true, action: entry.name, done: 0, same: 0, interactions: 0, skipped: [] };
    const skip = (name, why) => { if (out.skipped.length < 50) out.skipped.push({ name, why }); else out.more = (out.more || 0) + 1; };
    for (const id of ids) {
      let name = '#' + id;
      try {
        let r = null;
        if (kind === 'links') {
          name = Sx('SayLink58xx', "{link} {}", id); r = await unlink(site, me, id);
        } else if (kind === 'entities') {
          const u = await findEntity(q, id);
          if (!u) { skip(Sx('SayEntity02rz', "{entity} {}", id), Sx('SayItNoLongerExists', "It no longer exists")); continue; }
          name = '@' + u.handle;
          const was = { handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '' }, save = now => saveEntity(site, me, String(u.id), { ...was, ...now });
          const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const uid = String(u.id);
          if (entry.does === 'removeEntity') r = await removeEntity(site, me, uid, { confirm: name });
          else if (entry.does === 'under') r = await addLink(site, me, { of: uid, side: 'above', who: '@' + other.handle });
          else if (entry.does === 'notUnder') {
            const links = (await mench.links(q, { entity_type: INCLUDE, entity_in: other.id, entity_out: u.id, alone: true }, 'id')).map(x => x.id);      // (what places it there, and no other link between the two: one that keeps it out stays)
            if (!links.length) { out.same++; continue; }
            r = { interactions: 0 }; for (const l of links) r.interactions += (await unlink(site, me, l)).interactions;
          }
          else if (entry.does === 'namePrefix') r = await save({ name: (text('text') + ' ' + was.name) });
          else if (entry.does === 'namePostfix') r = await save({ name: (was.name + ' ' + text('text')) });
          else if (entry.does === 'nameReplace') r = await save({ name: was.name.replace(new RegExp(esc(text('find')), 'gi'), () => text('with')) });
          else if (entry.does === 'cover') r = await save({ cover: text('cover') });
          else if (entry.does === 'coverIfNone') r = was.cover ? { interactions: 0 } : await save({ cover: text('cover') });
          else if (entry.does === 'coverReplace') r = await save({ cover: was.cover.split(text('find')).join(text('with')) });
        } else {
          const p = await findIntent(q, id);
          if (!p) { skip(Sx('SayIntent72at', "{intent} {}", id), Sx('SayItNoLongerExists', "It no longer exists")); continue; }
          name = '#' + p.hashtag;
          const pid = String(p.id);
          if (entry.does === 'removeIntent') r = await removeIntent(site, me, pid, { confirm: name });
          else {
            // An intent's references are written in its text, so that is where one is added or taken away: a line of its
            // own, "@handle". An intent whose text and links have drifted apart (as some older ones have) is left alone,
            // because saving it would change more than was asked.
            const src = await sourceOf(pid), line = new RegExp('^\\s*@' + other.handle + '(?![A-Za-z0-9])[^\\n]*$', 'im');
            const next = entry.does === 'mention' ? (line.test(src) ? src : src.replace(/\s+$/, '') + '\n@' + other.handle) : src.split('\n').filter(l => !line.test(l)).join('\n');
            if (next === src) { out.same++; continue; }
            const pv = await pub.preview(q, next, me, pid), fresh = pv.refs.filter(x => x.state === 'new').length;
            if (!pv.editing || pv.problems.length || (entry.does === 'mention' ? pv.removes.length !== 0 || fresh !== 1 : pv.removes.length !== 1 || fresh !== 0)) { skip(name, Sx('SayItsTextAndItsLinksDifferOpenItInTheEditor6wo1', "Its text and its {links} differ. Open it in the {Editor}")); continue; }
            r = await pub.publish(pool, q, { site, me, text: next, edit: pid });
            // an AI model added to many intents at once answers each of them, as one added to an intent by editing it does
            await after('WhenManyIntentsAreChanged', { site, me, done: r });
          }
        }
        if (r && r.interactions) { out.done++; out.interactions += r.interactions; } else out.same++;
      } catch (e) {
        if (!(e instanceof Say)) throw e;
        skip(name, e.message);
      }
    }
    return out;
  }

  return { menus, entityEditor, saveEntity, field, createEntity, freshEntity, handleFor: name => freeHandle(q, name), addLink, setLink, unlink, removalOf, removeEntity, removeIntent, bulk, get MOST() { return MAY.removed; }, get TYPED() { return MAY.typed; }, get MANY() { return MAY.many; } };
};
