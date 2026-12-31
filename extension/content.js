// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the script in every site. It finds sign-in forms, offers the credentials the member's vault keeps for
// the site when a field is chosen, fills one in when the member picks it, notices a password typed and sent, and asks the
// member, on the page that comes next, whether to save it or update the one the vault keeps. On the Mench site itself it is
// also how the app's page hands this browser its key. Nothing is filled in by itself, and nothing is saved unasked.
//
// A page may be somebody else's by the time it is read here, so nothing of it is taken at its word: a press on the list counts only where Chrome
// itself says that the list was wholly seen, only a field that can be seen is filled, and a form that sends elsewhere is said to first.
(() => {
  if (window.__menchForChrome) return; window.__menchForChrome = true;
  const ask = msg => new Promise(done => { try { chrome.runtime.sendMessage(msg, r => { void chrome.runtime.lastError; done(r ?? null); }); } catch (e) { done(null); } });
  const LOGO = chrome.runtime.getURL('icons/icon.svg');
  // what it says in a page, the words it knows a field and a button by, and its colors, as words.js has them: a script in a page cannot read that file, so the
  // background hands them over. They are asked for once a page has a field at all, and again each time something is shown in it
  let now = {}, kinds = {}, css = '', told = false, asking = null; const patterns = new Map();
  const words = async () => { const r = await ask({ type: 'words' }); if (r) { now = r.words || {}; kinds = r.says || {}; css = r.css || ''; patterns.clear(); told = true; } }, know = () => (told ? null : asking || (asking = words().finally(() => { asking = null; })));
  const flat = text => String(text ?? '').slice(0, 600).normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[\u2018\u2019]/g, "'").replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim() + ' ';
  const Wx = (line, text) => { if (!patterns.has(line)) patterns.set(line, kinds[line] ? new RegExp(kinds[line], 'u') : null); const p = patterns.get(line); return !!p && p.test(flat(text)); };
  const plain = text => String(text).replace(/\{\[?([A-Za-z@][^{}\]]*)\]?\}/g, '$1');      // {credential}: what Mench calls that thing, said as it is written here
  const spoken = (text, values, as) => { const parts = String(text).split('{}'); return parts.map((part, i) => as(part) + (i < parts.length - 1 ? String(values[i] ?? '') : '')).join(''); };
  const Tx = (handle, text, ...values) => spoken(plain(now[handle] || text), values, s => s), Hx = (handle, text, ...values) => spoken(plain(now[handle] || text), values, esc);

  // ---------- on the Mench site: the app's page and this browser ----------
  // Listening from the first moment (the page may ask before this script knows which site is Mench), answering only there
  let site = null; const mench = () => site || (site = ask({ type: 'server' }).then(base => !!base && location.origin === String(base).replace(/\/+$/, '')));      // (the background reads it: defaults.json is not open to a page's script)
  window.addEventListener('message', async e => {
    if (e.source !== window || e.origin !== location.origin || !e.data || typeof e.data.menchExt !== 'string' || e.data.menchExt.endsWith(':re') || e.data.menchExt === 'ready' || !(await mench())) return;
    const { menchExt: what, id } = e.data, back = data => window.postMessage({ menchExt: what + ':re', id, ...data }, location.origin);
    if (what === 'hello') back((await ask({ type: 'hello' })) || {});
    else if (what === 'pair') { const r = await ask({ type: 'pair', nonce: e.data.nonce, token: e.data.token, member: e.data.member }); back({ ok: !!(r && r.ok), error: r && r.error }); }
    else if (what === 'start') { const r = await ask({ type: 'start' }); back({ ok: !!(r && r.ok) }); }
    else if (what === 'vault') { const r = await ask({ type: 'vault', add: !!e.data.add }); back({ ok: !!(r && r.ok) }); }
  });
  const top = window.top === window;
  if (top) mench().then(yes => { if (yes) window.postMessage({ menchExt: 'ready' }, location.origin); });      // a page that asked before this script came asks again

  if (!/^https?:$/.test(location.protocol)) return;

  // ---------- the fields of a sign-in form ----------
  const shown = el => { if (!el || !el.isConnected || el.disabled || el.readOnly) return false; const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 10) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  // Whether a person at the screen sees this field: in the page and not beside it, not faded, filtered or masked away by anything around it, its text not
  // of the colour behind it, and nothing laid over it but its own label, an icon or a hint, none of which hides most of it.
  const ink = c => { const m = /^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?\)$/.exec(c); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
  const dims = f => f !== 'none' && [...f.matchAll(/(opacity|brightness|contrast|blur|url)\(([^)]*)\)/g)].some(([, how, much]) => how === 'url' || (how === 'blur' ? parseFloat(much) > 2 : parseFloat(much) < .4 || parseFloat(much) > 4));
  const solid = n => { const s = getComputedStyle(n), c = ink(s.backgroundColor); return !c || c[3] > .3 || s.backgroundImage !== 'none' || /^(img|picture|video|canvas|iframe|object|embed)$/.test(n.localName); };
  const upFrom = el => { const all = []; for (let n = el; n instanceof Element; n = n.parentElement || (n.getRootNode() instanceof ShadowRoot ? n.getRootNode().host : null)) all.push(n); return all; };
  function clear(el, scroll) {
    if (!shown(el)) return false; let there = 1, behind = null; const own = getComputedStyle(el), text = ink(own.webkitTextFillColor || own.color);
    for (const n of upFrom(el)) { const s = getComputedStyle(n), c = ink(s.backgroundColor); there *= Number(s.opacity); if (dims(s.filter) || (s.maskImage && s.maskImage !== 'none')) return false; if (!behind) behind = s.backgroundImage !== 'none' ? 'picture' : c && c[3] > .5 ? c : null; }
    if (there < .4 || (text && text[3] < .3) || (text && Array.isArray(behind) && [0, 1, 2].every(i => Math.abs(text[i] - behind[i]) < 12))) return false;
    if (scroll) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect(), y = r.top + r.height / 2, near = (el.parentElement && el.parentElement.parentElement) || el.parentElement || el;
    const hides = n => { const o = n.getBoundingClientRect(), w = Math.min(r.right, o.right) - Math.max(r.left, o.left), h = Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top); return solid(n) && w > 0 && h > 0 && w * h > .7 * r.width * r.height; };
    return [.3, .5, .65].every(at => {
      const x = r.left + r.width * at; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      const over = el.getRootNode().elementsFromPoint(x, y).filter(n => n.localName !== 'mench-for-chrome'), to = over.indexOf(el);
      return to >= 0 && over.slice(0, to).every(n => (near.contains(n) || n.localName === 'label') && !hides(n));
    });
  }
  // Where a form sends what is typed into it, when that is somebody else's site; '' when it is this one's owner's (the background says whose it is)
  async function elsewhere(field) {
    const f = field.form; if (!f) return ''; const said = n => Element.prototype.getAttribute.call(n, 'formaction'), b = [...f.elements].find(n => n.type === 'submit' && said(n));      // (a field named "getAttribute" would stand in its place)
    let to; try { to = new URL((b && said(b)) || Element.prototype.getAttribute.call(f, 'action') || location.href, document.baseURI); } catch (e) { return ''; }
    if (!/^https?:$/.test(to.protocol) || (to.origin === location.origin)) return '';
    const r = await ask({ type: 'same', to: to.href }); return r && r.same ? '' : to.host;
  }
  const TEXTISH = /^(text|email|tel|)$/i, marked = i => /\b(username|email)\b/.test(i.getAttribute('autocomplete') || ''), noUser = i => !marked(i) && Wx('a field takes no user name', said(i));      // (marked: it says so itself, for a browser to read)
  const said = i => [i.name, i.id, i.placeholder, i.getAttribute('aria-label'), i.getAttribute('autocomplete'), i.type].join(' ');
  const passwords = (root = document) => [...root.querySelectorAll('input[type=password]')].filter(shown);
  const scopeOf = el => el.form || el.closest('form, [role=form], [role=dialog], dialog') || document.body;
  function userFieldFor(pw) {
    const scope = scopeOf(pw), inputs = [...scope.querySelectorAll('input')].filter(i => i !== pw && TEXTISH.test(i.type) && shown(i) && !noUser(i));
    const before = inputs.filter(i => i.compareDocumentPosition(pw) & Node.DOCUMENT_POSITION_FOLLOWING);
    return before.find(marked) || [...before].reverse().find(i => Wx('a field takes a user name', said(i))) || before[before.length - 1] || null;
  }
  // a field asking for a user name with no password beside it yet: the first step of a two-step sign-in
  const loneUsers = () => { if (passwords().length) return []; const all = [...document.querySelectorAll('input')], few = all.length < 40;      // (a page full of fields is no first step: there only what a field says of itself for a browser counts)
    return all.filter(i => TEXTISH.test(i.type) && (i.type === 'email' || /\busername\b/.test(i.getAttribute('autocomplete') || '') || (few && Wx('a field alone takes a user name', said(i)))) && !noUser(i) && shown(i)); };
  // which password fields of a form take a new password: marked so, or the last two of three, or two that are typed alike
  function newFields(pw) {
    const all = passwords(scopeOf(pw));
    if (/new-password/.test(pw.getAttribute('autocomplete') || '')) return all.filter(p => /new-password/.test(p.getAttribute('autocomplete') || ''));
    if (all.length >= 3) return all.slice(-2);
    if (all.length === 2 && Wx('a field takes the new password again', said(all[1]))) return all;
    return [];
  }

  // a field for a sign-in code: marked so, or named so and short
  const card = i => [...scopeOf(i).querySelectorAll('input')].some(x => Wx('a field is about a card', said(x)));      // (the security code of a card is another thing)
  const isCode = i => (/one-time-code/.test(i.getAttribute('autocomplete') || '') || (/^(text|tel|number|)$/i.test(i.type) && Wx('a field takes a sign-in code', said(i)) && !(i.maxLength > 0 && i.maxLength < 6))) && !card(i);

  // ---------- the list under a field ----------
  let box = null, boxFor = null, filled = null, filling = false;      // filled: { id, password } of the last credential put in
  // Whether the member sees what they are about to press. A page can lay this list under something else, fade it, or bring it up under a press meant for
  // another thing. Chrome says whether an element is wholly seen (trackVisibility), and no page can make it say so of one that is not: it has to have been
  // seen for a third of a second before the press, and still be right after it
  function watch(el) {
    let since = 0; const io = new IntersectionObserver(all => { const e = all[all.length - 1]; since = e.isVisible ? since || performance.now() : 0; }, { trackVisibility: true, delay: 100, threshold: [0, .5, 1] }); io.observe(el);
    const now = () => new Promise(done => { const one = new IntersectionObserver(all => { one.disconnect(); done(!!all[all.length - 1].isVisible); }, { trackVisibility: true, delay: 100 }); one.observe(el); });
    return { off: () => io.disconnect(), seen: async () => !!since && performance.now() - since > 330 && await now() && !!since };
  }
  const STYLE = `:host{all:initial} *{box-sizing:border-box;font:14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}b{font-weight:700}
    .m{position:fixed;z-index:2147483647;min-width:260px;max-width:360px;background:var(--bg,Canvas);color:var(--ink,CanvasText);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.18);overflow:hidden}
    .h{display:flex;align-items:center;gap:8px;padding:9px 12px;font-weight:700;font-size:12.5px;color:var(--muted);border-bottom:1px solid var(--line)}
    .h img{width:18px;height:18px}
    button.r{display:flex;align-items:center;gap:10px;width:100%;padding:9px 12px;border:0;background:none;text-align:left;cursor:pointer;color:inherit}
    button.r:hover,button.r:focus-visible{background:var(--hover);outline:none}
    .a{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--ink);color:var(--bg);font-weight:700;font-size:13px}
    .w{min-width:0;display:grid}.w b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.w small{color:var(--muted);font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .k{font-family:ui-monospace,Menlo,monospace;font-size:12.5px}
    .p{padding:12px 14px;display:grid;gap:10px;max-width:320px}.p span{color:var(--muted);font-size:13px}.p div{display:flex;gap:8px;justify-content:flex-end}.p button{border-radius:999px;padding:7px 13px;font-weight:700;cursor:pointer;border:1px solid var(--line);background:none;color:inherit}
    @media (prefers-color-scheme:dark){.m{background:var(--soft,Canvas)}}`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function host(id) { const h = document.createElement('mench-for-chrome'); h.id = id; const root = h.attachShadow({ mode: 'closed' }); (boxFor && boxFor.closest('dialog[open]') || document.documentElement).appendChild(h); return { h, root }; }      // (beside a window that is open over the page nothing takes a press)
  // a page that draws its fields anew leaves the list with none: looked at once things settle, and only while there is a list
  let again = 0; const drawn = new MutationObserver(() => { clearTimeout(again); again = setTimeout(() => { if (box && boxFor && !boxFor.isConnected) close(); }, 300); });
  function close() { if (box) { drawn.disconnect(); if (box.guard) box.guard.off(); box.h.remove(); box = null; boxFor = null; } }
  function place() { if (!box || !boxFor) return; const r = boxFor.getBoundingClientRect(), m = box.root.querySelector('.m'); if (!m) return;
    const below = r.bottom + 6, h = m.offsetHeight, top = below + h > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : below;
    m.style.top = top + 'px'; m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px'; }
  addEventListener('scroll', place, true); addEventListener('resize', place);
  const ROW = (attr, letter, name, under, mono) => '<button type="button" class="r" role="option" ' + attr + '><span class="a">' + letter + '</span><span class="w"><b>' + name + '</b><small' + (mono ? ' class="k"' : '') + '>' + under + '</small></span></button>';
  const LOCK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  let turn = 0;
  const DOTS = '••••••••';
  async function open(field, kind) {
    if (boxFor === field) return; const mine = ++turn, into = field.type === 'password' ? field : kind === 'user' ? passwords(scopeOf(field)).find(p => clear(p)) || null : null;      // (the password field that would be filled too, seen by the member as the list comes up)
    await words(); const matches = await ask({ type: 'matches' });
    if (!matches || !matches.connected || !(matches.open || (matches.shut && kind !== 'new'))) return;
    const strong = kind === 'new' && matches.open ? (await ask({ type: 'strong' }) || {}).password : '', rows = kind === 'new' ? [] : kind === 'code' ? matches.rows.filter(r => r.otp) : matches.rows, codes = kind === 'code' ? await Promise.all(rows.map(r => ask({ type: 'code', id: r.id }))) : [];
    if ((!rows.length && !strong && !matches.shut) || filling || mine !== turn || !field.matches(':focus')) return;      // (filled meanwhile, asked for again, or the member moved on)
    close(); boxFor = field; box = host('mench-list');
    box.root.innerHTML = '<style>' + css + STYLE + '</style><div class="m" role="listbox" aria-label="' + Hx('SayMenchPasswords', "{Mench} passwords") + '"><div class="h"><img src="' + LOGO + '" alt="">' + Hx('SayMenchPasswords', "{Mench} passwords") + '</div>'
      + (matches.shut ? ROW('data-unlock', LOCK, Hx('SayOpenMyPasswords', "Open my passwords"), Hx('SayYouHaveOneForThisSite', "You have one for this {site}")) : '')
      + rows.map((r, i) => ROW('data-id="' + esc(r.id) + '"', esc((r.username || r.title || '?').slice(0, 1).toUpperCase()), kind === 'code' ? esc(String((codes[i] || {}).code || DOTS).replace(/^(\d{3})(\d+)$/, '$1 $2')) : esc(r.username || r.title), kind === 'code' ? Hx('SaySignInCodeOf652o', "Sign-in code of {}", esc(r.username || r.title)) : esc([r.keptFor ? Tx('SaySavedFor94fw', "Saved for {}", r.keptFor) : r.username ? r.title : Tx('SayNoUserName', "No user name"), r.space, into && r.password ? DOTS : ''].filter(Boolean).join(' · ')))).join('')
      + (strong ? ROW('data-strong="' + esc(strong) + '"', '✦', Hx('SayUseAStrongPassword', "Use a strong password"), esc(strong), true) : '') + '</div>';
    const own = box; own.guard = watch(own.root.querySelector('.m')); drawn.observe(document.documentElement, { childList: true, subtree: true });
    own.root.addEventListener('mousedown', e => e.preventDefault());           // the field keeps the focus
    own.root.addEventListener('click', async e => {
      const pick = e.target.closest('[data-id]'), gen = e.target.closest('[data-strong]'), lock = e.target.closest('[data-unlock]'), any = e.target.closest('[data-anyway]'); if (e.target.closest('[data-no]')) return close();
      if (!e.isTrusted || !(pick || gen || lock || any)) return;
      if (lock) { close(); return void ask({ type: 'unlock' }); }                  // (nothing is handed over by it: the window that opens asks for the passkey)
      if (!(await own.guard.seen())) { close(); return void ask({ type: 'unsure' }); }
      if (gen) { const p = gen.dataset.strong; for (const f of newFields(field).length ? newFields(field) : [field]) setValue(f, p); return close(); }
      const id = (pick || any).dataset.id || any.dataset.anyway;
      if (kind === 'code') { const c = await ask({ type: 'code', id, put: true }); close(); if (c && c.code) { setValue(field, c.code); field.focus(); } return; }
      const to = any ? '' : await elsewhere(field.type === 'password' ? field : passwords(scopeOf(field))[0] || field);
      if (to) { own.root.querySelector('.m').innerHTML = '<div class="h"><img src="' + LOGO + '" alt="">' + Hx('SayThisFormSendsToAnotherSite', "This {form} sends to another {site}") + '</div><div class="p"><span>' + Hx('SayWhatIsFilledInHereGoesToNotTo7t87', "What is filled in here goes to {}, not to {}.", '<b>' + esc(to) + '</b>', '<b>' + esc(location.host) + '</b>') + '</span><div><button type="button" data-no>' + Hx('SayDontFillItIn46wx', "Don't fill it in") + '</button><button type="button" data-anyway="' + esc(id) + '">' + Hx('SayFillItInAllTheSame', "Fill it in all the same") + '</button></div></div>'; place(); return; }
      const c = await ask({ type: 'fill', id }); close(); if (c && !c.error && !c.asks) fillInto(field, c, id, into);      // (asks: their passkey is asked for first, and the window that does fills it in)
    });
    place();
  }
  function setValue(input, value) {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    input.focus(); set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  // `into`: the password field the member was told of. What is seen is settled before anything is typed: a page hears each field as it is filled
  function fillInto(field, c, id, into) {
    filling = true; setTimeout(() => { filling = false; }, 400);
    const pw = into && into.isConnected ? into : null, user = field.type === 'password' ? userFieldFor(field) : field, both = !!pw && !!c.password && clear(pw, true), name = !!user && !!c.username && clear(user, true);
    if (name) setValue(user, c.username);
    if (both && clear(pw)) setValue(pw, c.password);
    if (!pw && c.username) try { sessionStorage.setItem('menchUser', c.username); } catch (e) { /* kept for this step only */ }
    filled = { id, password: c.password };
    (pw || user || field).focus();
  }
  const kindOf = el => isCode(el) && el.type !== 'password' ? 'code' : el.type === 'password' ? (newFields(el).includes(el) ? 'new' : 'current') : 'user';
  const wanted = el => el instanceof HTMLInputElement && shown(el) && (el.type === 'password' || isCode(el) || (TEXTISH.test(el.type) && (passwords().some(p => userFieldFor(p) === el) || loneUsers().includes(el))));
  const came = el => { if (wanted(el) && !el.value) open(el, kindOf(el)); else if (!(box && box.h.contains(el))) close(); };
  document.addEventListener('focusin', e => { const el = e.composedPath()[0]; if (told || !(el instanceof HTMLInputElement)) return came(el); know().then(() => { if (el.matches(':focus')) came(el); }); }, true);      // an empty field offers by itself; a filled one when it is clicked
  document.addEventListener('mousedown', e => { if (box && !e.composedPath().includes(box.h) && e.composedPath()[0] !== boxFor) close(); }, true);
  document.addEventListener('click', e => { const el = e.composedPath()[0]; if (el !== boxFor && wanted(el)) open(el, kindOf(el)); }, true);      // a field that had the focus before this script came
  document.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') close(); }, true);
  document.addEventListener('input', e => { if (box && e.isTrusted && e.composedPath()[0] === boxFor) close(); }, true);      // typing, not choosing: the list steps aside
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg && msg.on && msg.on !== location.origin) return void reply({ ok: false });      // (meant for the page that was here before)
    if (msg && msg.type === 'fillNow') { Promise.resolve(know()).then(() => { const f = 'code' in msg ? codeField() : passwords().find(p => clear(p, true)) || loneUsers().find(p => clear(p, true)), ok = !!f && (!('code' in msg) || (!!msg.code && clear(f, true))); close(); if (ok && msg.code) { setValue(f, msg.code); f.focus(); } else if (ok) fillInto(f, msg, msg.id, f.type === 'password' ? f : null); reply({ ok }); }); return true; }
    if (msg && msg.type === 'signIn') { signIn(msg).then(reply, () => reply({ ok: false })); return true; }
    if (msg && msg.type === 'typed') prompt();                                    // a frame of this page's own site heard one sent
    if (msg && msg.type === 'kept' && bar) kept(msg);
    if (msg && msg.type === 'opened') { const el = document.activeElement; close(); if (wanted(el)) open(el, kindOf(el)); }
  });

  // ---------- an AI model that signs in, with its member's yes (asks.js) ----------
  // While a sign-in form is in front, the background hears every few seconds that there is one, and what it asks for
  const codeField = () => [...document.querySelectorAll('input')].find(i => shown(i) && i.type !== 'password' && !i.value && isCode(i)), known = () => passwords().find(p => !newFields(p).includes(p) && !p.value);
  const wants = () => known() ? 'password' : codeField() ? 'code' : loneUsers().some(i => !i.value) ? 'user' : ''; let turns = 0, off = 0;
  async function form() { if (!told && !document.hidden && document.querySelector('input')) await know(); const has = document.hidden ? '' : wants(); if (has) { const r = await ask({ type: 'form', has }); if ((!r || !r.on) && ++off > 2) return; } if (++turns < 240) setTimeout(form, 2500); }
  setTimeout(form, 700);
  // They said yes: what the form asks for is filled in and sent at once, each once. A password that is still there a moment later is taken out again, so that there is nothing to read for whoever drives this browser
  async function signIn({ id, username, password, code, did }) {
    await know(); const pw = did.includes('password') ? null : known(), one = pw || did.includes('code') ? null : codeField(), user = pw ? userFieldFor(pw) : one || did.length ? null : loneUsers().find(i => !i.value), field = pw || one || user, out = [];
    if (!field || !clear(field, true) || (pw && !password) || (one && !code) || (!pw && !one && !username)) return { ok: false }; const to = await elsewhere(field); if (to) return { ok: false, to };
    close(); filling = true; setTimeout(() => { filling = false; }, 400);
    if (one) { setValue(one, code); out.push('code'); }
    if (user && username && clear(user, true)) { setValue(user, username); out.push('user'); }
    if (pw && clear(pw, true)) { setValue(pw, password); out.push('password'); filled = { id, password }; setTimeout(() => { if (pw.isConnected && pw.value === password) setValue(pw, ''); }, 4000); } else if (pw) return { ok: false };
    setTimeout(() => press(field), 120); return { ok: true, did: out };
  }
  // the button that sends it: of the form's own, one that says so first, and never one that leads to another way in
  const label = b => (b.innerText || b.value || b.getAttribute('aria-label') || '').slice(0, 60), sends = b => Wx('a button sends a sign-in', label(b));
  function press(field) {
    const all = [...scopeOf(field).querySelectorAll('button, input[type=submit], input[type=button], [role=button]')].filter(b => shown(b) && !Wx('a button leads to another way in', label(b))), after = all.filter(b => field.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const b = after.find(n => n.type === 'submit' && sends(n)) || after.find(sends) || (field.form ? all.find(n => n.type === 'submit' && n.form === field.form) : null); if (b) b.click(); else if (field.form) field.form.requestSubmit();
  }

  // ---------- a password typed and sent ----------
  let last = 0;
  function sent(from) {
    const pws = passwords(from ? scopeOf(from) : document).filter(p => p.value);
    if (!pws.length) {                                      // a first step: the user name is kept for the step with the password
      const u = loneUsers().find(i => i.value); if (u) try { sessionStorage.setItem('menchUser', u.value.trim().slice(0, 500)); } catch (e) { /* not kept */ }
      return;
    }
    if (Date.now() - last < 1500) return; last = Date.now();
    const fresh = newFields(pws[0]).filter(p => p.value), kind = fresh.length ? 'new' : 'login';
    const password = (fresh.length ? fresh[fresh.length - 1] : pws[0]).value, user = userFieldFor(pws[0]);
    let username = user && user.value ? user.value.trim() : ''; if (!username) try { username = sessionStorage.getItem('menchUser') || ''; } catch (e) { /* none */ }
    ask({ type: 'captured', username, password, kind, filled: filled && filled.id, same: !!filled && filled.password === password });
    if (top) setTimeout(prompt, 1200);                      // a page that signs in without leaving it asks here
  }
  document.addEventListener('submit', e => sent(e.target), true);
  document.addEventListener('click', e => {
    const b = e.composedPath().find(n => n instanceof Element && n.matches('button, input[type=submit], input[type=button], [role=button]'));
    if (!b) return; const scope = scopeOf(b);
    if (passwords(scope).some(p => p.value) || (b.type === 'submit' && loneUsers().some(i => i.value)) || sends(b)) sent(b);
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement && (e.target.type === 'password' || loneUsers().includes(e.target))) sent(e.target); }, true);

  // ---------- asking to save or update ----------
  let bar = null;
  // it was kept, or it was not: said where the question stood, and gone after a moment
  function kept(r, updated) {
    if (r.ok === false) { bar.root.querySelector('.d').textContent = r.error; return; }
    bar.root.querySelector('.m').innerHTML = '<div class="t"><img src="' + LOGO + '" alt=""><b>' + (updated || r.found === 'changed' ? Hx('SayUpdatedInMench0u6c', "Updated in {Mench}") : Hx('SaySavedToMench6kok', "Saved to {Mench}")) + '</b></div>';
    setTimeout(() => { if (bar) { bar.h.remove(); bar = null; } }, 2200);
  }
  async function prompt() {
    if (bar) return;
    const p = await ask({ type: 'pending' }); if (!p || bar) return;
    await words(); if (bar) return;
    bar = host('mench-ask');
    const update = p.found === 'changed';
    bar.root.innerHTML = '<style>' + css + STYLE + `.m{top:16px;right:16px;width:340px;padding:14px;display:grid;gap:10px}.t{display:flex;gap:10px;align-items:center}.t img{width:28px;height:28px}.t b{font-size:15px}
      .d{color:var(--muted);font-size:13px}label{display:grid;gap:4px;font-size:12.5px;color:var(--muted)}input{font:14px system-ui,sans-serif;padding:8px 10px;border:1px solid var(--line);border-radius:10px;color:inherit;background:transparent;width:100%}
      .b{display:flex;gap:8px;justify-content:flex-end;align-items:center}.b button{border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;border:1px solid var(--line);background:none;color:inherit}.b .y{background:var(--ink);color:var(--bg);border-color:var(--ink)}
      .n{margin-right:auto;border:0!important;padding:8px 0!important;font-weight:500!important;color:var(--muted)!important;font-size:12.5px!important}</style>`
      + '<div class="m" role="dialog" aria-label="' + Hx('SayMench', "{Mench}") + '"><div class="t"><img src="' + LOGO + '" alt=""><b>' + (update ? Hx('SayUpdateYourPasswordInMench75mv', "Update your password in {Mench}?") : Hx('SaySaveThisPasswordToMench0tnj', "Save this password to {Mench}?")) + '</b></div>'
      + '<div class="d">' + (update ? Hx('SayMenchKeepsAnotherPasswordForOnReplaceItWithT1srl', "{Mench} keeps another password for {} on {}. Replace it with the one you just used?", '<b>' + esc(p.username) + '</b>', esc(p.host)) + (p.space ? ' ' + Hx('SayItChangesForEverybodyWhoSharesItIn351p', "It changes for everybody who shares it in {}.", '<b>' + esc(p.space) + '</b>') : '') : Hx('SayForItIsKeptInYourMenchVaultAndOfferedHereNex8qob', "For {}. It is kept in your {Mench} {vault} and offered here next time.", esc(p.host))) + '</div>'
      + (update ? '' : '<label>' + Hx('SayUserName', "User name") + '<input name="u" value="' + esc(p.username) + '" autocomplete="off" spellcheck="false"></label>')
      + '<div class="b">' + (update ? '' : '<button type="button" class="n" data-c="never">' + (p.set ? Hx('SayNeverForThisSite', "Never for this site") : Hx('SayDontAskAgain4ark', "Don't ask again")) + '</button>') + '<button type="button" data-c="later">' + Hx('SayNotNow', "Not now") + '</button><button type="button" class="y" data-c="' + (update ? 'update' : 'save') + '">' + (update ? Hx('SayUpdate', "Update") : Hx('SaySave', "Save")) + '</button></div></div>';
    bar.root.addEventListener('click', async e => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const u = bar.root.querySelector('input[name=u]'), r = await ask({ type: 'answer', choice: b.dataset.c, username: u ? u.value.trim() : undefined });
      if (r && r.waits) { bar.root.querySelector('.b').remove(); bar.root.querySelector('.d').textContent = Tx('SayOpenYourVaultInTheWindowThatCameUpAndItIsSav9h5x', "Open your {vault} in the window that came up, and it is saved."); return; }
      if (r && (r.ok === false ? r.error : b.dataset.c === 'save' || b.dataset.c === 'update')) return kept(r, b.dataset.c === 'update');
      bar.h.remove(); bar = null;
    });
  }
  if (top) prompt();
})();
