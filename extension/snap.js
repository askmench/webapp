// Mench for Chrome: Snap. The page in front is read (read.js), and what it is about is searched on Mench, a word at a
// time, so what Mench holds shows up as it is found: the entities and intents it speaks of, and this very page if someone
// brought it on before. The member keeps the key ideas and sources they want, and Intent to Mench opens the writing window
// on Mench with them, the page a source of its own, to read, change and publish.
import { api, server, account, esc, avatar } from './shared.js';
import { extract, analyze, intentText } from './read.js';
import { Tx, Hx, ready } from './words.js';

const $ = id => document.getElementById(id), main = $('main'), bar = $('bar');
const tabId = Number(new URLSearchParams(location.search).get('tab'));
let base = '', me = null, auto = '', page = null, found = { entities: new Map(), intents: new Map() }, filter = '', progress = { done: 0, all: 0 };

function fail(text) { main.innerHTML = '<div class="note"><b>' + Hx('SayNothingToSnap', "Nothing to snap") + '</b><span>' + esc(text) + '</span></div>'; }

async function start() {
  await ready();
  $('home').title = Tx('SayOpenMench678a', "Open {Mench}"); $('home').querySelector('span').textContent = document.title = Tx('SayMench', "{Mench}"); $('tag').textContent = Tx('SaySnap', "Snap"); main.innerHTML = '<div class="wait"><span class="spin"></span><span>' + Hx('SayReadingThePage7qjv', "Reading the page…") + '</span></div>';
  base = await server();
  const acc = await account(); me = acc && acc.member; ({ auto = '' } = await chrome.storage.local.get('auto'));
  $('who').innerHTML = me ? avatar(me, 24) + '<span>@' + esc(me.handle) + '</span>' : '';
  $('home').onclick = e => { e.preventDefault(); chrome.tabs.create({ url: base }); };
  let tab; try { tab = await chrome.tabs.get(tabId); } catch (e) { return fail(Tx('SayThePageToSnapWasClosed31o6', "The page to snap was closed.")); }
  if (!/^https?:/.test(tab.url || '')) return fail(Tx('SayOnlyAWebPageCanBeSnapped1tbu', "Only a web page can be snapped."));
  let read;
  try { [{ result: read }] = await chrome.scripting.executeScript({ target: { tabId }, func: extract }); }
  catch (e) { return fail(Tx('SayChromeDoesNotLetExtensionsReadThisPage4rul', "{Chrome} does not let extensions read this page ({}).", (e.message || Tx('SayRefused9dl5', "refused")))); }
  if (!read) return fail(Tx('SayThePageCouldNotBeRead6me0', "The page could not be read."));
  page = analyze(read);
  page.favicon = /^https:/.test(tab.favIconUrl || '') ? tab.favIconUrl : '';
  document.title = Tx('SaySnap8b1u', "Snap · {}", page.title);
  draw();
  if (me) search(); else drawFound();
}

// ---------- the page, its key ideas and its sources ----------
function draw() {
  const p = page;
  main.innerHTML = '<div class="page"><span class="fav">' + (p.favicon ? '<img src="' + esc(p.favicon) + '" alt="">' : esc(p.host.slice(0, 1).toUpperCase())) + '</span>'
    + '<div><h1 title="' + esc(p.fullTitle) + '">' + esc(p.title) + '</h1><div class="meta"><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.host) + '</a>' + (p.author ? '<span>· ' + esc(p.author) + '</span>' : '')
    + (p.published && !isNaN(new Date(p.published)) ? '<span>· ' + esc(new Date(p.published).toLocaleDateString()) + '</span>' : '') + '<span>' + Hx('SayWords3n40', "· {} words", p.words.toLocaleString()) + '</span><span>' + Hx('SayEntities9tqw', "· {} {entities}", p.refs.length) + '</span></div>'
    + (p.description ? '<p class="desc">' + esc(p.description) + '</p>' : '') + '</div>' + (p.image ? '<img class="shot" src="' + esc(p.image) + '" alt="" referrerpolicy="no-referrer">' : '') + '</div>'
    + '<div class="cols"><div>'
    + '<section><h2>' + Hx('SayKeyIdeas', "Key ideas") + ' <span class="n">' + p.ideas.length + '</span></h2><ul class="ideas" id="ideas">' + p.ideas.map(ideaRow).join('') + '</ul><button class="addidea" id="addidea">' + Hx('SayAddAnIdea', "Add an idea") + '</button></section>'
    + '<section><h2>' + Hx('SayEntitiesItCites', "{Entities} it cites") + ' <span class="n">' + p.refs.length + '</span></h2>' + (p.hosts.length ? '<div class="hosts">' + p.hosts.map(([h, n]) => '<span class="chip">' + esc(h) + ' <span class="dim">' + n + '</span></span>').join('') + '</div>' : '')
    + (p.refs.length ? '<ul class="refs" id="refs">' + p.refs.map((r, i) => '<li class="ref"><input type="checkbox" data-ref="' + i + '" aria-label="' + Hx('SayBringOnAsAnEntity', "Bring on as {an entity}") + '"><span class="w"><b>' + esc(r.title) + '</b><small>' + esc(r.host) + '</small></span><a class="go" href="' + esc(r.url) + '" target="_blank" rel="noopener" title="' + Hx('SayOpen', "Open") + '">↗</a></li>').join('') + '</ul><p class="dim small">' + Hx('SayTickTheOnesToBringOnMenchAsEntitiesWithThisP9xjq', "Tick the ones to bring on {Mench} as {entities} with this page.") + '</p>' : '<p class="none">' + Hx('SayItLinksToNoOtherSite6dj1', "It links to no other {site}.") + '</p>') + '</section>'
    + '</div><div><section><h2>' + Hx('SayOnMench3uok', "On {Mench}") + '</h2><div id="found"></div></section></div></div>';
  for (const t of main.querySelectorAll('.idea textarea')) grow(t);
  bar.hidden = false;
  bar.innerHTML = '<div class="in"><span class="say" id="say">' + (me ? Hx('SayKeepTheIdeasAndEntitiesYouWantThenWriteThemA30vx', "Keep the ideas and {entities} you want, then write them as {an intent} on {Mench}.") : Hx('SayConnectMenchForChromeToSearchMenchAndWriteFr7hy3', "Connect {Mench for Chrome} to search {Mench} and write from here.")) + '</span>'
    + (me && auto ? '<label><input type="checkbox" id="auto"> ' + Hx('SayAskForTheKeyIdeasTooYourOwnAIKey25d9', "Ask @{} for the key ideas too (your own AI key)", esc(auto)) + '</label>' : '')
    + '<button class="btn line big" id="copy">' + Hx('SayCopyText', "Copy text") + '</button>' + (me ? '<button class="btn big" id="intent">' + Hx('SayWriteOnMench6lqg', "Write on {Mench}") + '</button>' : '<button class="btn big" id="connect">' + Hx('SayConnectToMench7nc1', "Connect to {Mench}") + '</button>') + '</div>';
  $('addidea').onclick = () => { $('ideas').insertAdjacentHTML('beforeend', ideaRow('')); const t = $('ideas').lastElementChild.querySelector('textarea'); grow(t); t.focus(); };
  $('ideas').addEventListener('input', e => { if (e.target.matches('textarea')) grow(e.target); });
  $('ideas').addEventListener('change', e => { if (e.target.matches('input')) e.target.closest('.idea').classList.toggle('off', !e.target.checked); });
  $('copy').onclick = copyText;
  if ($('intent')) $('intent').onclick = intentIt;
  if ($('connect')) $('connect').onclick = () => chrome.runtime.sendMessage({ type: 'connect' });
}
const ideaRow = s => '<li class="idea"><input type="checkbox" checked aria-label="' + Hx('SayKeepThisIdea', "Keep this idea") + '"><textarea rows="1" spellcheck="true">' + esc(s) + '</textarea></li>';
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
const keptIdeas = () => [...main.querySelectorAll('.idea')].filter(li => li.querySelector('input').checked).map(li => li.querySelector('textarea').value.trim()).filter(Boolean);
const keptRefs = () => [...main.querySelectorAll('[data-ref]')].filter(x => x.checked).map(x => page.refs[Number(x.dataset.ref)]);

// ---------- what Mench holds that the page speaks of ----------
async function search() {
  const terms = page.terms; progress = { done: 0, all: terms.length + 1 };
  page.here = null; drawFound();
  const one = async () => {                                  // this very page: its source, and the intents that hold its address
    try { page.here = await api('/api/ext/page', { method: 'POST', body: { url: page.url } }); for (const u of page.here.entities || []) keep('entities', u, 'this page'); for (const p of page.here.intents || []) keep('intents', p, 'this page'); }
    catch (e) { page.here = { error: e.message }; }
    progress.done++; drawFound();
  };
  const each = async t => {
    t.state = 'wait'; drawFound();
    try { const r = await api('/api/ext/search?q=' + encodeURIComponent(t.q)); t.n = 0;
      for (const u of r.entities || []) { keep('entities', u, t.q, exact(t.q, u.handle, u.name)); t.n++; }
      for (const p of r.intents || []) { keep('intents', p, t.q, exact(t.q, p.hashtag, p.title)); t.n++; }
      t.state = 'done'; }
    catch (e) { t.state = 'error'; if (e.status === 401) { me = null; draw(); return; } }
    progress.done++; drawFound();
  };
  const queue = [...terms]; await Promise.all([one(), ...Array.from({ length: 3 }, async () => { while (queue.length) await each(queue.shift()); })]);
}
const squash = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const exact = (q, handle, name) => squash(q) === squash(handle) || squash(q) === squash(name);
function keep(kind, x, why, strong) {
  const key = kind === 'entities' ? x.handle.toLowerCase() : x.hashtag.toLowerCase(), had = found[kind].get(key) || { x, why: new Set(), score: 0 };
  had.why.add(why); had.score += strong ? 3 : why === 'this page' ? 5 : 1; found[kind].set(key, had);
}
function drawFound() {
  const box = $('found'); if (!box) return;
  if (!me) { box.innerHTML = '<div class="note"><span>' + Hx('SayConnectMenchForChromeToYourAccountToSeeTheEn40d4', "Connect {Mench for Chrome} to your account to see the {entities} and {intents} of {Mench} this page speaks of, and to write one about it.") + '</span><button class="btn small" id="connect2">' + Hx('SayConnectToMench7nc1', "Connect to {Mench}") + '</button></div>';
    $('connect2').onclick = () => chrome.runtime.sendMessage({ type: 'connect' }); return; }
  const sorted = m => [...m.values()].filter(v => !filter || v.why.has(filter)).sort((a, b) => b.why.size - a.why.size || b.score - a.score);
  const entities = sorted(found.entities).slice(0, 12), intents = sorted(found.intents).slice(0, 16), doing = progress.done < progress.all;
  const here = page.here, src = here && here.entity;
  let html = '<div class="progress"><i style="width:' + Math.round(100 * progress.done / Math.max(1, progress.all)) + '%"></i></div>'
    + '<p class="status">' + (doing ? Hx('SaySearchingMenchForThingsThisPageSpeaksOfOf43dl', "Searching {Mench} for {} things this page speaks of… {} of {}", page.terms.length, progress.done, progress.all) : Hx('SaySearchedMenchForThingsThisPageSpeaksOfPressO0gl5', "Searched {Mench} for {} things this page speaks of. Press one to see only what it found.", page.terms.length)) + '</p>'
    + '<div class="terms">' + page.terms.map(t => '<button class="term' + (t.state === 'wait' ? ' wait' : '') + (filter === t.q ? ' on' : '') + '" data-term="' + esc(t.q) + '">' + esc(t.q) + '<span class="c">' + (t.state === 'done' ? t.n : t.state === 'error' ? '!' : '') + '</span></button>').join('') + '</div>';
  if (here && !here.error) html += src ? '<div class="here">' + avatar(src, 28) + '<span>' + Hx('SayThisPageIsOnMenchAs0z58', "This page is on {Mench} as {}.", '<a href="' + (esc(base + '/@' + src.handle)) + '" target="_blank">@' + esc(src.handle) + '</a>') + '</span></div>'
    : '<div class="here"><span>' + Hx('SayThisPageIsNotOnMenchYetAnIntentAboutItBrings5kfe', "This page is not on {Mench} yet. {An intent} about it brings it on as {an entity}.") + '</span></div>';
  html += '<h2>' + Hx('SayEntities', "{Entities}") + ' <span class="n">' + entities.length + '</span></h2>' + (entities.length ? '<ul class="found">' + entities.map(v => { const u = v.x;
      return '<li><a class="hit" href="' + esc(base + '/@' + u.handle) + '" target="_blank">' + avatar(u, 30) + '<span class="w"><b>' + esc(u.name || u.handle) + ' <span class="h">@' + esc(u.handle) + '</span></b>' + (u.bio ? '<small>' + esc(u.bio) + '</small>' : '') + why(v) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="none">' + (doing ? Hx('SayLooking64uq', "Looking…") : Hx('SayNoEntityFound3ey5', "No {entity} found.")) + '</p>');
  html += '<h2 style="margin-top:22px">' + Hx('SayIntents', "{Intents}") + ' <span class="n">' + intents.length + '</span></h2>' + (intents.length ? '<ul class="found">' + intents.map(v => { const p = v.x;
      return '<li><a class="hit" href="' + esc(base + '/' + p.hashtag) + '" target="_blank"><span class="tagicon">#</span><span class="w"><b>' + esc(p.title || '#' + p.hashtag) + '</b><small>' + esc(p.snippet || (p.author ? Tx('SayBy46km', "by @{}", p.author.handle) : '')) + '</small>' + why(v) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="none">' + (doing ? Hx('SayLooking64uq', "Looking…") : Hx('SayNoIntentFound0j9p', "No {intent} found.")) + '</p>');
  box.innerHTML = html;
  box.onclick = e => { const t = e.target.closest('[data-term]'); if (!t) return; filter = filter === t.dataset.term ? '' : t.dataset.term; drawFound(); };
}
const why = v => '<span class="why">' + [...v.why].slice(0, 5).map(w => '<span>' + esc(w) + '</span>').join('') + '</span>';

// ---------- posting ----------
function say(text, bad) { const s = $('say'); if (s) { s.textContent = text; s.classList.toggle('err', !!bad); } }
async function copyText() {
  const text = [page.title, page.url, '', ...keptIdeas().map(i => '- ' + i), ...(keptRefs().length ? ['', ...keptRefs().map(r => r.url)] : [])].join('\n');
  try { await navigator.clipboard.writeText(text); say('Copied.'); } catch (e) { say(Tx('SayCouldNotCopy83en', "Could not copy."), true); }
}
async function intentIt() {
  const b = $('intent'); b.disabled = true; say(Tx('SayBringingThePageOnMench3kj0', "Bringing the page on {Mench}…"));
  try {
    const refs = keptRefs(), r = await api('/api/ext/entities', { method: 'POST', body: { page: { url: page.url, title: page.title, description: page.description, image: page.image, icon: page.favicon || page.icon }, refs: refs.map(x => ({ url: x.url, title: x.title })) } });
    const text = intentText({ title: page.title, page: r.page && r.page.handle, ideas: keptIdeas(), refs: (r.refs || []).map(x => x.handle), auto: $('auto') && $('auto').checked ? auto : '', asks: Tx('SayListTheKeyIdeasOfThisPageOneALine0b9h', "list the key ideas of this page, one a line") });
    await chrome.tabs.create({ url: base + '/#compose=' + encodeURIComponent(text) });
    const at = r.page ? r.page.handle : '';
    say(r.page && r.page.created ? Tx('SayThePageIsOnMenchAsReadYourIntentInTheWindowT3tcw', "The page is on {Mench} as @{}. Read your {intent} in the window that opened, and publish it.", at) : Tx('SayThePageWasOnMenchAlreadyAsReadYourIntentInTh0uil', "The page was on {Mench} already, as @{}. Read your {intent} in the window that opened, and publish it.", at));
  } catch (e) { say(e.message, true); }
  b.disabled = false;
}

start();
