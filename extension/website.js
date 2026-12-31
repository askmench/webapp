// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: a whole website, read page after page in a tab of its own. What Mench is, in full: https://mench.com/about
//
//   its pages   as the site itself lists them, by section (pages.js). Its reader ticks what to read, and is told first what that comes to on their own key
//   reading     one page after another, some seconds apart, each asked for as anybody would, without a sign-in: so nothing here is of a page only they can open.
//               A site that asks programs to stay away is left alone, and one that asks AI models to is read without one
//   how far     on Mench (apps/7722704.sites.js), where only they can open it: closed, it goes on from the same page the next time, on any computer of theirs
//   kept        what was found and is not on Mench yet, in this browser
//   put         nothing is on Mench until they say so: all of it at once, or page by page in the panel of Snap (snap.js, ?kept=)
//   again       the same pages once more, at a press, or where Mench found new ones meanwhile. What their words come to says which are new or changed, which is free; those are read at a press
import { api, server, account, esc, avatar, leads } from './shared.js';
import { extract, analyze, canonical, byWords } from './read.js';
import { belong } from './websites.js';
import { fetched, inside } from './ask.js';
import { pagesOf, sections, newest } from './pages.js';
import { looked, found, toLook, toRead, toPut, shown, isNew, wanted, unsure } from './kept.js';
import { Tx, Hx, Nx, ready } from './words.js';

const $ = id => document.getElementById(id), main = $('main'), side = $('side'), foot = $('foot'), box = chrome.storage.local, given = new URLSearchParams(location.search).get('at'); let start = '';      // start: the page its reader came from, as it is kept (once it is known which words of an address say nothing: ready())
const hostOf = a => { try { return new URL(a).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; } }, host = hostOf(given), KEY = 'site:' + host;
const dayOf = at => new Date(at - new Date(at).getTimezoneOffset() * 60000).toISOString().slice(0, 10), today = () => dayOf(Date.now()), daysSince = d => (d ? (Date.parse(today()) - Date.parse(d)) / 86400000 : 0);
// a short mark of a text: the same words, the same mark (cyrb53)
const markOf = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const keptAt = u => 'kept:' + host + ':' + markOf(u), snap = async (what, body) => { for (let n = 0; ; n++) try { return await api('/api/ext/snap', { method: 'POST', body: { do: what, ...body } }); } catch (e) { if (e.status !== 429 || n > 5) throw e; await pause(((e.data && e.data.wait) || 30) * 1000 + 400); } };      // (asked faster than Mench answers one browser: a little later)
const flat = s => String(s || '').toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

let me = null, base = '', look = null, list = null, view = 'pages', open = '', menu = false, running = false, W = null, now = {};
// W, what is kept of this website: { root, name, icon, from, cut, wait, ai, secs: [{ key, name, n, daily, years, some, on }], mode, who, weekly, going, looked, cost: [pages, US$], last: the latest ideas,
//   at: the intent on Mench that says all but what was found ('' until it is begun), due: what was chosen and Mench was not told yet, tops: by who reads them, the intent the ideas stand under,
//   work: [{ u, s: its section, day, st, t, d, h: the mark of its words, r: the day it was read, n: ideas to put, c: to choose, e: new names, g: gone from it, again, told: how Mench has it, far: read in another browser }] }
//   st   '' waits, 'read' looked over next, 'put' on Mench, 'had' was there before, 'left' left out; the others were not read: 'bare', 'shut', 'gone', 'asked', 'else', 'twin'
const fresh = () => ({ root: '', name: '', icon: '', from: 'list', cut: false, wait: 0, ai: true, secs: [], mode: '', who: '', weekly: false, going: false, looked: '', cost: [0, 0], at: '', due: {}, tops: {}, last: [], work: [] });
const save = async () => { try { if (!(await account())) return; const { websites = [] } = await box.get('websites'); await box.set({ [KEY]: W, ...(websites.includes(KEY) ? {} : { websites: [...websites, KEY] }) }); later(); } catch (e) { now.error = e.message; } }, record = async w => { const k = keptAt(w.u); return (await box.get(k))[k] || null; }, keep = (w, S) => box.set({ [keptAt(w.u)]: S });
// What is on Mench is kept there: here only what is needed to see that a page changed, once Undo has had its time. A browser gives an extension 10 MB, and the vault is in them too
const ROOM = 8e6, room = async () => (await box.getBytesInUse(null)) < ROOM;
async function thin(after) {
  for (const w of W.work) if (w.st === 'left' && !after) await box.remove(keptAt(w.u)); else if (w.st === 'put' || w.st === 'had') { const S = await record(w); if (S && S.look && !(S.done && Date.now() - S.done.when < after)) await keep(w, { page: (({ title, website, host: h, url, favicon, known }) => ({ title, website, host: h, url, favicon, known }))(S.page), open: 'open', done: S.done ? { ...S.done, undo: '' } : null, was: S.was, seen: w.r }); }
}

/* ---------- how far it is, on Mench ---------- */
// How a page stands, as Mench is told it: what is on Mench, looked over next, left out, without words or as another one; for the rest it is enough that it was not read
const stands = w => [w.st === 'had' ? 'put' : /^(shut|asked|else)$/.test(w.st) ? 'gone' : w.st, w.r || '', w.h || ''].join(' '), untold = () => W.work.filter(w => w.st && w.told !== stands(w));
let line = Promise.resolve(), timer = 0, last$ = 0;
// Mench is told what stands here otherwise than it has it, one thing after the other. What cannot be said now is said the next time
const tell = (begin = false) => (line = line.catch(() => {}).then(async () => {
  clearTimeout(timer); timer = 0; last$ = Date.now(); if (!W.at && !begin) return;
  do {
    const { fresh: news, ...set } = W.due, some = untold().slice(0, 200), sent = some.map(stands), r = await snap('keep', { url: W.root, set, picked: W.work.length, fresh: news, pages: some.map((w, i) => [w.u, ...sent[i].split(' ')]), ...(begin ? { begin, name: W.name } : {}) });
    if (!r.at) { gone$(); now = { error: Tx('SayThisWasTakenAwayOnMenchStartAgainToReadItAne6pio', "This was taken away on {Mench}. Start again to read it anew.") }; return draw(); }
    W.at = r.at; some.forEach((w, i) => { w.told = sent[i]; }); for (const [k, v] of Object.entries({ ...set, fresh: news })) if (W.due[k] === v) delete W.due[k]; begin = false;
  } while (untold().length);
  await box.set({ [KEY]: W });
}));
const later = () => { if (W.at && !timer && (untold().length || Object.keys(W.due).length)) timer = setTimeout(() => tell().catch(() => {}), Math.max(1200, last$ + (running || (now.put && !now.put.over) ? 20000 : 0) - Date.now())); }, choose = set => { Object.assign(W.due, set); save(); };
// The intent was taken away on Mench: what is found here and not put yet stays, and nothing else
const gone$ = () => { W = { ...fresh(), root: W.root, name: W.name, icon: W.icon, secs: W.secs, mode: W.mode, who: W.who, work: W.work.filter(w => w.st === 'read' && !w.far).map(({ told, ...w }) => w) }; };
// What Mench has of it goes before what this browser remembers, but for what it was not told yet. Gives how many of the pages they picked are not read yet
function meet(R) {
  if (!R.at) { if (W.at) gone$(); return 0; } if (W.at && W.at !== R.at) for (const w of W.work) delete w.told;
  const own = W.due, anew = !W.at, on = new Set(R.sections), by = new Map(W.work.map(w => [w.u, w])); Object.assign(W, { at: R.at, name: W.name || R.name, tops: R.tops, looked: R.looked ? dayOf(Date.parse(R.looked)) : '' });
  if (own.ai === undefined) W.mode = R.ai ? 'ai' : 'free'; if (own.who === undefined && R.who) W.who = R.who; if (own.weekly === undefined) W.weekly = R.weekly;
  if (own.sections === undefined) W.secs = [...W.secs.map(s => ({ ...s, on: on.has(s.key) })), ...R.sections.filter(k => !W.secs.some(s => s.key === k)).map(key => ({ key, on: true, name: '', n: 0, some: [] }))];
  for (const [u, st, r, h] of R.pages) {
    let w = by.get(u); if (w && (w.st ? w.told !== stands(w) : w.again)) continue; if (w && w.told === [st, r, h].join(' ')) continue;
    if (!w) W.work.push(w = { u, s: '', day: '' }); Object.assign(w, { st, r, h, far: true }); w.told = stands(w);      // (what was found on it is in the browser that read it)
  }
  return anew ? R.left : 0;
}

/* ---------- asking a site ---------- */
const clock = new Worker('tick.js'), waits = new Map(); let no = 0; clock.onmessage = e => { const f = waits.get(e.data); waits.delete(e.data); if (f) f(); };
const pause = ms => new Promise(f => { waits.set(++no, f); clock.postMessage({ id: no, ms }); });
let last = 0; const turn = async () => { const gap = Math.max(look ? look.site.gap : 4, Math.min(W.wait || 0, 120)) * 1000, left = last + gap - Date.now(); if (left > 0) await pause(left); last = Date.now(); };

/* ---------- which pages ---------- */
const secOf = k => W.secs.find(s => s.key === k) || { name: '' }, nameOf = s => s.name || (s.key === ' ' ? Tx('SayOtherPages', "Other pages") : Tx('SayMainPages', "Main pages"));
const waiting = () => W.work.filter(w => !w.st), READ = /^(read|put|had|left|bare|shut|gone|asked|else|twin)$/, inHand = () => W.work.filter(w => w.st === 'read' && !w.far), away = () => W.work.filter(w => w.st === 'read' && w.far);
async function listed() {
  list = await pagesOf(W.root || start, fetched); Object.assign(W, { root: list.root, from: list.from, cut: list.cut, wait: list.wait, ai: list.ai }); if (list.shut) return;
  const on = new Set(W.secs.filter(s => s.on).map(s => s.key)), first = !W.secs.length, secs = sections(list.pages); list.of = new Map(secs.map(s => [s.key, s.pages]));
  const at = new Map(secs.flatMap(s => s.pages.map(p => [p.at, s.key]))); for (const w of W.work) if (w.far && at.has(w.u)) w.s = at.get(w.u);
  W.secs = secs.map(({ pages, ...s }) => ({ ...s, n: pages.length, on: first ? pages.length > 1 && s.key.trim() !== '' && pages.some(p => p.at === start) : on.has(s.key) }));
}
// what is read next: the newest pages of what is ticked, so many at a time
function plan(most = look ? look.site.most : 200) {
  if (!list || !list.of) return; const had = new Set(); W.work = W.work.filter(w => (w.st || w.again) && !had.has(w.u) && had.add(w.u)); let n = waiting().length;
  for (const s of W.secs.filter(x => x.on)) for (const p of newest(list.of.get(s.key) || [])) { if (n >= most) break; if (!had.has(p.at)) { had.add(p.at); W.work.push({ u: p.at, s: s.key, day: p.day, st: '' }); n++; } }
}
const cents = x => (x < .0095 ? x.toPrecision(1) : x.toFixed(2)), each = () => (W.cost[0] > 2 ? W.cost[1] / W.cost[0] : (look && look.model && look.model.cost) || 0), withAI = () => W.mode === 'ai' && W.ai && look && look.model;

/* ---------- reading them ---------- */
const AT = 'kept:' + host + ':at';
async function readOne(w, free) {
  await turn(); let r; for (let n = 0; ; n++) { r = await fetched(w.u); if (r.status !== 429 && r.status !== 503) break; if (n >= Nx('TimesABusyWebsiteIsAskedAgain')) throw new Error(Tx('SayTheWebsiteAsksForABreakGoOnALittleLater2vco', "The website asks for a break. Go on a little later")); await pause(30000 * (n + 1)); }
  const set = st => { w.st = st; w.r = today(); delete w.again; }; if (r.status === 401 || r.status === 403) return set('shut'); if (r.status < 200 || r.status > 299) return set('gone'); if (hostOf(r.url) !== hostOf(W.root)) return set('else'); if (r.type && !/html|xml/i.test(r.type)) return set('bare');
  // (a page can be made to keep a browser at work without an end. The one it was reading when it stopped is read once more, and then no more)
  const { [AT]: had } = await box.get(AT), n = had && had.u === w.u ? had.n + 1 : 1; if (n > 2) { await box.remove(AT); return set('bare'); } await box.set({ [AT]: { u: w.u, n } }); const got = extract({ html: r.text, url: r.url }, byWords()); await box.remove(AT); if (got.hidden) return set('asked'); const p = { ...analyze(got), from: w.u, favicon: W.icon }, h = markOf(flat(p.text)); w.t = p.title; w.d = p.day; if (p.text.length < 200) return set('bare');
  if (w.h === h) { set(w.was || w.st || 'read'); return 'same'; } if (W.work.some(x => x !== w && x.h === h && x.st && x.st !== 'twin')) return set('twin'); if (free) { w.was = w.st; w.st = ''; w.again = true; return 'changed'; }
  const old = await record(w), S = { page: p, open: 'open', look: null, names: [], ideas: [], mode: 'free', who: '', found: null, done: null }; looked(S, await snap('look', toLook(S))); look = S.look;
  if (withAI() && (w.again || !S.look.kept.length)) { found(S, await snap('read', toRead(S))); W.cost = [W.cost[0] + 1, W.cost[1] + (S.found.cost || 0)]; }
  S.mode = withAI() ? 'ai' : 'free'; const text = flat(p.text), was = ((old && old.was) || []); S.gone = was.filter(x => x.q && !text.includes(flat(x.q).slice(0, 60))); S.was = was.filter(x => !S.gone.includes(x)); S.seen = w.r || ''; if (!S.gone.length) delete S.gone;
  S.page = { ...p, size: p.text.length, text: '', blocks: undefined }; w.h = h; const kept = !S.ideas.length && !S.gone && S.look.kept.length; set(kept ? 'had' : 'read'); tally(w, S); await keep(w, S); delete w.far;
  W.last = [...shown(S).filter(x => isNew(S, x)).map(x => ({ t: x.t, m: [x.kind && x.kind.name, x.by].filter(Boolean).join(' · '), s: w.s })), ...W.last].slice(0, 3);
}
const tally = (w, S) => { w.n = shown(S).filter(x => isNew(S, x)).length; w.c = unsure(S).length; w.e = wanted(S).map(n => n.name.toLowerCase()); w.g = (S.gone || []).length; };
async function run() {
  if (running) return; running = true; now.error = ''; let since = 0;
  let trouble = null;
  while (W.going) {
    const w = waiting()[0]; if (!w) { W.going = false; W.looked = today(); W.due.fresh = 0; break; } now.on = w; draw();
    try { if (!(await room())) { await thin(0); if (!(await room())) { trouble = w; throw new Error(Tx('SayThisBrowserKeepsNoMoreOfItPutWhatIsReadOnMen7dqc', "This browser keeps no more of it. Put what is read on {Mench} or leave it out, then go on")); } } await readOne(w); trouble = null; } catch (e) { if (!W.going) break; if (trouble !== w) { trouble = w; await pause(8000); continue; } now.error = e.message; W.going = false; }      // (once more, then its reader is told)
    if (W.work.length < 500 || ++since % 5 === 0) await save();
  }
  now.on = null; running = false; await save(); tell().catch(() => {}); draw();
}
// The same pages once more, without an AI: those whose words are other words now wait to be read, and so do those that came since
async function again() {
  if (running) return; running = true; now = { again: { n: 0, of: 0 } }; draw();
  try {
    await listed(); if (list.shut) throw new Error(leftAlone()); const days = new Map(list.pages.map(p => [p.at, p.day])), due = W.work.filter(w => /^(read|put|had|bare|left)$/.test(w.st) && secOf(w.s).on && !(days.get(w.u) && w.r && days.get(w.u) < w.r)); now.again.of = due.length; W.going = true;
    for (const w of due) { if (!W.going) break; now.again.n++; draw(); await readOne(w, true).catch(() => {}); }
    plan(); W.looked = today(); const n = waiting(); W.due.fresh = n.length; now = { told: n.length ? (n.length === 1 ? Tx('Say1PageIsNewOrChanged6zkd', "1 page is new or changed") : Tx('SayPagesAreNewOrChanged2ywo', "{} pages are new or changed", n.length)) : Tx('SayNothingIsNew', "Nothing is new") };
  } catch (e) { now = { error: e.message }; }
  W.going = false; running = false; await save(); tell().catch(() => {}); draw();
}

/* ---------- on Mench ---------- */
// what the website says, under one intent with a branch for each section, so that whoever follows its reader meets one intent and not hundreds. Which intents those are Mench knows
async function gather(done) {
  const parts = new Map(); for (const [w, S] of done) if (S.done.at.length) { if (!parts.has(w.s)) parts.set(w.s, { key: w.s, name: nameOf(secOf(w.s)), ideas: [] }); parts.get(w.s).ideas.push(...S.done.at); }
  if (!parts.size) return ''; const r = await snap('gather', { url: W.root, website: W.name, who: W.who === 'all' || W.who === 'me' ? W.who : '@' + W.who, parts: [...parts.values()] }); W.tops[W.who] = r.at; return r.undo;
}
const toGo = () => inHand().filter(w => !w.c), chooses = () => inHand().filter(w => w.c);
async function putAll() {
  const all = toGo(); now = { put: { n: 0, of: all.length, ideas: 0, pages: 0, undo: [], tops: { ...W.tops } } }; const P = now.put, done = []; draw();
  for (const w of all) {
    P.n++; draw(); try {
      const S = await record(w); if (!S) { w.st = 'left'; continue; } S.who = W.who || S.who;
      const r = await snap('put', toPut(S)); await put(w, S, r); done.push([w, S]); P.undo.push(w); P.pages++; P.ideas += r.fresh.length + r.joined.length;
    } catch (e) { now.error = e.message; break; }
    await save();
  }
  if (done.length) try { P.gathered = await gather(done); } catch (e) { now.error = now.error || e.message; }
  P.over = true; side.innerHTML = ''; await save(); tell().catch(() => {}); draw();
}
async function put(w, S, r) { const on = shown(S).filter(x => x.on); S.done = { ...r, when: Date.now() }; S.was = [...(S.was || []), ...on.map((x, i) => ({ t: x.t, q: x.q, at: r.at[i] }))]; w.st = 'put'; await keep(w, S); }
async function undoAll() {
  const P = now.put, back = [...P.undo].reverse(); Object.assign(P, { back: true, over: false, n: 0, of: back.length });
  if (P.gathered) try { await snap('undo', { undo: P.gathered }); W.tops = P.tops; } catch (e) { now.error = e.message; }
  for (const w of back) { P.n++; draw(); try { const S = await record(w); await snap('undo', { undo: S.done.undo }); S.was = S.was.slice(0, -S.done.at.length || undefined); S.done = null; w.st = 'read'; await keep(w, S); } catch (e) { now.error = e.message; } }
  now = { error: now.error }; side.innerHTML = ''; await save(); tell().catch(() => {}); draw();
}

/* ---------- drawing it ---------- */
const I = { yes: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>', down: '<path d="M6 9.5l6 6 6-6"/>', back: '<path d="M15 5l-7 7 7 7"/>' }, icon = n => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>';
const leftAlone = () => (list && list.shut === 'asked' ? Tx('SayThisWebsiteAsksProgramsToLeaveItAloneSoItIsN46gb', "This website asks programs to leave it alone, so it is not read page by page. A page you are on can still be snapped") : Tx('SayThisWebsiteDoesNotAnswerNowTryAgainALittleLa20k1', "This website does not answer now. Try again a little later"));
const count = (n, one, many) => (n === 1 ? one : many(n)), pagesSaid = n => (n === 1 ? Tx('Say1Page5ro1', "1 page") : Tx('SayPages1zxe', "{} pages", n.toLocaleString())), ideasSaid = n => (n === 1 ? Tx('Say1Idea1jqj', "1 idea") : Tx('SayIdeas3tcp', "{} ideas", n));
const face = size => avatar({ name: W.name || host, cover: W.icon }, size);
function draw() { document.body.classList.toggle('over', view === 'over'); (view === 'over' ? over : pages)(); footer(); }
const tile = (n, name, y) => '<' + (y ? 'button data-do="over"' : 'div') + ' class="tile' + (y ? ' y' : '') + '"><b>' + n + '</b><span>' + name + '</span></' + (y ? 'button' : 'div') + '>';
function pages() {
  const of = k => W.work.filter(w => w.s === k), n = waiting().length, two = look && look.model && W.ai && !(list && list.shut);
  main.innerHTML = '<div class="sitehead">' + face(56) + '<div><h1>' + esc(W.name || host) + '</h1><p>' + (list && !list.shut ? esc(host) + ' · ' + esc(W.from === 'links' ? Tx('SayFromTheLinksOnItsFrontPage0r4y', "{}, from the {links} on its front page", pagesSaid(list.pages.length)) : W.cut ? Tx('SayTheFirstOfItsOwnList77um', "the first {} of its own list", pagesSaid(list.pages.length)) : Tx('SayFromTheSitesOwnList58de', "{}, from the {site}’s own list", pagesSaid(list.pages.length))) : esc(host)) + '</p></div>'
    + (two ? '<div class="two" role="group" aria-label="' + Hx('SayHowIdeasAreFound', "How ideas are found") + '"><button data-mode="ai" aria-pressed="' + (W.mode === 'ai') + '">' + Hx('SayWithMyAI9t82', "With my AI") + '</button><button data-mode="free" aria-pressed="' + (W.mode !== 'ai') + '">' + Hx('SayWithoutAI5am3', "Without AI") + '</button></div>' : '') + '</div>'
    + (now.wait ? '<p class="lead dim" style="margin-top:30px">' + Hx('SayAskingTheWebsiteForItsListOfPages6km1', "Asking the website for its list of pages…") + '</p>' : list && list.shut ? '<div class="empty" style="margin-top:30px"><b>' + (list.shut === 'asked' ? Hx('SayItAsksToBeLeftAlone', "It asks to be left alone") : Hx('SayItDoesNotAnswer', "It does not answer")) + '</b>' + esc(leftAlone()) + '</div>' : '<div class="scroll"><table class="parts"><thead><tr><th scope="col" style="width:7%">' + Hx('SayPick', "Pick") + '</th><th scope="col" style="width:36%">' + Hx('SaySection', "Section") + '</th><th scope="col" style="width:10%">' + Hx('SayPages', "Pages") + '</th><th scope="col" style="width:37%">' + Hx('SayReadSoFar', "Read so far") + '</th><th scope="col" style="width:10%">' + Hx('SayIdeas', "Ideas") + '</th></tr></thead><tbody>'
      + W.secs.map((s, i) => { const all = of(s.key), read = all.filter(w => w.st).length, on = now.on && now.on.s === s.key, ideas = all.reduce((t, w) => t + (w.n || 0), 0), says = s.daily ? Tx('SayChangesEveryDay', "Changes every day") : s.years ? Tx('SayTo22du', "{} to {}", s.years[0], s.years[1]) : s.some.map((x, k) => (k ? x[0].toLowerCase() + x.slice(1) : x)).join(', ');
        const far = !all.length ? '<span class="dim">' + (s.on ? Hx('SayTheNextOnesFirst', "The next ones first") : Hx('SayNotPicked', "Not picked")) + '</span>' : '<div class="gauge' + (read < all.length ? ' on' : '') + '" style="--w:' + Math.round(100 * read / all.length) + '%"><i></i><span' + (read || on ? '' : ' class="dim"') + '>' + (read === s.n ? Hx('SayAllRead', "All read") : read || on ? Hx('SayOfRead4q6z', "{} of {} read", read, all.length) : all.length < s.n ? Hx('SayTheNewest40dl', "The newest {}", all.length) : Hx('SayWaiting', "Waiting")) + '</span></div>';
        return '<tr><td><button class="tick" role="checkbox" aria-checked="' + !!s.on + '" data-sec="' + i + '" aria-label="' + esc(Tx('SayRead7lfq', "Read {}", nameOf(s))) + '"' + (now.again ? ' disabled' : '') + '>' + icon('yes') + '</button></td><th scope="row"><b>' + esc(nameOf(s)) + '</b>' + (says ? '<small>' + esc(says) + '</small>' : '') + '</th><td>' + s.n.toLocaleString() + '</td><td>' + far + '</td><td class="got">' + (ideas || '') + '</td></tr>'; }).join('') + '</tbody></table></div>'
      + '<p class="sum">' + (n ? '<b>' + esc(count(n, Tx('Say1PageToRead2lgv', "1 page to read"), x => Tx('SayPagesToRead05wv', "{} pages to read", x))) + '</b>' + (withAI() ? ', ' + Hx('SayAboutUSOnYourOwnKey5eww', "about US${} on your own key.", cents(each() * n)) + ' ' + Hx('SayWithoutAIItIsFreeAndOnlyThePagesAreKept61kh', "Without AI it is free, and only the pages are kept.") : '. ' + Hx('SayFreeThePagesAndTheirWebsiteAreKeptAndNoIdeas0mti', "Free: the pages and their website are kept, and no ideas.")) : W.work.length ? Hx('SayAllThatIsTickedIsReadTickMoreToReadMore99xi', "All that is ticked is read. Tick more to read more.") : Hx('SayTickWhatToRead1g18', "Tick what to read.")) + '</p><p>' + Hx('SayUpToPagesAtATimeASiteThatAsksNotToBeReadThis79zy', "Up to {} pages at a time. {A site} that asks not to be read this way is left alone.", look ? look.site.most : 200) + (look && look.model && !W.ai ? ' ' + Hx('SayThisOneAsksAIModelsNotToReadItSoYoursDoesNot0yc6', "This one asks {AI models} not to read it, so yours does not.") : '') + '</p>');
  const hand = inHand(), done = W.work.filter(w => w.st), names = new Set(hand.flatMap(w => w.e || [])), ideas = hand.reduce((t, w) => t + (w.n || 0), 0), pick = chooses().reduce((t, w) => t + w.c, 0), other = done.filter(w => /^(bare|shut|gone|asked|else)$/.test(w.st)).length, put$ = done.filter(w => w.st === 'put').length, far = away().length;
  side.innerHTML = list && list.shut ? '' : !done.length ? '<h2>' + Hx('SayHowItGoes', "How it goes") + '</h2><ol><li>' + Hx('SayYouTickWhatToRead42xc', "You tick what to read.") + '</li><li>' + Hx('SayThisTabReadsOnePageEveryFewSecondsAsAnyVisit86oa', "This tab reads one page every few seconds, as any visitor would, while you work in others.") + '</li><li>' + (withAI() ? Hx('SayYourAIFindsTheIdeasOfEachPageOnYourOwnKey7s7m', "Your AI finds the ideas of each page, on your own key.") : Hx('SayEachPageIsFoundWithItsWebsiteItsWriterAndIts8kmb', "Each page is found with its website, its writer and its day.")) + '</li><li>' + Hx('SayYouLookThemOverNothingThatWasFoundIsOnMenchU2brv', "You look them over. Nothing that was found is on {Mench} until you say so.") + '</li><li>' + Hx('SayHowFarYouAreIsKeptOnMenchWhereOnlyYouSeeItAn4lw2', "How far you are is kept on {Mench}, where only you see it. Any computer of yours goes on from there.") + '</li></ol>'
    : (hand.length || !(put$ || far) ? '<h2>' + Hx('SayNewSoFar', "New so far") + '</h2><div class="tiles">' + (withAI() || ideas ? tile(ideas, ideas === 1 ? Hx('SayIdea6ole', "idea") : Hx('SayIdeas3rh0', "ideas")) : tile(hand.length, hand.length === 1 ? Hx('SayPage0ynz', "page") : Hx('SayPages3umu', "pages"))) + tile(names.size, names.size === 1 ? Hx('SayEntity2f0c', "{entity}") : Hx('SayEntities08dt', "{entities}")) + tile(pick, Hx('SayToChoose7wun', "to choose"), pick > 0) + '</div>'
      + (W.last.length ? '<div class="head"><b>' + Hx('SayJustFound', "Just found") + '</b><span class="n">' + esc(nameOf(secOf(W.last[0].s))) + '</span></div><ul class="ideas">' + W.last.map(x => '<li class="idea"><div class="w"><span class="t">' + esc(x.t) + '</span><div class="m">' + esc(x.m) + '</div></div></li>').join('') + '</ul>' : '')
      + (hand.length ? '<button class="put" data-do="over">' + Hx('SayLookThemOver', "Look them over") + '</button><p>' + Hx('SayNothingThatWasFoundIsOnMenchUntilYouSaySo0r68', "Nothing that was found is on {Mench} until you say so.") + '</p>' : '') : '')
      + (put$ ? '<h2' + (hand.length ? ' style="margin-top:28px"' : '') + '>' + Hx('SayOnMench3uok', "On {Mench}") + '</h2><p class="lead dim">' + esc(count(put$, Tx('Say1PageOfThisWebsiteWithItsIdeas7d8a', "1 page of this website, with its ideas"), x => Tx('SayPagesOfThisWebsiteWithTheirIdeas1qnn', "{} pages of this website, with their ideas", x))) + '</p>' + (W.tops[W.who] ? '<button class="pillbtn line" data-do="see">' + Hx('SayOpenOnMench1ay8', "Open on {Mench}") + '</button>' : '') : '')
      + (other ? '<p class="dim small" style="margin-top:14px">' + esc(Tx('SayCouldNotBeReadNoWordsOnItASignInOrGone4bmu', "{} could not be read: no words on it, a sign-in, or gone", pagesSaid(other))) + '</p>' : '')
      + (far ? '<h2' + (hand.length || put$ ? ' style="margin-top:28px"' : '') + '>' + Hx('SayOnAnotherComputer', "On another computer") + '</h2><p class="lead dim">' + esc(count(far, Tx('Say1PageWaitsToBeLookedOverInTheBrowserThatRead9k13', "1 page waits to be looked over in the browser that read it"), x => Tx('SayPagesWaitToBeLookedOverInTheBrowserThatReadT5i8r', "{} pages wait to be looked over in the browser that read them", x))) + '</p><button class="pillbtn line" data-do="here">' + Hx('SayReadThemHereToo', "Read them here too") + '</button>' : '');
}
// page by page: what each would put on Mench, in the panel of Snap
let order = []; const looks = () => { const at = new Map(order.map((u, i) => [u, i])); return W.work.filter(w => /^(read|put|left)$/.test(w.st) && !w.far).sort((a, b) => (at.get(a.u) ?? 1e9) - (at.get(b.u) ?? 1e9)); };      // what waits first, as it stood when they began
function over() {
  const all = looks(), at = all.find(w => w.u === open) || chooses()[0] || inHand()[0] || all[0]; open = at ? at.u : '';
  main.innerHTML = '<p style="margin:0 0 14px"><button class="under" data-do="back">' + Hx('SayBackTo1isk', "Back to {}", esc(W.name || host)) + '</button></p><h1>' + Hx('SayLookThemOver', "Look them over") + '</h1><p class="lead">' + Hx('SayUntickWhatIsNotWorthKeepingChangeTheWordsOrL9b55', "Untick what is not worth keeping, change the words, or leave a page out.") + '</p><ul class="rows">' + all.map((w, i) => '<li' + (w.u === open ? ' aria-current="true"' : '') + (w.st === 'left' ? ' class="off"' : '') + '><button class="open" data-open="' + i + '"><b>' + esc(w.t || w.u) + '</b><span>' + esc([nameOf(secOf(w.s)), w.d].filter(Boolean).join(' · ')) + '</span></button>'
    + (w.st === 'put' ? '<span class="tag k">' + Hx('SayOnMench3uok', "On {Mench}") + '</span>' : w.c ? '<span class="tag">' + (w.c === 1 ? Hx('Say1ToChoose8ogx', "1 to choose") : Hx('SayToChoose7efs', "{} to choose", w.c)) + '</span>' : '') + '<span class="n">' + esc(w.n || !w.g ? (w.n ? ideasSaid(w.n) : Tx('SayThePage', "The page")) : Tx('SayGone6yhr', "{} gone", w.g)) + '</span>' + (w.st === 'put' ? '<span style="width:32px"></span>' : '<button class="gone" data-left="' + i + '" aria-label="' + esc(w.st === 'left' ? Tx('SayTakeInAgain7ehl', "Take {} in again", w.t || w.u) : Tx('SayLeaveOut4n0i', "Leave out {}", w.t || w.u)) + '">' + (w.st === 'left' ? icon('yes') : icon('no')) + '</button>') + '</li>').join('') + '</ul>';
  const src = at && 'snap.html?kept=' + encodeURIComponent(keptAt(at.u)) + '&who=' + encodeURIComponent(W.who), had = side.querySelector('iframe'); if (!at) side.innerHTML = ''; else if (!had || had.getAttribute('src') !== src) side.innerHTML = '<iframe src="' + esc(src) + '" title="' + esc(at.t || at.u) + '"></iframe>';
}
const whom = () => (W.who === 'me' ? Tx('SayOnlyMe', "Only me") : W.who === 'all' ? Tx('SayEveryone', "Everyone") : (look.spaces.find(s => s.handle === W.who) || { name: W.who }).name);
function footer() {
  const n = waiting().length, read = W.work.length - n, btn = (k, text, line, off) => '<button class="pillbtn' + (line ? ' line' : '') + '" data-do="' + k + '"' + (off ? ' disabled' : '') + '>' + text + '</button>', far = (b, s) => '<div class="far"><b>' + b + '</b><span>' + (now.error ? '<span class="bad" role="alert">' + esc(now.error) + '</span>' : s) + '</span></div>', ring = x => '<span class="ring" style="--w:' + Math.round(x * 100) + '%"></span>';
  const week = '<button class="week" role="switch" aria-checked="' + !!W.weekly + '" data-do="weekly">' + esc((look ? look.site.days : 7) === 7 ? Tx('SayLookAgainEveryWeek', "Look again every week") : Tx('SayLookAgainEveryDays0u8v', "Look again every {} days", look.site.days)) + '<i></i></button>'; let h = ''; foot.hidden = !look || !list || !!list.shut;
  if (view === 'over') {
    const P = now.put, go = toGo(), ideas = go.reduce((t, w) => t + (w.n || 0), 0), pick = chooses().length;
    h = P && !P.over ? ring(P.n / P.of) + far(esc(P.back ? Tx('SayTakingItBack55xd', "Taking it back…") : Tx('SayPuttingPageOfOnMench2oy8', "Putting page {} of {} on {Mench}", P.n, P.of)), '') : P ? far(esc(Tx('SayOnMenchFrom5u2k', "On {Mench}: {} from {}", ideasSaid(P.ideas), pagesSaid(P.pages))), pick ? esc(count(pick, Tx('Say1PageWaitsForYourChoice4s94', "1 page waits for your choice"), x => Tx('SayPagesWaitForYourChoice1wvt', "{} pages wait for your choice", x))) : '') + (P.undo.length ? btn('undo', Hx('SayUndo', "Undo"), true) : '') + (W.tops[W.who] ? btn('see', Hx('SayOpenOnMench1ay8', "Open on {Mench}")) : '')
      : far(esc(go.length ? (ideas ? Tx('SayFrom9g2s', "{} from {}", ideasSaid(ideas), pagesSaid(go.length)) : pagesSaid(go.length)) : Tx('SayNothingWaitsForYou', "Nothing waits for you")), pick ? esc(count(pick, Tx('Say1PageWaitsForYourChoice4s94', "1 page waits for your choice"), x => Tx('SayPagesWaitForYourChoice1wvt', "{} pages wait for your choice", x))) : Hx('SayEachIdeaIsLinkedBackToItsPage569j', "Each idea is linked back to its page.")) + '<button class="whom" data-do="menu" aria-haspopup="menu" aria-expanded="' + menu + '" title="' + Hx('SayWhoCanReadIt', "Who can read it") + '"><span>' + esc(whom()) + '</span>' + icon('down') + '</button>' + btn('put', Hx('SayPutThemOnMench46u5', "Put them on {Mench}"), false, !go.length)
        + (menu ? '<div class="menu" role="menu">' + [['me', Tx('SayOnlyMe', "Only me")], ...look.spaces.map(s => [s.handle, s.name]), ['all', Tx('SayEveryone', "Everyone")]].map(([k, name]) => '<button role="menuitemradio" aria-checked="' + (W.who === k) + '" data-who="' + esc(k) + '"><span class="w"><b>' + esc(name) + '</b></span>' + (W.who === k ? icon('yes') : '') + '</button>').join('') + '</div>' : '');
  } else if (now.again) h = ring(now.again.of ? now.again.n / now.again.of : 0) + far(Hx('SayLookingAgain', "Looking again"), esc(now.again.of ? Tx('SayPageOfFreeNoAIIsAsked8kl7', "Page {} of {}. Free: no AI is asked", now.again.n, now.again.of) : Tx('SayAskingTheWebsiteForItsListOfPages6km1', "Asking the website for its list of pages…"))) + btn('stop', Hx('SayStop', "Stop"), true);
  else if (W.going) h = ring(W.work.length ? read / W.work.length : 0) + far(esc(Tx('SayReadingPageOf7dr1', "Reading page {} of {}", Math.min(read + 1, W.work.length), W.work.length)), Hx('SayWorkInOtherTabsCloseThisOneAndItCarriesOnFro6aqz', "Work in other tabs. Close this one and it carries on from here next time, on any computer of yours.")) + week + btn('stop', Hx('SayPause', "Pause"), true);
  else if (n) h = (read ? ring(read / W.work.length) : '') + far(esc(now.told || (read ? Tx('SayOfPagesRead6i0i', "{} of {} pages read", read, W.work.length) : count(n, Tx('Say1PageToRead2lgv', "1 page to read"), x => Tx('SayPagesToRead05wv', "{} pages to read", x)))), withAI() ? Hx('SayAboutUSOnYourOwnKey9o0w', "About US${} on your own key", cents(each() * n)) : Hx('SayFree', "Free")) + (read ? week : '') + btn('go', esc(now.told ? Tx('SayReadThem', "Read them") : read ? Tx('SayGoOn', "Go on") : Tx('SayStartReading', "Start reading")));
  else h = far(esc(now.told || (read ? Tx('SayRead9249', "{} read", pagesSaid(read)) : Tx('SayNothingIsPickedYet', "Nothing is picked yet"))), read ? esc(Tx('SayLookedAtOn58ld', "Looked at on {}", new Date(W.looked + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long' }))) : '') + (read ? week + btn('again', Hx('SayLookAgain', "Look again"), true) : '');
  foot.innerHTML = h;
}
const one = (title, text, button = '') => { main.innerHTML = '<div class="one"><b>' + title + '</b><p>' + text + '</p>' + button + '</div>'; side.innerHTML = ''; foot.hidden = true; };

/* ---------- presses ---------- */
const ticked = () => W.secs.filter(s => s.on).map(s => s.key);
const DOES = {
  go: async () => {
    now = {}; W.going = true; draw(); if (!W.at) { Object.assign(W.due, { sections: ticked(), ai: W.mode === 'ai', who: W.who, weekly: W.weekly }); try { await tell(true); } catch (e) { W.going = false; now.error = e.message; return draw(); } }
    run();
  }, stop: () => { W.going = false; save(); draw(); }, here: () => { for (const w of away()) { Object.assign(w, { st: '', again: true, h: '', was: '' }); delete w.far; } now = {}; save(); draw(); }, again, over: () => { view = 'over'; now = {}; order = [...chooses(), ...toGo(), ...W.work].map(w => w.u).filter((u, i, a) => a.indexOf(u) === i); open = ''; draw(); scrollTo(0, 0); }, back: () => { view = 'pages'; if (!running) now = {}; side.innerHTML = ''; draw(); }, put: putAll, undo: undoAll, see: () => chrome.tabs.create({ url: base + '/' + encodeURIComponent(W.tops[W.who]) }), menu: () => { menu = !menu; footer(); },
  weekly: () => { W.weekly = !W.weekly; footer(); choose({ weekly: W.weekly }); }, connect: () => chrome.runtime.sendMessage({ type: 'connect' }), retry: () => begin()
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'), d = b && b.dataset; if (menu && !e.target.closest('.menu, .whom')) { menu = false; footer(); } if (!b) return;
  if (d.do) return DOES[d.do]();
  if (d.sec !== undefined) { const s = W.secs[Number(d.sec)]; s.on = !s.on; now = running ? now : {}; plan(); choose({ sections: ticked() }); draw(); const t = main.querySelector('[data-sec="' + d.sec + '"]'); if (t) t.focus(); return; }
  if (d.mode) { W.mode = d.mode; choose({ ai: W.mode === 'ai' }); return draw(); }
  if (d.who) { W.who = d.who; menu = false; choose({ who: W.who }); return draw(); }
  const all = looks(); if (d.open !== undefined) { open = all[Number(d.open)].u; return over(); } if (d.left !== undefined) { const w = all[Number(d.left)]; if (w.st !== 'left') { w.st = 'left'; save(); return draw(); } record(w).then(S => { w.st = S ? 'read' : ''; save(); draw(); }); }
});
// what its reader changed, or put, in the panel beside the list
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local' || view !== 'over' || (now.put && !now.put.over)) return; let moved = false; const one$ = [];
  for (const w of W.work) { const c = ch[keptAt(w.u)], S = c && c.newValue; if (!S) continue; if (S.done && w.st !== 'put') { w.st = 'put'; moved = true; if (S.done.at) one$.push([w, S]); } else if (!S.done && w.st === 'put') { w.st = 'read'; moved = true; } const had = JSON.stringify([w.n, w.c]); tally(w, S); moved = moved || had !== JSON.stringify([w.n, w.c]); }
  if (one$.length) gather(one$).then(save, e => { now.error = e.message; footer(); }); if (moved) { save(); draw(); }
});
// disconnected meanwhile: what was read is gone with the rest, and nothing is written after it
let gone = false; chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.token && !ch.token.newValue) { gone = true; location.reload(); } });
addEventListener('pagehide', () => { if (W && list && !gone) box.set({ [KEY]: W }).catch(() => {}); });
addEventListener('message', e => { if (e.origin !== location.origin || !e.data || !e.data.next) return; const next = looks().find(w => w.st === 'read'); if (next) { open = next.u; draw(); } else DOES.back(); });

/* ---------- from the start ---------- */
// One tab for one website: a second one would write over what the first has read. It hands over to the one there is
let held = null;
async function alone() {
  for (let n = 0; n < 2 && !held; n++) { if (n) await pause(600); await new Promise(f => { navigator.locks.request('mench ' + KEY, { ifAvailable: true }, lock => { f(); if (lock) return new Promise(() => { held = lock; }); }); }); }
  if (held) return true; const mine = await chrome.tabs.getCurrent(), all = await chrome.runtime.getContexts({ contextTypes: ['TAB'] }).catch(() => []), there = all.find(c => c.tabId !== (mine && mine.id) && String(c.documentUrl).includes('/website.html') && hostOf(new URL(c.documentUrl).searchParams.get('at')) === host);
  if (there) { await chrome.tabs.update(there.tabId, { active: true }); await chrome.windows.update(there.windowId, { focused: true }).catch(() => {}); if (mine) chrome.tabs.remove(mine.id); }
  return false;
}
async function begin() {
  let unseen = false;                                                             // Mench found new pages while this was closed
  if (!start || inside(host)) return one(Hx('SayNoWebsite', "No website"), Hx('SayOpenAPageOfTheWebsitePressSnapAndChooseToRea70q1', "Open a page of the website, press Snap, and choose to read all of it."));
  if (!(await alone())) return one(Hx('SayItIsOpenInAnotherTab', "It is open in another tab"), Hx('SayGoOnThereOrCloseThatOneFirst00ie', "Go on there, or close that one first."), '<button class="pillbtn" data-do="retry">' + Hx('SayTryAgain', "Try again") + '</button>');
  const a = await account(); me = a && a.member;
  if (!a) return one(Hx('SayConnectThisBrowserToMench3hm0', "Connect this browser to {Mench}"), Hx('SayThenAWholeWebsiteCanBeReadPageByPage7xih', "Then a whole website can be read, page by page."), '<button class="pillbtn" data-do="connect">' + Hx('SayConnectToMench7nc1', "Connect to {Mench}") + '</button>');
  if (me) $('who').innerHTML = avatar(me, 26) + '<span>' + leads(base, me.handle) + '</span>'; W = { ...fresh(), ...((await box.get(KEY))[KEY] || {}) }; now = { wait: true }; draw();
  try {
    let R; [look, R] = await Promise.all([snap('look', { url: new URL('/', start).toString(), names: [], size: 9000 }), snap('site', { url: start })]); if (await belong(look.of)) W = fresh(); const left = meet(R), theirs = who => who === 'me' || who === 'all' || look.spaces.some(s => s.handle === who); if (!W.mode) W.mode = look.model ? 'ai' : 'free';
    if (W.due.who && !theirs(W.due.who)) delete W.due.who; if (!theirs(W.who)) W.who = theirs(look.first) ? look.first : 'all';      // (a space they are in no more)
    if (!W.name) { const r = await fetched(new URL('/', start).toString()).catch(() => null); if (r && r.status < 300) { const got = extract({ html: r.text, url: r.url }, byWords()), p = analyze(got); W.name = p.website; W.icon = /^https:/.test(got.icon) ? got.icon : ''; } }
    await listed(); now = {}; if (!list.shut) { if (!W.going) plan(left || undefined); await save(); } unseen = !!R.unseen;
  } catch (e) { return one(Hx('SayThatDidNotWork', "That did not work"), esc(e.message), '<button class="pillbtn" data-do="retry">' + Hx('SayTryAgain', "Try again") + '</button>'); }
  await thin(900000);
  draw(); if (W.going) run(); else if (unseen || (W.weekly && W.looked && daysSince(W.looked) >= look.site.days)) again();
}
(async () => { await ready(); start = canonical(given); base = await server(); $('home').href = base; $('home').lastElementChild.textContent = Tx('SayMench', "{Mench}"); $('what').textContent = document.title = Tx('SayAWholeWebsite', "A whole website"); await begin(); })();
