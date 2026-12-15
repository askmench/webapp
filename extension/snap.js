// Mench for Chrome: Snap. The page in front is read (read.js), and what it is about is searched on Mench, a word at a
// time, so what Mench holds shows up as it is found: the users and posts it speaks of, and this very page if someone
// brought it on before. The member keeps the key ideas and sources they want, and Post to Mench opens the writing window
// on Mench with them, the page a source of its own, to read, change and publish.
import { api, server, account, esc, avatar } from './shared.js';
import { extract, analyze, postText } from './read.js';

const $ = id => document.getElementById(id), main = $('main'), bar = $('bar');
const tabId = Number(new URLSearchParams(location.search).get('tab'));
let base = '', me = null, auto = '', page = null, found = { users: new Map(), posts: new Map() }, filter = '', progress = { done: 0, all: 0 };

function fail(text) { main.innerHTML = '<div class="note"><b>Nothing to snap</b><span>' + esc(text) + '</span></div>'; }

async function start() {
  base = await server();
  const acc = await account(); me = acc && acc.member; ({ auto = '' } = await chrome.storage.local.get('auto'));
  $('who').innerHTML = me ? avatar(me, 24) + '<span>@' + esc(me.handle) + '</span>' : '';
  $('home').onclick = e => { e.preventDefault(); chrome.tabs.create({ url: base }); };
  let tab; try { tab = await chrome.tabs.get(tabId); } catch (e) { return fail('The page to snap was closed.'); }
  if (!/^https?:/.test(tab.url || '')) return fail('Only a web page can be snapped.');
  let read;
  try { [{ result: read }] = await chrome.scripting.executeScript({ target: { tabId }, func: extract }); }
  catch (e) { return fail('Chrome does not let extensions read this page (' + (e.message || 'refused') + ').'); }
  if (!read) return fail('The page could not be read.');
  page = analyze(read);
  page.favicon = /^https:/.test(tab.favIconUrl || '') ? tab.favIconUrl : '';
  document.title = 'Snap · ' + page.title;
  draw();
  if (me) search(); else drawFound();
}

// ---------- the page, its key ideas and its sources ----------
function draw() {
  const p = page;
  main.innerHTML = '<div class="page"><span class="fav">' + (p.favicon ? '<img src="' + esc(p.favicon) + '" alt="">' : esc(p.host.slice(0, 1).toUpperCase())) + '</span>'
    + '<div><h1 title="' + esc(p.fullTitle) + '">' + esc(p.title) + '</h1><div class="meta"><a href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(p.host) + '</a>' + (p.author ? '<span>· ' + esc(p.author) + '</span>' : '')
    + (p.published && !isNaN(new Date(p.published)) ? '<span>· ' + esc(new Date(p.published).toLocaleDateString()) + '</span>' : '') + '<span>· ' + p.words.toLocaleString() + ' words</span><span>· ' + p.refs.length + ' sources</span></div>'
    + (p.description ? '<p class="desc">' + esc(p.description) + '</p>' : '') + '</div>' + (p.image ? '<img class="shot" src="' + esc(p.image) + '" alt="" referrerpolicy="no-referrer">' : '') + '</div>'
    + '<div class="cols"><div>'
    + '<section><h2>Key ideas <span class="n">' + p.ideas.length + '</span></h2><ul class="ideas" id="ideas">' + p.ideas.map(ideaRow).join('') + '</ul><button class="addidea" id="addidea">Add an idea</button></section>'
    + '<section><h2>Sources it cites <span class="n">' + p.refs.length + '</span></h2>' + (p.hosts.length ? '<div class="hosts">' + p.hosts.map(([h, n]) => '<span class="chip">' + esc(h) + ' <span class="dim">' + n + '</span></span>').join('') + '</div>' : '')
    + (p.refs.length ? '<ul class="refs" id="refs">' + p.refs.map((r, i) => '<li class="ref"><input type="checkbox" data-ref="' + i + '" aria-label="Bring on as a source"><span class="w"><b>' + esc(r.title) + '</b><small>' + esc(r.host) + '</small></span><a class="go" href="' + esc(r.url) + '" target="_blank" rel="noopener" title="Open">↗</a></li>').join('') + '</ul><p class="dim small">Tick the ones to bring on Mench as sources with this page.</p>' : '<p class="none">It links to no other site.</p>') + '</section>'
    + '</div><div><section><h2>On Mench</h2><div id="found"></div></section></div></div>';
  for (const t of main.querySelectorAll('.idea textarea')) grow(t);
  bar.hidden = false;
  bar.innerHTML = '<div class="in"><span class="say" id="say">' + (me ? 'Keep the ideas and sources you want, then post them to Mench.' : 'Connect Mench for Chrome to search Mench and post from here.') + '</span>'
    + (me && auto ? '<label><input type="checkbox" id="auto"> Ask @' + esc(auto) + ' for the key ideas too (your own AI key)</label>' : '')
    + '<button class="btn line big" id="copy">Copy text</button>' + (me ? '<button class="btn big" id="post">Post to Mench</button>' : '<button class="btn big" id="connect">Connect to Mench</button>') + '</div>';
  $('addidea').onclick = () => { $('ideas').insertAdjacentHTML('beforeend', ideaRow('')); const t = $('ideas').lastElementChild.querySelector('textarea'); grow(t); t.focus(); };
  $('ideas').addEventListener('input', e => { if (e.target.matches('textarea')) grow(e.target); });
  $('ideas').addEventListener('change', e => { if (e.target.matches('input')) e.target.closest('.idea').classList.toggle('off', !e.target.checked); });
  $('copy').onclick = copyText;
  if ($('post')) $('post').onclick = postIt;
  if ($('connect')) $('connect').onclick = () => chrome.runtime.sendMessage({ type: 'connect' });
}
const ideaRow = s => '<li class="idea"><input type="checkbox" checked aria-label="Keep this idea"><textarea rows="1" spellcheck="true">' + esc(s) + '</textarea></li>';
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
const keptIdeas = () => [...main.querySelectorAll('.idea')].filter(li => li.querySelector('input').checked).map(li => li.querySelector('textarea').value.trim()).filter(Boolean);
const keptRefs = () => [...main.querySelectorAll('[data-ref]')].filter(x => x.checked).map(x => page.refs[Number(x.dataset.ref)]);

// ---------- what Mench holds that the page speaks of ----------
async function search() {
  const terms = page.terms; progress = { done: 0, all: terms.length + 1 };
  page.here = null; drawFound();
  const one = async () => {                                  // this very page: its source, and the posts that hold its address
    try { page.here = await api('/api/ext/page', { method: 'POST', body: { url: page.url } }); for (const u of page.here.users || []) keep('users', u, 'this page'); for (const p of page.here.posts || []) keep('posts', p, 'this page'); }
    catch (e) { page.here = { error: e.message }; }
    progress.done++; drawFound();
  };
  const each = async t => {
    t.state = 'wait'; drawFound();
    try { const r = await api('/api/ext/search?q=' + encodeURIComponent(t.q)); t.n = 0;
      for (const u of r.users || []) { keep('users', u, t.q, exact(t.q, u.handle, u.name)); t.n++; }
      for (const p of r.posts || []) { keep('posts', p, t.q, exact(t.q, p.hashtag, p.title)); t.n++; }
      t.state = 'done'; }
    catch (e) { t.state = 'error'; if (e.status === 401) { me = null; draw(); return; } }
    progress.done++; drawFound();
  };
  const queue = [...terms]; await Promise.all([one(), ...Array.from({ length: 3 }, async () => { while (queue.length) await each(queue.shift()); })]);
}
const squash = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const exact = (q, handle, name) => squash(q) === squash(handle) || squash(q) === squash(name);
function keep(kind, x, why, strong) {
  const key = kind === 'users' ? x.handle.toLowerCase() : x.hashtag.toLowerCase(), had = found[kind].get(key) || { x, why: new Set(), score: 0 };
  had.why.add(why); had.score += strong ? 3 : why === 'this page' ? 5 : 1; found[kind].set(key, had);
}
function drawFound() {
  const box = $('found'); if (!box) return;
  if (!me) { box.innerHTML = '<div class="note"><span>Connect Mench for Chrome to your account to see the users and posts of Mench this page speaks of, and to post it.</span><button class="btn small" id="connect2">Connect to Mench</button></div>';
    $('connect2').onclick = () => chrome.runtime.sendMessage({ type: 'connect' }); return; }
  const sorted = m => [...m.values()].filter(v => !filter || v.why.has(filter)).sort((a, b) => b.why.size - a.why.size || b.score - a.score);
  const users = sorted(found.users).slice(0, 12), posts = sorted(found.posts).slice(0, 16), doing = progress.done < progress.all;
  const here = page.here, src = here && here.source;
  let html = '<div class="progress"><i style="width:' + Math.round(100 * progress.done / Math.max(1, progress.all)) + '%"></i></div>'
    + '<p class="status">' + (doing ? 'Searching Mench for ' + page.terms.length + ' things this page speaks of… ' + progress.done + ' of ' + progress.all : 'Searched Mench for ' + page.terms.length + ' things this page speaks of. Press one to see only what it found.') + '</p>'
    + '<div class="terms">' + page.terms.map(t => '<button class="term' + (t.state === 'wait' ? ' wait' : '') + (filter === t.q ? ' on' : '') + '" data-term="' + esc(t.q) + '">' + esc(t.q) + '<span class="c">' + (t.state === 'done' ? t.n : t.state === 'error' ? '!' : '') + '</span></button>').join('') + '</div>';
  if (here && !here.error) html += src ? '<div class="here">' + avatar(src, 28) + '<span>This page is on Mench as <a href="' + esc(base + '/@' + src.handle) + '" target="_blank">@' + esc(src.handle) + '</a>.</span></div>'
    : '<div class="here"><span>This page is not on Mench yet. Post to Mench brings it on as a source.</span></div>';
  html += '<h2>Users <span class="n">' + users.length + '</span></h2>' + (users.length ? '<ul class="found">' + users.map(v => { const u = v.x;
      return '<li><a class="hit" href="' + esc(base + '/@' + u.handle) + '" target="_blank">' + avatar(u, 30) + '<span class="w"><b>' + esc(u.name || u.handle) + ' <span class="h">@' + esc(u.handle) + '</span></b>' + (u.bio ? '<small>' + esc(u.bio) + '</small>' : '') + why(v) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="none">' + (doing ? 'Looking…' : 'No user found.') + '</p>');
  html += '<h2 style="margin-top:22px">Posts <span class="n">' + posts.length + '</span></h2>' + (posts.length ? '<ul class="found">' + posts.map(v => { const p = v.x;
      return '<li><a class="hit" href="' + esc(base + '/' + p.hashtag) + '" target="_blank"><span class="tagicon">#</span><span class="w"><b>' + esc(p.title || '#' + p.hashtag) + '</b><small>' + esc(p.snippet || (p.author ? 'by @' + p.author.handle : '')) + '</small>' + why(v) + '</span></a></li>'; }).join('') + '</ul>' : '<p class="none">' + (doing ? 'Looking…' : 'No post found.') + '</p>');
  box.innerHTML = html;
  box.onclick = e => { const t = e.target.closest('[data-term]'); if (!t) return; filter = filter === t.dataset.term ? '' : t.dataset.term; drawFound(); };
}
const why = v => '<span class="why">' + [...v.why].slice(0, 5).map(w => '<span>' + esc(w) + '</span>').join('') + '</span>';

// ---------- posting ----------
function say(text, bad) { const s = $('say'); if (s) { s.textContent = text; s.classList.toggle('err', !!bad); } }
async function copyText() {
  const text = [page.title, page.url, '', ...keptIdeas().map(i => '- ' + i), ...(keptRefs().length ? ['', ...keptRefs().map(r => r.url)] : [])].join('\n');
  try { await navigator.clipboard.writeText(text); say('Copied.'); } catch (e) { say('Could not copy.', true); }
}
async function postIt() {
  const b = $('post'); b.disabled = true; say('Bringing the page on Mench…');
  try {
    const refs = keptRefs(), r = await api('/api/ext/sources', { method: 'POST', body: { page: { url: page.url, title: page.title, description: page.description, image: page.image, icon: page.favicon || page.icon }, refs: refs.map(x => ({ url: x.url, title: x.title })) } });
    const text = postText({ title: page.title, page: r.page && r.page.handle, ideas: keptIdeas(), refs: (r.refs || []).map(x => x.handle), auto: $('auto') && $('auto').checked ? auto : '' });
    await chrome.tabs.create({ url: base + '/#compose=' + encodeURIComponent(text) });
    say((r.page && r.page.created ? 'The page is on Mench as @' : 'The page was on Mench already, as @') + (r.page ? r.page.handle : '') + '. Read your post in the window that opened, and publish it.');
  } catch (e) { say(e.message, true); }
  b.disabled = false;
}

start();
