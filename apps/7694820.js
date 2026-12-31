// App 7694820 on mench.com: Knowledge (@Knowledge).
'use strict';
// Knowledge: "A PDF, a Word file, a text file or a web address becomes a knowledge document split into parts."
//
// On Mench, and nowhere else. Nothing new is written there for this app but its place among the apps:
//   a document     an intent that references the entity it was added to (its member, a project, a home), and leads to its parts. It is
//                  context of that entity as any intent about it is (apps/7723776.context.js): where there is no room for all of it, the parts that
//                  share words with what is asked.
//   its origin     the document also references @Knowledge, and the value of that reference says where its
//                  words came from: @KnowledgeFile, a mark and the file's name, or @KnowledgePage, a mark and the address. The mark is the first
//                  16 letters of the SHA-256 of its words, so the same words are not added twice, and a page read
//                  again is known to have changed or not.
//   who reads it   its member chooses when adding it: only they, a space they open (every intent of it is limited to them, and an
//                  answer is told it only where everybody who reads that answer may read it: readers.js), or everyone.
//
// A file is read in the member's own browser (apps/7694820.browser.js): only its words are sent here, already cut into
// parts, and what is in it is shown before anything is written. A web address is read here (outbound.js: https, a
// public host, never an address of this site's own network), by the member signed in on the site, never through a
// key, an agent or a loop. No model is asked anything: the words are taken out, and cut, by fixed rules.
//
// A repository or a folder of a Drive, of a connection its member made, is kept in step by itself: apps/7694820.step.js. A page
// from a web address is read again when its member presses for it. A scan is not read: it holds pictures of pages, and reading
// those takes a model.
const mench = require('../interactions');
const often = require('../often');
const together = require('../together');
const crypto = require('crypto');
const { made } = require('../memory');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { idsOf } = require('../born');
const lib = require('./7663199.browser.js');                   // My Data's reader: tags as lines, a long text as pieces
const reader = require('./7694820.browser.js');                // a page of HTML as its title and its words
const { inert, oneLine, whole } = require('./7663199');        // a text made safe to stand in an intent: no sign in it references anything
const step = require('./7694820.step'), spaces = require('../spaces');

const { NEXT, MENTION } = require('../ids');
const N = Number;
const BORN = { app: 'KnowledgeSources' };
const MOST = Object.assign(require('../numbers')({ hour: 'AddressesReadAnHour', title: 'CharactersInTheTitleOfADocument', name: 'CharactersInTheNameOfAFile',
  address: 'CharactersInTheAddressOfADocument', docs: 'DocumentsListed', page: ['LargestWebPageInMB', 1048576],
  body: 'CharactersInOneRequestOfKnowledge', hops: 'TimesAPageLeadsElsewhere', sample: 'CharactersOfASample' }), { parts: reader.MOST.parts, each: reader.MOST.each });

/* ---------- what needs no database ---------- */
const markOf = parts => crypto.createHash('sha256').update(parts.join('\n\n')).digest('hex').slice(0, 16);
// The value of a document's reference to the app, and the same read back: { kind: 'f' | 'w', mark, name }
const { SOURCE } = step, sourceValue = (kind, mark, name) => SOURCE.say(kind, mark, oneLine(name, kind === 'w' ? MOST.address : MOST.name).replace(/@/g, '%40').replace(/#/g, ''));
const sourceRead = v => { const s = String(v || '').trim(), m = /^\S+ ([0-9a-f]{16}) (.+)$/.exec(s), kind = m ? SOURCE.of(s) : ''; return kind === 'f' || kind === 'w' ? { kind, mark: m[1], name: m[2] } : null; };
const DOCUMENT = col => SOURCE.at(col, 'f', 'w', 'r');      // the reference of a document its member added, and of a repository's
// The parts as they were sent, held to what a document takes: every one words, none longer than a part holds
function partsFrom(list) {
  const out = (Array.isArray(list) ? list : []).map(t => lib.tidy(whole(typeof t === 'string' ? t : ''))).filter(Boolean);
  if (!out.length) throw Object.assign(new Error('none'), { why: 'none' });
  if (out.length > MOST.parts) throw Object.assign(new Error('many'), { why: 'many' });
  if (out.some(t => t.length > MOST.each + 8)) throw Object.assign(new Error('long'), { why: 'long' });
  return out;
}
// One part as an intent: its name first, its limit right under it (before a block of code can open), then its words, made inert
const partText = (only, name, text) => inert(oneLine(name, 140)).replace(/^[\s`~]+/, '') + (only ? '\n;@' + N(only) : '') + '\n\n' + inert(text).replace(/^\n+|\s+$/g, '');
// The intent that holds a document together: its name, its limit, the entity it is about, where it came from, its parts in their order, and a line in words
const rootText = ({ only, title, about, app, value, leads, said }) => [inert(oneLine(title, MOST.title)).replace(/^[\s`~]+/, '') || '-', ...(only ? [';@' + N(only)] : []), ...(about ? ['@' + N(about)] : []), '@' + N(app) + ' ' + value, ...leads.map(id => '#' + N(id)), '', inert(said)].join('\n');
// An address as it is asked: https, nothing after a #. Null when it is not one
function addressOf(typed) {
  let s = String(typed || '').trim(); if (!s || s.length > MOST.address || /\s/.test(s)) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s); } catch (e) { return null; }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  u.hash = ''; return u.href;
}

module.exports = ({ pool, q, pub, manage, outbound, LIMITS = [], pms = () => null, claims = null, context = null, about = { list: async _me => [], id: async me => N(me.id) }, log = () => {} }) => {
  const { Say } = pub;
  async function write(work) {                               // one change, under the writer lock
    return together(pool, work);
  }
  const known = () => made('the entities of Knowledge', async () => {
    const at = await idsOf(q, Object.values(BORN)), v = { app: N(at[BORN.app.toLowerCase()]) || 0 };
    return v;
  });
  const repos = step({ q, pub, write, known, pms, claims, LIMITS, log });
  // whom a document is kept to: its member (0 would be everyone), or a space they open. body.who: '1' only they, '0' everyone, or the space's handle
  async function onlyFor(me, body) {
    const typed = body.who === undefined ? (body.alone !== false ? '1' : '0') : String(body.who); if (typed === '1') return me.id; if (typed === '0') return 0;
    const t = spaces.find(await spaces.now(), typed); if (!t || !(await spaces.told(me)).some(x => N(x.id) === N(t.id) && x.opens !== false)) throw new Say(Sx('SayKeepItToASpaceYouAreIn', "Keep it to {a space} you are in"));
    return N(t.id);
  }
  const ready = async () => { const k = await known(); if (!k.app) throw new Say(Sx('SayKnowledgeIsNotSetUpOnThisMenchYet7hiq', "{Knowledge} is not set up on this {Mench} yet")); return k; };
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  // In a test on a developer's own machine (MENCH_DEV, never on the host), KNOWLEDGE_STAND_IN names a stand-in for one
  // address, as AI_BASE_ENDPOINTS does for an AI service: "https://pages.standin.dev=http://127.0.0.1:4031".
  const standIn = process.env.MENCH_DEV === '1' && !process.env.RENDER ? String(process.env.KNOWLEDGE_STAND_IN || '').split('=') : [];
  const ask = (url, o) => standIn.length !== 2 || !String(url).startsWith(standIn[0]) ? outbound.call(url, o) : new Promise(done => {
    require('http').get(standIn[1] + String(url).slice(standIn[0].length), res => { const parts = []; res.on('data', x => parts.push(x)); res.on('end', () => done({ status: res.statusCode, headers: res.headers, text: Buffer.concat(parts).toString('utf8') })); }).on('error', () => done({ status: 0 })); });
  const asked = often(() => MOST.hour);                                   // the addresses a member had read this hour

  // A member's documents: every intent of theirs that says where it came from, the newest first, each with its parts counted and the entity it is about
  async function docs(me, k, run = q) {
    const rows = await mench.intents(run, { entity_creator: me.id, if: `EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = :app AND l.entity_type = :mention AND ${DOCUMENT('l.value')} AND l.entity_out IS NULL AND l.intent_out IS NULL)`, given: { app: k.app, mention: MENTION, ext: NEXT, limits: LIMITS } }, `p.id, p.hashtag, p.body, (SELECT m.value FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_in = :app AND m.entity_out IS NULL AND m.intent_out IS NULL ORDER BY m.id DESC LIMIT 1) AS source, (SELECT m.entity_in FROM mench.active_links m WHERE m.intent_in = p.id AND m.entity_type = :mention AND m.entity_in <> :app AND m.entity_out IS NULL AND m.intent_out IS NULL AND coalesce(m.value, '') = '' ORDER BY m.id LIMIT 1) AS about, (SELECT count(*)::int FROM mench.active_links n WHERE n.intent_in = p.id AND n.entity_type = :ext AND n.intent_out IS NOT NULL AND n.entity_in IS NULL AND n.entity_out IS NULL) AS parts, (SELECT coalesce(sum(length(b.body)), 0)::int FROM mench.active_links n JOIN mench.active_intents b ON b.id = n.intent_out WHERE n.intent_in = p.id AND n.entity_type = :ext AND n.entity_in IS NULL AND n.entity_out IS NULL) AS chars, (SELECT x.entity_in FROM mench.active_links x WHERE x.intent_in = p.id AND x.entity_type = ANY(:limits::bigint[]) AND x.entity_in IS NOT NULL AND x.intent_out IS NULL ORDER BY x.id LIMIT 1) AS only`, 'p.id DESC', MOST.docs);
    return rows.map(r => ({ id: N(r.id), intent: r.hashtag, title: oneLine(lib.tidy(String(r.body || '')).split('\n')[0].replace(/⁠/g, ''), MOST.title), parts: N(r.parts), chars: N(r.chars) || String(r.body || '').length, only: N(r.only) || 0, about: N(r.about) || 0, source: sourceRead(r.source) }));
  }
  async function page(site, me, { of = '' } = {}) {      // of: the entity whose Context this was opened from
    mayUse(me);
    const k = await known(), [app] = k.app ? await mench.entities(q, { id: k.app }, `handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about, coalesce(cover, '') AS cover`) : [];
    const on = !!k.app, list = on ? await docs(me, k) : [], used = context ? await context.usedOf(list.map(d => d.id)).catch(() => new Map()) : new Map();
    const kept = new Map(); for (const r of on ? await repos.roots(k, { me }) : []) kept.set(r.id, { ...await repos.said(r), name: r.name });
    const at = context ? new Map((await context.readEntities([...new Set(list.map(d => d.about).filter(Boolean))], N(me.id))).map(u => [u.id, u.handle])) : new Map(), open = (await spaces.told(me).catch(() => [])).filter(t => t.opens !== false), nameOf = id => (open.find(t => N(t.id) === id) || {}).name || '';
    return { ok: true, app: app || { handle: BORN.app, name: BORN.app, about: '', cover: '' }, most: { parts: MOST.parts, each: MOST.each, file: reader.MOST.file, address: MOST.address }, abouts: await about.list(me, of),
      // the repositories of the member's own connections, and the spaces a document can be kept to
      repositories: (on ? await repos.things(me).catch(() => []) : []).map(t => ({ handle: t.handle, name: t.full, service: t.conn.service, open: t.open, whole: !!t.D.whole || undefined })), spaces: open.map(t => ({ handle: t.handle, name: t.name })),
      docs: list.map(d => { const r = kept.get(d.id), chars = r ? r.chars : d.chars; return { intent: d.intent, title: d.title, parts: r ? r.parts : d.parts, files: r ? r.files : 0, step: r ? r.step : null, chars, tokens: Math.ceil(chars / 4), alone: d.only === N(me.id), about: at.get(d.about) || '', space: d.only && d.only !== N(me.id) ? nameOf(d.only) || '…' : '', told: used.get(d.id) || 0,
        source: r ? { kind: 'kept', name: r.name } : d.source ? { kind: d.source.kind === 'w' ? 'web' : 'file', name: d.source.name.replace(/%40/g, '@') } : null }; }) };
  }
  const count = async me => { if (!me || me.viaKey) return 0; const k = await known(); if (!k.app) return 0;
    return N((await mench.intents(q, { entity_creator: me.id, if: `EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = :app AND l.entity_type = :mention AND ${DOCUMENT('l.value')} AND l.entity_out IS NULL AND l.intent_out IS NULL)`, given: { app: k.app, mention: MENTION } }, 'count(*)::int AS n'))[0].n); };

  // A page at a web address, read: { url, title, parts, chars, over }. Each step it is sent on to is checked as the first was
  async function fetched(me, typed) {
    let at = addressOf(typed); if (!at) throw new Say(Sx('SayThatIsNotAWebAddressThisReadsItBeginsWithHtt755a', "That is not a web address this reads: it begins with https://"));
    if (!asked(me.id)) throw new Say(Sx('SayThatIsAddressesInAnHourTryAgainLater58vk', "That is {} addresses in an hour. Try again later", MOST.hour));
    for (let hop = 0; hop <= MOST.hops; hop++) {
      const r = await ask(at, { raw: true, whole: true, most: MOST.page, ms: 12000, headers: { accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,text/markdown;q=0.9,*/*;q=0.5' } });
      if (r.refused) throw new Say(Sx('SayThatIsNotAWebAddressThisReadsAPublicPageAtHt0hld', "That is not a web address this reads: a public page, at https://"));
      if (!r.status) throw new Say(Sx('SayThatPageDidNotAnswerOrItIsLargerThanMB4lf8', "That page did not answer, or it is larger than {} MB", Math.round(MOST.page / 1048576)));
      if ([301, 302, 303, 307, 308].includes(r.status)) { const to = String((r.headers || {}).location || ''); let next = null; try { next = addressOf(new URL(to, at).href); } catch (e) { /* no address to go on to */ } if (!to || !next) throw new Say(Sx('SayThatAddressSendsOnToOneThisDoesNotRead', "That address sends on to one this does not read")); at = next; continue; }
      if (r.status !== 200) throw new Say(Sx('SayThatPageAnsweredAndWasNotRead99q4', "That page answered {} and was not read", r.status));
      const type = String((r.headers || {})['content-type'] || '').toLowerCase(), text = String(r.text || '');
      if (/pdf|msword|officedocument|octet-stream|zip|image\/|video\/|audio\//.test(type) || text.startsWith('%PDF-')) throw new Say(Sx('SayThatAddressHoldsAFileNotAPageDownloadItAndAd2un8', "That address holds a file, not a page. Download it, and add the file"));
      const html = /html/.test(type) || /^\s*<(!doctype html|html)\b/i.test(text.slice(0, 400)), d = html ? reader.htmlDoc(text, lib.plain) : { title: '', text };
      const words = lib.tidy(d.text), u = new URL(at), title = d.title || decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || u.hostname).replace(/[-_]+/g, ' ').slice(0, MOST.title);
      if (words.replace(/\s+/g, '').length < 40) throw new Say(Sx('SayNoWordsCouldBeReadFromThatPageAPageThatDraws1l0f', "No words could be read from that page. A page that draws itself with scripts has none until a browser opens it"));
      const cut = reader.partsOf(words, lib);
      return { url: at, title, parts: cut.parts, chars: cut.parts.reduce((t, p) => t + p.length, 0), over: cut.over };
    }
    throw new Say(Sx('SayThatAddressSendsOnToAnotherTooManyTimes', "That address sends on to another too many times"));
  }
  const refusal = e => e && e.why === 'none' ? new Say(Sx('SayThereAreNoWordsToAdd', "There are no words to add")) : e && e.why === 'many' ? new Say(Sx('SayADocumentHoldsPartsAtTheMost0jfx', "A document holds {} parts at the most", MOST.parts)) : e && e.why === 'long' ? new Say(Sx('SayAPartIsLongerThanAPartHolds', "A part is longer than a part holds")) : e;
  const partName = (title, i) => Sx('SayPart499w', "{}, part {}", oneLine(title, 100), i + 1);
  const saidOf = (src, n) => src.kind === 'w' ? Sx('SayReadFromOnWithKnowledgeParts8r54', "Read from {} on {}, with {Knowledge}: {} parts.", src.name, new Date().toISOString().slice(0, 10), n) : Sx('SayFromTheFileWithKnowledgeParts8e2h', "From the file {}, with {Knowledge}: {} parts.", src.name, n);

  /* A text as a document, within one change: its parts as intents, then the intent that leads to them. What is kept to somebody is never written in the open by mistake: the whole
     change is taken back. Distill keeps what it was given this way too (`app`, `value`: whose it is, and where it came from): { id, intent, parts, interactions } */
  async function written(run, site, me, { only, title, about: of = 0, app, value, parts, said }) {
    const ids = [], by = { site: { id: N(site.id) }, me: { id: me.id, admin: false } }; let interactions = 0;
    for (let i = 0; i < parts.length; i++) { const res = await pub.writeOne(run, { ...by, text: partText(only, partName(title, i), parts[i]) });
      if (only && !res.limited) throw new Error('A part of a document was not limited to its member'); ids.push(res.id); interactions += res.interactions; }
    const res = await pub.writeOne(run, { ...by, text: rootText({ only, title, about: of, app, value, leads: ids, said }) });
    if (only && !res.limited) throw new Error('A document was not limited to its member');
    return { id: N(res.id), intent: res.hashtag, parts: ids.length, interactions: interactions + res.interactions };
  }
  // words as the parts of a document, at most as many as one holds; and a document of a member's taken off with its parts: how many interactions
  const cut = text => reader.partsOf(lib.tidy(text), lib).parts;
  async function dropped(site, me, id) {
    let interactions = 0; const own = { id: me.id, admin: false };
    for (const p of await mench.intents(q, { entity_creator: me.id, body: mench.SOME, if: '(p.id = :id OR p.id IN (SELECT n.intent_out FROM mench.active_links n WHERE n.intent_in = :id AND n.entity_type = :ext AND n.entity_in IS NULL AND n.entity_out IS NULL))', given: { id: N(id), ext: NEXT } }, 'p.id, p.hashtag', 'p.id = :id, p.id'))
      interactions += (await manage.removeIntent(site, own, String(p.id), { confirm: '#' + p.hashtag })).interactions;
    return interactions;
  }

  // Add a document: its parts as intents, then the intent that leads to them. body: { title, parts, alone, file: { name } | url }
  async function add(site, me, body) {
    mayUse(me);
    const k = await ready(), title = oneLine(body.title, MOST.title), only = await onlyFor(me, body), of = await about.id(me, body.about);
    let parts; try { parts = partsFrom(body.parts); } catch (e) { throw refusal(e); }
    if (!title) throw new Say(Sx('SayGiveTheDocumentAName', "Give the document a name"));
    const url = body.url ? addressOf(body.url) : null, name = url || oneLine((body.file || {}).name, MOST.name);
    if (body.url && !url) throw new Say(Sx('SayThatIsNotAWebAddressThisReadsItBeginsWithHtt755a', "That is not a web address this reads: it begins with https://"));
    if (!name) throw new Say(Sx('SaySayWhichFileOrAddressItCameFrom', "Say which file or address it came from"));
    const mark = markOf(parts), value = sourceValue(url ? 'w' : 'f', mark, name), src = sourceRead(value);
    const done = await write(async run => {
      const same = (await docs(me, k, run)).find(d => d.source && d.source.mark === mark);
      if (same) throw new Say(Sx('SayThoseWordsAreInYourKnowledgeAlreadyAs815p', "Those words are in your knowledge already, as #{}", same.intent));
      const { id, ...at } = await written(run, site, me, { only, title, about: of, app: k.app, value, parts, said: saidOf(src, parts.length) });
      return at;
    });
    log('member ' + me.id + ' added a document from ' + (url ? 'a web address' : 'a file') + ': ' + done.parts + ' parts, ' + (only ? 'limited' : 'open'));
    return { ok: true, ...done };
  }
  // one of the member's own documents that this app added, by its hashtag: with its parts in their order
  async function mine(me, k, tag, run = q) {
    const d = (await docs(me, k, run)).find(x => String(x.intent).toLowerCase() === String(tag || '').replace(/^#/, '').toLowerCase());
    if (!d || !d.source) throw new Say(Sx('SayThatIsNotADocumentYouAddedHere', "That is not a document you added here"));
    d.leads = await mench.links(run, { with: { p: 'intent_out' }, intent_in: d.id, entity_type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE, 'p.entity_creator': me.id }, 'p.id, p.hashtag, p.body', 'l.num NULLS LAST, l.id');
    return d;
  }
  // a repository of the member's, by its intent's hashtag, or null
  const repoOf = async (me, k, tag) => (await repos.roots(k, { me })).find(r => r.hashtag.toLowerCase() === String(tag || '').replace(/^#/, '').toLowerCase()) || null;
  // Read a page again: a part whose words stand is left as it is, one that changed is rewritten in place (its #hashtag stays), what is new is added, what is gone removed
  async function refresh(site, me, body) {
    mayUse(me);
    const k = await ready(), root = await repoOf(me, k, body.intent);
    if (root) { await repos.look(site, k, root); const s = repos.stand.get(root.id) || {}; if (s.why) throw new Say(s.why); return { ok: true, looked: true }; }      // a repository asked now, before its turn
    const d = await mine(me, k, body.intent);
    if (d.source.kind !== 'w') throw new Say(Sx('SayOnlyAPageFromAWebAddressIsReadAgainAddTheFil5jey', "Only a page from a web address is read again. Add the file again when it has changed"));
    const got = await fetched(me, d.source.name.replace(/%40/g, '@')), mark = markOf(got.parts);
    if (mark === d.source.mark) return { ok: true, same: true, intent: d.intent, parts: d.parts };
    const gone = [];
    const done = await write(async run => {
      const now = await mine(me, k, d.intent, run), ids = []; let changed = 0, added = 0;
      for (let i = 0; i < got.parts.length; i++) {
        const text = partText(d.only, partName(d.title, i), got.parts[i]), old = now.leads[i];
        if (old && pub.clean(String(old.body || '')) === pub.clean(text)) { ids.push(N(old.id)); continue; }
        const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, text, edit: old ? N(old.id) : undefined });
        if (d.only && !res.limited) throw new Error('A part of a document was not limited to its member');
        ids.push(res.id); if (old) changed++; else added++;
      }
      for (const old of now.leads.slice(got.parts.length)) gone.push(old);
      const value = sourceValue('w', mark, got.url);
      const res = await pub.writeOne(run, { site: { id: N(site.id) }, me: { id: me.id, admin: false }, edit: now.id, text: rootText({ only: d.only, title: d.title, about: d.about, app: k.app, value, leads: ids, said: saidOf(sourceRead(value), ids.length) }) });
      if (d.only && !res.limited) throw new Error('A document was not limited to its member');
      return { intent: res.hashtag, parts: ids.length, changed, added };
    });
    for (const old of gone) await manage.removeIntent(site, { id: me.id, admin: false }, String(old.id), { confirm: '#' + old.hashtag }).catch(e => log('a part that is gone from its page was not removed: ' + e.message));
    log('member ' + me.id + ' had a page read again: ' + done.changed + ' parts changed, ' + done.added + ' added, ' + gone.length + ' removed');
    return { ok: true, same: false, ...done, removed: gone.length };
  }
  // Remove a document this app added: asked once more, then every part and the document itself
  async function remove(site, me, body) {
    mayUse(me);
    const k = await ready(), root = await repoOf(me, k, body.intent);
    if (root) { if (body.confirmed !== true) return { ok: false, ask: Sx('SayRemoveAndItsDocumentsYourAIModelsAreToldNone1sa5', "Remove {} and its documents? Your {AI models} are told none of it after that, and it is followed no longer. Nothing is touched where they were read from.", root.title) }; await repos.remove(site, k, root); return { ok: true, removed: true }; }
    const d = await mine(me, k, body.intent);
    if (body.confirmed !== true) return { ok: false, ask: Sx('SayRemoveAndItsPartsYourAIModelsAreToldNoneOfIt6w99', "Remove {} and its {} parts? Your {AI models} are told none of it after that. This cannot be taken back.", d.title, d.leads.length) };
    const interactions = await dropped(site, me, d.id);
    log('member ' + me.id + ' removed a document of ' + d.leads.length + ' parts');
    return { ok: true, removed: true, parts: d.leads.length, interactions };
  }
  const said = async work => { try { return await work(); } catch (e) { throw e && e.kind && !(e instanceof Say) ? new Say(e.message) : e; } };      // what a connection's app answers, as something to tell the member
  async function act(site, me, body) {
    mayUse(me); body = body && typeof body === 'object' ? body : {};
    if (body.do === 'read') { await ready(); const got = await fetched(me, body.url); return { ok: true, ...got, sample: got.parts[0].slice(0, MOST.sample) }; }
    if (body.do === 'holds') { await ready(); if (!asked(me.id)) throw new Say(Sx('SayThatIsAddressesInAnHourTryAgainLater58vk', "That is {} addresses in an hour. Try again later", MOST.hour)); const h = await said(() => repos.holds(me, body.repository)); return { ok: true, repository: h.t.handle, name: h.name, open: h.open, whole: h.whole, service: h.service, folders: h.folders, cut: h.cut }; }
    if (body.do === 'follow') { await ready(); return said(async () => repos.add(site, me, body, await onlyFor(me, body), await about.id(me, body.about))); }
    if (body.do === 'add') return add(site, me, body);
    if (body.do === 'refresh') return refresh(site, me, body);
    if (body.do === 'remove') return remove(site, me, body);
    throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
  }
  return { page, count, act, add, refresh, remove, fetched, docs, written, cut, dropped, follow: site => repos.follow(site), MOST };
};
Object.assign(module.exports, { BORN, MOST, markOf, sourceValue, sourceRead, partsFrom, partText, rootText, addressOf });
