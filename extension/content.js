// Mench for Chrome: the script in every site. It finds sign-in forms, offers the credentials the member's vault keeps for
// the site when a field is chosen, fills one in when the member picks it, notices a password typed and sent, and asks the
// member, on the page that comes next, whether to save it or update the one the vault keeps. On the Mench site itself it is
// also how the app's page hands this browser its key. Nothing is filled in by itself, and nothing is saved unasked.
(() => {
  if (window.__menchForChrome) return; window.__menchForChrome = true;
  const ask = msg => new Promise(done => { try { chrome.runtime.sendMessage(msg, r => { void chrome.runtime.lastError; done(r ?? null); }); } catch (e) { done(null); } });
  const LOGO = chrome.runtime.getURL('icons/icon.svg');
  // what it says in a page, as words.js has it: a script in a page cannot read that file, so the background hands it the words
  let now = {};
  const words = async () => { now = (await ask({ type: 'words' })) || {}; };
  const plain = text => String(text).replace(/\{\[?([A-Za-z@][^{}\]]*)\]?\}/g, '$1');      // {credential}: what Mench calls that thing, said as it is written here
  const spoken = (text, values, as) => { const parts = String(text).split('{}'); return parts.map((part, i) => as(part) + (i < parts.length - 1 ? String(values[i] ?? '') : '')).join(''); };
  const Tx = (handle, text, ...values) => spoken(plain(now[handle] || text), values, s => s), Hx = (handle, text, ...values) => spoken(plain(now[handle] || text), values, esc);

  // ---------- on the Mench site: the app's page and this browser ----------
  // Listening from the first moment (the page may ask before this script knows which site is Mench), answering only there
  const mench = ask({ type: 'server' }).then(base => !!base && location.origin === String(base).replace(/\/+$/, ''));      // (the background reads it: defaults.json is not open to a page's script)
  window.addEventListener('message', async e => {
    if (e.source !== window || e.origin !== location.origin || !e.data || typeof e.data.menchExt !== 'string' || e.data.menchExt.endsWith(':re') || e.data.menchExt === 'ready' || !(await mench)) return;
    const { menchExt: what, id } = e.data, back = data => window.postMessage({ menchExt: what + ':re', id, ...data }, location.origin);
    if (what === 'hello') back((await ask({ type: 'hello' })) || {});
    else if (what === 'pair') { const r = await ask({ type: 'pair', nonce: e.data.nonce, token: e.data.token, member: e.data.member }); back({ ok: !!(r && r.ok), error: r && r.error }); }
    else if (what === 'start') { const r = await ask({ type: 'start' }); back({ ok: !!(r && r.ok) }); }
  });
  mench.then(yes => { if (yes) window.postMessage({ menchExt: 'ready' }, location.origin); });      // a page that asked before this script came asks again

  if (!/^https?:$/.test(location.protocol)) return;

  // ---------- the fields of a sign-in form ----------
  const shown = el => { if (!el || !el.isConnected || el.disabled || el.readOnly) return false; const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 10) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const TEXTISH = /^(text|email|tel|)$/i, USERISH = /user|e-?mail|login|account|phone|mobile|identifier|handle|member|customer|signin/i, NOTUSER = /search|captcha|code|otp|coupon|promo|zip|postal|city|address|first|last|company/i;
  const said = i => [i.name, i.id, i.placeholder, i.getAttribute('aria-label'), i.getAttribute('autocomplete'), i.type].join(' ');
  const passwords = (root = document) => [...root.querySelectorAll('input[type=password]')].filter(shown);
  const scopeOf = el => el.form || el.closest('form, [role=form], [role=dialog], dialog') || document.body;
  function userFieldFor(pw) {
    const scope = scopeOf(pw), inputs = [...scope.querySelectorAll('input')].filter(i => i !== pw && TEXTISH.test(i.type) && shown(i) && !NOTUSER.test(said(i)));
    const before = inputs.filter(i => i.compareDocumentPosition(pw) & Node.DOCUMENT_POSITION_FOLLOWING);
    return before.find(i => /\b(username|email)\b/.test(i.getAttribute('autocomplete') || '')) || [...before].reverse().find(i => USERISH.test(said(i))) || before[before.length - 1] || null;
  }
  // a field asking for a user name with no password beside it yet: the first step of a two-step sign-in
  const loneUsers = () => passwords().length ? [] : [...document.querySelectorAll('input[autocomplete~=username], input[autocomplete~=email][name*=user i], input[type=email], input[name*=login i], input[id*=login i]')].filter(i => shown(i) && TEXTISH.test(i.type) && !NOTUSER.test(said(i)));
  // which password fields of a form take a new password: marked so, or the last two of three, or two that are typed alike
  function newFields(pw) {
    const all = passwords(scopeOf(pw));
    if (/new-password/.test(pw.getAttribute('autocomplete') || '')) return all.filter(p => /new-password/.test(p.getAttribute('autocomplete') || ''));
    if (all.length >= 3) return all.slice(-2);
    if (all.length === 2 && /confirm|repeat|again|retype|verify|new/i.test(said(all[1]))) return all;
    return [];
  }

  // ---------- the list under a field ----------
  let box = null, boxFor = null, matches = null, filled = null, filling = false;      // filled: { id, password } of the last credential put in
  const STYLE = `:host{all:initial} *{box-sizing:border-box;font:14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}b{font-weight:700}
    .m{position:fixed;z-index:2147483647;min-width:260px;max-width:360px;background:#fff;color:#000;border:1px solid #e7e9ec;border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.18);overflow:hidden}
    .h{display:flex;align-items:center;gap:8px;padding:9px 12px;font-weight:700;font-size:12.5px;color:#5d6673;border-bottom:1px solid #e7e9ec}
    .h img{width:18px;height:18px}
    button.r{display:flex;align-items:center;gap:10px;width:100%;padding:9px 12px;border:0;background:none;text-align:left;cursor:pointer;color:inherit}
    button.r:hover,button.r:focus-visible{background:#f0f1f3;outline:none}
    .a{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#000;color:#fff;font-weight:700;font-size:13px}
    .w{min-width:0;display:grid}.w b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.w small{color:#5d6673;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .k{font-family:ui-monospace,Menlo,monospace;font-size:12.5px}
    @media (prefers-color-scheme:dark){.m{background:#121418;color:#f2f3f5;border-color:#262a30}.h{border-color:#262a30;color:#8b95a3}button.r:hover,button.r:focus-visible{background:#181b20}.a{background:#f2f3f5;color:#000}.w small{color:#8b95a3}}`;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function host(id) { const h = document.createElement('mench-for-chrome'); h.id = id; const root = h.attachShadow({ mode: 'closed' }); document.documentElement.appendChild(h); return { h, root }; }
  function close() { if (box) { box.h.remove(); box = null; boxFor = null; } }
  function place() { if (!box || !boxFor) return; const r = boxFor.getBoundingClientRect(), m = box.root.querySelector('.m'); if (!m) return;
    const below = r.bottom + 6, h = m.offsetHeight, top = below + h > innerHeight && r.top - h - 6 > 0 ? r.top - h - 6 : below;
    m.style.top = top + 'px'; m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px'; }
  addEventListener('scroll', place, true); addEventListener('resize', place);
  async function open(field, kind) {
    if (boxFor === field) return;
    if (!matches) { await words(); matches = await ask({ type: 'matches' }); }
    if (!matches || !matches.connected || !matches.open) return;
    const rows = kind === 'new' ? [] : matches.rows, strong = kind === 'new' ? (await ask({ type: 'strong' }) || {}).password : '';
    if ((!rows.length && !strong) || filling || !field.matches(':focus')) return;      // (filled meanwhile, or the member moved on)
    close(); box = host('mench-list'); boxFor = field;
    box.root.innerHTML = '<style>' + STYLE + '</style><div class="m" role="listbox" aria-label="' + Hx('SayMenchPasswords', "{Mench} passwords") + '"><div class="h"><img src="' + LOGO + '" alt="">' + Hx('SayMenchPasswords', "{Mench} passwords") + '</div>'
      + rows.map(r => '<button type="button" class="r" role="option" data-id="' + esc(r.id) + '"><span class="a">' + esc((r.username || r.title || '?').slice(0, 1).toUpperCase()) + '</span><span class="w"><b>' + esc(r.username || r.title) + '</b><small>' + esc(r.keptFor ? Tx('SaySavedFor94fw', "Saved for {}", r.keptFor) : r.username ? r.title : Tx('SayNoUserName', "No user name")) + '</small></span></button>').join('')
      + (strong ? '<button type="button" class="r" data-strong="' + esc(strong) + '"><span class="a">✦</span><span class="w"><b>' + Hx('SayUseAStrongPassword', "Use a strong password") + '</b><small class="k">' + esc(strong) + '</small></span></button>' : '') + '</div>';
    box.root.addEventListener('mousedown', e => e.preventDefault());           // the field keeps the focus
    box.root.addEventListener('click', async e => {
      const pick = e.target.closest('[data-id]'), gen = e.target.closest('[data-strong]');
      if (pick) { const c = await ask({ type: 'fill', id: pick.dataset.id }); close(); if (c && !c.error) fillInto(field, c, pick.dataset.id); }
      if (gen) { const p = gen.dataset.strong; for (const f of newFields(field).length ? newFields(field) : [field]) setValue(f, p); close(); }
    });
    place();
  }
  function setValue(input, value) {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    input.focus(); set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function fillInto(field, c, id) {
    filling = true; setTimeout(() => { filling = false; }, 400);
    const pw = field.type === 'password' ? field : passwords(scopeOf(field))[0] || null, user = field.type === 'password' ? userFieldFor(field) : field;
    if (user && c.username) setValue(user, c.username);
    if (pw && c.password) setValue(pw, c.password);
    if (!pw && c.username) try { sessionStorage.setItem('menchUser', c.username); } catch (e) { /* kept for this step only */ }
    filled = { id, password: c.password };
    (pw || user || field).focus();
  }
  const kindOf = el => el.type === 'password' ? (newFields(el).includes(el) ? 'new' : 'current') : 'user';
  const wanted = el => el instanceof HTMLInputElement && shown(el) && (el.type === 'password' || (TEXTISH.test(el.type) && (passwords().some(p => userFieldFor(p) === el) || loneUsers().includes(el))));
  document.addEventListener('focusin', e => { const el = e.composedPath()[0]; if (wanted(el) && !el.value) open(el, kindOf(el)); else if (!(box && box.h.contains(el))) close(); }, true);      // an empty field offers by itself; a filled one when it is clicked
  document.addEventListener('mousedown', e => { if (box && !e.composedPath().includes(box.h) && e.composedPath()[0] !== boxFor) close(); }, true);
  document.addEventListener('click', e => { const el = e.composedPath()[0]; if (el !== boxFor && wanted(el)) open(el, kindOf(el)); }, true);      // a field that had the focus before this script came
  document.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') close(); }, true);
  document.addEventListener('input', e => { if (box && e.isTrusted && e.composedPath()[0] === boxFor) close(); }, true);      // typing, not choosing: the list steps aside
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg && msg.type === 'fillNow') { const f = passwords()[0] || loneUsers()[0]; if (f) fillInto(f, msg, msg.id); reply({ ok: !!f }); }
  });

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
    setTimeout(prompt, 1200);                               // a page that signs in without leaving it asks here
  }
  const SENDS = /log ?in|sign ?in|sign ?on|continue|next|submit|sign ?up|join|create|register|save|update|change|reset|confirm|enter|go\b/i;
  document.addEventListener('submit', e => sent(e.target), true);
  document.addEventListener('click', e => {
    const b = e.composedPath().find(n => n instanceof Element && n.matches('button, input[type=submit], input[type=button], [role=button]'));
    if (!b) return; const scope = scopeOf(b);
    if (passwords(scope).some(p => p.value) || (b.type === 'submit' && loneUsers().some(i => i.value)) || SENDS.test((b.innerText || b.value || b.getAttribute('aria-label') || '').slice(0, 60))) sent(b);
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement && (e.target.type === 'password' || loneUsers().includes(e.target))) sent(e.target); }, true);

  // ---------- asking to save or update ----------
  let bar = null;
  async function prompt() {
    if (bar) return;
    const p = await ask({ type: 'pending' }); if (!p || bar) return;
    await words(); if (bar) return;
    bar = host('mench-ask');
    const update = p.found === 'changed';
    bar.root.innerHTML = '<style>' + STYLE + `.m{top:16px;right:16px;width:340px;padding:14px;display:grid;gap:10px}.t{display:flex;gap:10px;align-items:center}.t img{width:28px;height:28px}.t b{font-size:15px}
      .d{color:#5d6673;font-size:13px}label{display:grid;gap:4px;font-size:12.5px;color:#5d6673}input{font:14px system-ui,sans-serif;padding:8px 10px;border:1px solid #e7e9ec;border-radius:10px;color:inherit;background:transparent;width:100%}
      .b{display:flex;gap:8px;justify-content:flex-end;align-items:center}.b button{border-radius:999px;padding:8px 14px;font-weight:700;cursor:pointer;border:1px solid #e7e9ec;background:none;color:inherit}.b .y{background:#000;color:#fff;border-color:#000}
      .n{margin-right:auto;border:0!important;padding:8px 0!important;font-weight:500!important;color:#5d6673!important;font-size:12.5px!important}
      @media (prefers-color-scheme:dark){.d,label,.n{color:#8b95a3!important}input,.b button{border-color:#262a30}.b .y{background:#f2f3f5;color:#000;border-color:#f2f3f5}}</style>`
      + '<div class="m" role="dialog" aria-label="' + Hx('SayMench', "{Mench}") + '"><div class="t"><img src="' + LOGO + '" alt=""><b>' + (update ? Hx('SayUpdateYourPasswordInMench75mv', "Update your password in {Mench}?") : Hx('SaySaveThisPasswordToMench0tnj', "Save this password to {Mench}?")) + '</b></div>'
      + '<div class="d">' + (update ? Hx('SayMenchKeepsAnotherPasswordForOnReplaceItWithT1srl', "{Mench} keeps another password for {} on {}. Replace it with the one you just used?", '<b>' + esc(p.username) + '</b>', esc(p.host)) : Hx('SayForItIsKeptInYourMenchVaultAndOfferedHereNex8qob', "For {}. It is kept in your {Mench} {vault} and offered here next time.", esc(p.host))) + '</div>'
      + (update ? '' : '<label>' + Hx('SayUserName', "User name") + '<input name="u" value="' + esc(p.username) + '" autocomplete="off" spellcheck="false"></label>')
      + '<div class="b">' + (update ? '' : '<button type="button" class="n" data-c="never">' + Hx('SayNeverForThisSite', "Never for this site") + '</button>') + '<button type="button" data-c="later">' + Hx('SayNotNow', "Not now") + '</button><button type="button" class="y" data-c="' + (update ? 'update' : 'save') + '">' + (update ? Hx('SayUpdate', "Update") : Hx('SaySave', "Save")) + '</button></div></div>';
    bar.root.addEventListener('click', async e => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const u = bar.root.querySelector('input[name=u]'), r = await ask({ type: 'answer', choice: b.dataset.c, username: u ? u.value.trim() : undefined });
      if ((b.dataset.c === 'save' || b.dataset.c === 'update') && r && r.ok) { bar.root.querySelector('.m').innerHTML = '<div class="t"><img src="' + LOGO + '" alt=""><b>' + (b.dataset.c === 'update' ? Hx('SayUpdatedInMench0u6c', "Updated in {Mench}") : Hx('SaySavedToMench6kok', "Saved to {Mench}")) + '</b></div>'; matches = null; setTimeout(() => { if (bar) { bar.h.remove(); bar = null; } }, 2200); return; }
      if (r && r.ok === false && r.error) { bar.root.querySelector('.d').textContent = r.error; return; }
      bar.h.remove(); bar = null;
    });
  }
  prompt();

  // a page drawn after it loaded (a sign-in window that opens later) is looked at again, once things settle
  let again = 0;
  new MutationObserver(() => { clearTimeout(again); again = setTimeout(() => { if (box && boxFor && !boxFor.isConnected) close(); }, 300); }).observe(document.documentElement, { childList: true, subtree: true });
})();
