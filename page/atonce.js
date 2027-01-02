  // https://mench.com/@3898679 Interface
  /* ---------- at once ----------
     What somebody changes shows the moment they press, and the server is told behind it. A press that waits for the server to answer, and for a list to be read again after that, is as slow as the two together.

       atOnce({ on, part, show, lay, counts, to, body, yes, no, again })      gives a promise of whether it was written

     on      what is changed, such as 'task/cleanunit12', or a list of all it touches. Changes of one thing are told in the order they were made, each once the one before it was answered, since each is made on top of
             that one. Those of several things are told side by side, LANES of them at a time
     part    which part of it, such as 'due'. One that still waits to be told is not told any more once the same part is changed again: whoever tries three days in a row sees each, and Mench is not told all
     show    draws it: called at once with true, and with false as it is taken back
     lay     does the change to a reading of the server: lay(reading, kind). Whatever a page reads goes through `laid`, which does to it what the server knew nothing of when that reading began. So a reading that
             comes too late never takes back what was just done
     counts  what it does to the numbers of the left menu, by their entry, such as { tasks: -1 } (page/menucount.js)
     to      the address it is told at, and body what it is told: or a function that gives it as it leaves, or null where nothing is left to tell
     yes     what follows once it is written, with the answer, which stays on the change as `got`
     no      what follows where the server says no, with its answer, or was not reached, with null. It gives true where nothing more is to be said; otherwise the reason stands at the foot of the page
     again   where the server was not reached it is told again by itself, before it is taken back: it is done once, however often it arrives (post, page/start.js). false is for what leaves Mench, an answer to a guest
             or a payment: that is told once, since another service may have done it already where the server that asked for it is gone
     joins   several of these, of one thing and to one address, may be told in one request (the fields of a task). It is asked as the page is left alone, when none of them can wait for the one before it
     first   what it waits for before it can be told, such as a photo that is still on its way: a promise of '', or of why it cannot be told after all
     quiet   it says by itself how it stands, as a message does with its clock: the page does not say "Saved" of it

     Nothing is decided here. Who may change what is the server's to say, and what it refuses is put back as it was, with its reason. What nobody can know before the server answers (whether a code is right, what
     a payment comes to, what an AI model says) is no change of this kind: the page waits for it, and says that it does. */
  const LANES = 4, TRIES = [1000, 3000, 7000], KEPT = 2000;      // how many are told at a time; how long after it did not arrive one is told again, in ms; and how many that were told are kept, to be laid over a reading from before them
  const undone = [], telling = { lanes: 0, says: 0, wrote: false, until: 0 };      // undone: what was changed here and a reading may not know of yet, in the order it was changed: { ...as above, at, left, told, got, ends }
  const things = c => [].concat(c.on), untold = on => undone.some(c => !c.told && (!on || things(c).includes(on))), changedSince = began => undone.some(c => !c.told || c.told > began);
  const laid = (kind, reading, began, only) => { for (const c of undone) if (c.lay && (c.told ? c.told > began : !only || c === only)) c.lay(reading, kind); return reading; };      // only: as the server has it once this one is told, without the ones that wait behind it
  // A page that was drawn from a reading that began before them: what was changed here shows on it too, where it is the page that shows it (show) and nothing it was made of (lay)
  const shownOver = began => { for (const c of undone) if (c.show && !c.lay && (!c.told || c.told > began)) c.show(true); };
  function atOnce(c) {
    const i = c.part ? undone.findIndex(x => x.part === c.part && String(x.on) === String(c.on) && !x.left) : -1, [had] = i < 0 ? [] : undone.splice(i, 1);
    Object.assign(c, { at: had ? had.at : Date.now(), left: 0, told: 0, ends: had ? had.ends : [], saw: saw.says }); undone.push(c);
    const done = new Promise(end => c.ends.push(end)); try { if (c.show) c.show(true); } finally { tellNext(); } return done;
  }
  function tellNext() {
    const taken = new Set(); for (const c of [...undone]) { if (c.told) continue; if (!c.left && !things(c).some(x => taken.has(x)) && telling.lanes < LANES) tellIt([c]); for (const x of things(c)) taken.add(x); }
    tellSays();
  }
  const tellsOf = (c, whole) => (typeof c.body === 'function' ? c.body(c, whole) : c.body);      // whole: with all that waits behind it of the same thing, since nothing is told after it
  async function tellIt(these, body) {      // (several are told in one request only as the page is left, below)
    const [c] = these; for (const x of these) x.left = Date.now(); telling.lanes++; const why = c.first ? await c.first : ''; if (body === undefined && !why) body = tellsOf(c);
    let r = why ? { error: why } : { ok: true }; const how = { ...((JSON.stringify(body) || '').length < 30000 ? { keepalive: true } : {}), saw: c.saw };      // (it arrives even where the page is left meanwhile; a browser sends no more than so much that way)
    if (body && !why) for (let i = 0; ; i++) { r = await post(c.to, body, how).catch(() => null); if (r || these.some(x => x.again === false) || i >= TRIES.length) break; await new Promise(go => setTimeout(go, TRIES[i])); } else await null;
    telling.lanes--; const ok = !!(r && r.ok); telling.wrote = ok && (telling.wrote || these.some(x => !x.quiet)); for (const x of these) { if (ok) Object.assign(x, { told: Date.now(), got: r }); else undone.splice(undone.indexOf(x), 1); }
    for (const x of these) try { if (!ok) tellNot(x, r); else if (x.yes) x.yes(r); } catch (e) { console.error(e); broke(e); } finally { for (const end of x.ends) end(ok); }
    if (undone.length > KEPT) { const i = undone.findIndex(x => x.told); if (i >= 0) undone.splice(i, 1); }
    stale = true; tellNext();      // (what the server makes of it is read with the next beat, and drawn where it is something else: page/current.js)
  }
  // it was refused, or did not arrive: taken back, under what was changed of the same thing since, and the reason is said
  function tellNot(c, r) {
    if (c.show) { c.show(false); for (const x of undone) if (!x.told && x.show && x.show !== c.show && things(x).some(o => things(c).includes(o))) x.show(true); }
    if (!(c.no && c.no(r))) toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
  }
  // At the top of the page, where what was done is said (toast), stands that it was saved, for a moment, once nothing is on its way any more; and that something still is, where it has waited for a while, for whoever is about to leave
  function tellSays() {
    clearTimeout(telling.says); const now = Date.now(), c = undone.find(x => !x.told), left = c ? 4000 - (now - c.at) : 0; if (!c && telling.wrote) Object.assign(telling, { wrote: false, until: now + 1800 });
    const says = c ? (left > 0 ? '' : Tx('SaySaving9f5e', "Saving…")) : now < telling.until ? Tx('SaySaved', "Saved") : '', next = c ? left : telling.until - now; if (next > 0) telling.says = setTimeout(tellSays, next);
    let p = $('saving'); if (!says) { if (p) p.remove(); return; } if (p) { if (p.textContent !== says) p.textContent = says; return; }
    p = document.createElement('p'); p.id = 'saving'; p.className = 'toast onway'; p.setAttribute('role', 'status'); p.textContent = says; document.body.appendChild(p); if (p.showPopover && document.querySelector('dialog[open]')) { p.popover = 'manual'; p.showPopover(); }
  }
  // The page is left: what still waits is told now. Several that join go in one request, with the one that is on its way already, so that whichever of the two is written last says them all
  addEventListener('pagehide', () => {
    const left = undone.filter(x => !x.told), rest = new Set(left.filter(x => !x.left));
    for (const c of rest) { const all = c.joins ? left.filter(x => x.joins && x.to === c.to && String(x.on) === String(c.on)) : [c], these = all.filter(x => rest.has(x)), asks = all.map(x => tellsOf(x, true)).filter(Boolean); these.forEach(x => rest.delete(x)); tellIt(these, asks.length ? Object.assign({}, ...asks) : null); }
  });

  /* ---------- a page that is arrived at ----------
     readBehind(name, path) is what the page `name` asks as it is opened, or turned to another part of it such as another month: answered from what it read here before, where it did within the hour, so that the page stands with the
     press. It is read again behind that, and drawn where it reads differently (syncNow, page/current.js). Gives { r, at }: the answer, and when it was asked for, so that what was changed here since is laid over it. A page that
     lays nothing over what it reads (views[name].lays) is read anew once something was written here. Not for a page that is left as it stands (CURRENT): that one is not read again */
  const readings = new Map(), readLast = new Map();
  async function readBehind(name, path) {
    const had = readings.get(path), fits = had && Date.now() - had.at < 36e5 && ((views[name] || {}).lays || wroteLast.at < had.at), part = name + ' ' + path.split('?')[0], again = drawnPage.startsWith(name + '/') && readLast.get(part) === path; readLast.set(part, path);
    if (fits && !again) { if (heard) heard.push(path + ' ' + had.text); setTimeout(syncNow); return { r: JSON.parse(had.text), at: had.at }; }
    const at = Date.now(), text = await readText(path); readings.delete(path); readings.set(path, { text, at }); if (readings.size > 24) readings.delete(readings.keys().next().value); return { r: JSON.parse(text), at };
  }

  /* ---------- on a page that is drawn as a whole ----------
     Most presses of an app change one thing that stands on its page as it is: a switch, a choice, a row that goes. These three show it there at once and tell the server behind it. What follows from it elsewhere on the page is
     read again once it is written, quietly, and never under somebody who is typing (pageAgain).

       flipTell(el, c)         `el`, a switch, a box, a choice or a field, is what it was pressed or set to. Refused, it is again what it was
       chooseTell(el, all, c)  `el` is the one of `all` that is on, such as the two answers to one question, or the best of several. back: pressed once more, none of them is
       goneTell(el, c)         `el`, a row or a card, is gone. Refused, it is back

     What is told to one address goes there in the order it was pressed, each once the one before it was answered: what an offer costs is told after the offer itself was turned on, whichever of the two stands where.
     An app that reads a list of its own again draws it, and then calls shownOver(began), with when it asked: what was pressed meanwhile shows on it too.

     c: { to, body, yes, no, counts, again }, as atOnce has them, `says`: what was done, for the foot of the page at once (and then it is not said at the top as well), `beside(is)`: what else shows with it, such as the other half of a choice, and `stays`: nothing else follows from it, and the page need not be read again. The thing is known by where it stands (wayTo) and
     not by the element it was: a page that is drawn again meanwhile shows it too. */
  function wayTo(el) {      // the way to it from the page, by what it and what it stands in are said to be (data-…); '' where more than one thing is found that way, and then it is known by itself alone
    let way = ''; for (let x = el; x && x !== document.body; x = x.parentElement) {
      const own = [...x.attributes].filter(a => a.name.startsWith('data-') && !['data-was', 'data-v'].includes(a.name)).map(a => '[' + a.name + '=' + (CSS.escape(a.value) || "''") + ']').join(''), name = x === el || own ? x.nodeName.toLowerCase() + (x.id ? '#' + CSS.escape(x.id) : '') + (own || x.id ? own : [...x.classList].map(k => '.' + CSS.escape(k)).join('')) : ''; if (!name) continue;
      way = name + (way && ' ' + way); if (document.querySelectorAll(way).length === 1) return way; }
    return '';
  }
  // A page that is drawn again as a whole: what somebody folded open or shut on it themselves stays so, and is known by where it stands. So whoever sets one thing after another in such a part is not shut out of it by the first
  const byHand = new WeakSet(); addEventListener('click', e => { const at = e.target.closest && e.target.closest('summary'); if (at) byHand.add(at.parentElement); }, true);
  function drawPage(html) {
    const main = $('main'), folds = [...main.querySelectorAll('details')].filter(d => byHand.has(d)).map(d => [wayTo(d), d.open]); main.innerHTML = html;
    for (const [way, open] of folds) { const d = way && document.querySelector(way); if (d) { d.open = open; byHand.add(d); } }
  }
  const isField = x => /^(SELECT|INPUT|TEXTAREA)$/.test(x.nodeName), ariaOf = x => (x.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed');
  const standsAs = x => (ticks(x) ? x.checked : isField(x) ? x.value : x.getAttribute(ariaOf(x)) === 'true'), stoodAs = x => (x.dataset.was !== undefined && !ticks(x) ? x.dataset.was : ticks(x) ? x.defaultChecked : fieldSaid(x));
  function standTo(x, v) { if (ticks(x)) x.checked = v; else if (!isField(x)) { x.setAttribute(ariaOf(x), String(v)); x.classList.toggle('on', v); } else if (x.value !== v) x.value = v; }
  function standKept(x, v) {      // it is written, and is what the field is put back to from here on
    if (ticks(x)) x.defaultChecked = v; else if (isField(x)) { if (x.dataset.was !== undefined) x.dataset.was = v; if (x.nodeName === 'SELECT') for (const o of x.options) o.defaultSelected = o.value === v; else x.defaultValue = v; }
  }
  const nextPage = { soon: 0, things: 0 }, writing = () => { const on = document.activeElement; return !!on && /^(INPUT|TEXTAREA|SELECT)$/.test(on.nodeName) && !ticks(on) && !!$('main') && $('main').contains(on); };
  function pageAgain() { clearTimeout(nextPage.soon); nextPage.soon = setTimeout(() => { if (untold() || pressed || writing()) return pageAgain(); if (CURRENT.has(route()[0])) render(); else syncNow(); }, 300); }
  const thingOf = el => { const at = wayTo(el), key = at || (el.dataset.thing = el.dataset.thing || 'n' + ++nextPage.things); return { on: 'at/' + key, each: does => { for (const x of at ? document.querySelectorAll(at) : [el]) does(x); } }; };
  const lastOf = on => undone.filter(x => things(x)[0] === on && !x.told).pop();      // what was last made of it, and is not told yet
  const tellAt = c => { if (c.says) toast(c.says); return atOnce({ quiet: !!c.says, ...c, on: [c.on, 'at ' + c.to], yes: r => { if (c.yes) c.yes(r); if (!c.stays) pageAgain(); }, no: r => { if (!r && !c.stays) pageAgain(); return !!c.no && c.no(r); } }); };      // (one that got no answer may have arrived all the same: the page is read again after it too)
  const asWritten = new Map();      // what each of these was as it was last written, which it is again where the server says no to all that was made of it since
  function flipTell(el, c) {
    const { on, each } = thingOf(el), now = isField(el) ? standsAs(el) : !standsAs(el); if (!lastOf(on)) asWritten.set(on, isField(el) ? stoodAs(el) : !now);
    return tellAt({ on, part: 'is', ...c, now, show: is => { each(x => standTo(x, is ? now : asWritten.get(on))); if (c.beside) c.beside(is); }, yes: r => { asWritten.set(on, now); each(x => standKept(x, now)); if (c.yes) c.yes(r); } });
  }
  function chooseTell(el, all, c) {
    const list = [...all], its = list.map(thingOf), at = list.indexOf(el), { on } = its[0], had = lastOf(on); if (!had) asWritten.set(on, list.findIndex(x => (ticks(x) ? stoodAs(x) : standsAs(x))));
    const was = had ? had.now : asWritten.get(on), now = c.back && at === was ? -1 : at, each = f => its.forEach((t, i) => t.each(x => f(x, i))); if (now === was) return Promise.resolve(true);
    return tellAt({ on, part: 'is', ...c, now, show: is => { const which = is ? now : asWritten.get(on); each((x, i) => standTo(x, i === which)); }, yes: r => { asWritten.set(on, now); each((x, i) => { if (ticks(x)) standKept(x, i === now); }); if (c.yes) c.yes(r); } });
  }
  function goneTell(el, c) { const { on, each } = thingOf(el); return tellAt({ on, ...c, show: is => { each(x => { x.hidden = is; }); if (c.beside) c.beside(is); } }); }

  /* ---------- drawn where it differs ----------
     drawIn(el, html): what stands in `el` becomes what `html` says, and whatever reads as before stays the element it is. So nothing flashes, no picture is loaded again and no video begins anew, and the focus, what is
     being typed, the place something was scrolled to and a window that hangs from a button all stay. `self`: html says the element itself, and not only what is in it.
     Of a list each has its key (an id, or data-key), by which it is followed wherever in `el` it stands now; no two have the same. What another part draws is that one's, and left as it is (data-own), and so is what
     only hangs there, such as a menu that is open (data-float).
     One line of many that says a mark (data-v) is not looked into while the mark is the same. So a list of hundreds is drawn again with every press by its marks alone: such a line may be handed over empty, and
     `made(key)` says all of it where it is not on the page yet or says another one. */
  const keyOf = x => (x.nodeType === 1 && (x.getAttribute('data-key') || x.getAttribute('id'))) || '', kindOf = x => x.nodeName + ' ' + (x.nodeType === 1 ? (x.getAttribute('class') || '').split(' ')[0] : ''), floats = x => x.nodeType === 1 && x.hasAttribute('data-float');
  const drawnOf = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content; }, brief = x => x.nodeType === 1 && x.hasAttribute('data-v') && !x.firstChild;
  const wholeOf = (n, made) => { if (!made || n.nodeType !== 1) return n; if (brief(n)) return drawnOf(made(keyOf(n))); for (const x of n.querySelectorAll('[data-v]')) if (brief(x)) x.replaceWith(drawnOf(made(keyOf(x)))); return n; };
  function drawIn(el, html, self, made) {
    const now = drawnOf(html), on = document.activeElement, had = new Map(); for (const x of el.querySelectorAll('[id], [data-key]')) had.set(keyOf(x), x);
    if (self) drawOver(el, now.firstElementChild, had, made); else drawKids(el, now, had, made);
    if (on && on !== document.activeElement && el.contains(on)) on.focus({ preventScroll: true });
  }
  // what a field held as it was drawn: one somebody has changed since keeps what they made of it, until the page says something else
  const fieldSaid = x => (x.nodeName === 'SELECT' ? ([...x.options].find(o => o.defaultSelected) || x.options[0] || {}).value : /^(INPUT|TEXTAREA)$/.test(x.nodeName) ? x.defaultValue : undefined), ticks = x => /^(checkbox|radio)$/.test(x.type);
  function drawOver(was, now, had, made) {
    if (was.nodeType !== 1) { if (was.data !== now.data) was.data = now.data; return; }
    const mark = was.getAttribute('data-v'); if (mark && mark === now.getAttribute('data-v')) return; if (made && brief(now)) now = wholeOf(now, made).firstElementChild;
    if (was.hasAttribute('data-own') || (/^(VIDEO|AUDIO|IFRAME)$/.test(was.nodeName) && was.getAttribute('src') === now.getAttribute('src') && was.innerHTML === now.innerHTML)) return;      // (one that plays goes on)
    if (was.isEqualNode(now)) { for (const x of [was, ...was.querySelectorAll('input')]) if (ticks(x) && x.checked !== x.defaultChecked) x.checked = x.defaultChecked; return; }
    const said = fieldSaid(was), says = fieldSaid(now); if (was.classList.contains('tall')) now.classList.add('tall');      // (a photo is known to be taller than it is wide once it has come: page/renderers.js)
    for (const { name } of [...was.attributes]) if (!now.hasAttribute(name) && !(name === 'open' && was.nodeName === 'DETAILS')) was.removeAttribute(name);
    for (const { name, value } of [...now.attributes]) if (was.getAttribute(name) !== value) was.setAttribute(name, value);
    drawKids(was, now, had, made);
    if (ticks(was)) was.checked = now.checked; else if (said !== says && was.type !== 'file' && (was !== document.activeElement || was.nodeName === 'SELECT')) was.value = says;
  }
  function drawKids(was, now, had, made) {
    const want = new Set([...now.children].map(keyOf)), next = x => { x = x && x.nextSibling; while (x && floats(x)) x = x.nextSibling; return x; }, far = (x, kind) => { for (let i = 0; x && i < 9; x = x.nextSibling, i++) if (!keyOf(x) && !floats(x) && kindOf(x) === kind) return i; return 9; };
    for (const x of [...was.children]) if (keyOf(x) && !floats(x) && !want.has(keyOf(x))) x.remove();
    let at = was.firstChild; if (at && floats(at)) at = next(at);
    for (const n of [...now.childNodes]) {
      const k = keyOf(n); let x = null;
      if (k) {
        x = had.get(k) || null; had.delete(k); if (x && (x.nodeName !== n.nodeName || x.contains(was))) { if (x === at) at = next(at); if (!x.contains(was)) x.remove(); x = null; }
        if (x && at && x === next(at) && keyOf(at)) at = x;      // (the one before it stands further on now, and is put there when its turn comes)
      }
      else if (at && at.nodeType === 3 && n.nodeName === 'IMG' && at.data === n.dataset.letter) { at = next(at); continue; }      // (a picture that is gone left its letter: page/begin.js)
      else if (at) { const kind = kindOf(n), here = far(at, kind); if (here < 9 && (!here || here <= far(n.nextSibling, kindOf(at)))) { while (keyOf(at) || kindOf(at) !== kind) { const gone = at; at = next(at); if (!keyOf(gone)) gone.remove(); } x = at; } }
      if (!x) { was.insertBefore(wholeOf(n, made), at); continue; }
      if (x === at) at = next(at); else was.insertBefore(x, at);
      drawOver(x, n, had, made);
    }
    while (at) { const gone = at; at = next(at); gone.remove(); }
  }

