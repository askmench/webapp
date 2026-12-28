  /* The menu of Genie Home: an app of the left menu at a time, with something to try of it. What stands in each is said on the lines of its intent, "Nora leaves: 11 am", so whoever changes them there
     changes what is tried here. Everything happens in the page: nothing is sent and nothing is kept */
  const ghTimed = h => { const x = Math.round(h * 2) / 2, twelve = Math.floor(x) % 12 || 12; return twelve + (x % 1 ? ':30' : '') + (x % 24 < 12 ? ' am' : ' pm'); }, ghHour = t => { const m = /(\d{1,2})(?::(\d\d))? ?(am|pm)/i.exec(t); return m ? Number(m[1]) % 12 + (low(m[3]) === 'pm' ? 12 : 0) + Number(m[2] || 0) / 60 : 0; };
  const ghStays = of => of.map(([at, t]) => { const m = /^(.+?): (.+?), nights (\d+) to (\d+), (\$[\d,]+)$/.exec(t); return m ? { at, home: m[1], who: m[2], from: Number(m[3]), to: Number(m[4]), pays: m[5] } : null; }).filter(Boolean);
  const ghRates = of => of.map(l => /^(\d+): ["“](.+?)["”] (.+)$/.exec(l[1])).filter(Boolean), ghSays = of => of.filter(l => !l[0] && !/^- /.test(l[1]) && !ghPairs([l]).length).map(l => l[1]);      // what is a sentence of its own, and no "name: value"
  // each is given the lines under what there is to try, in their order
  const GH_TRIES = {
    // every conversation in one list, and the answer that is ready for each
    messages: of => '<ul class="ghbox">' + ghPairs(of).map((x, i) => '<li><button type="button" data-ghmsg="' + i + '" aria-expanded="false">' + ghIcon(x.at) + '<b>' + esc(x.name) + '</b><span>' + esc(x.says) + '</span></button><div hidden></div></li>').join('') + '</ul>',
    // what needs somebody this morning, until nothing does
    today: of => '<p class="ghneeds" data-ghneeds role="status"></p><ul class="ghticks">' + of.filter(l => /^- /.test(l[1])).map(l => '<li><button type="button" role="checkbox" aria-checked="false" data-ghtick>' + esc(l[1].slice(2)) + '</button></li>').join('') + '</ul>',
    // a day at a home, somebody who leaves, the cleaning and who comes next: the cleaning goes where the check-out goes, and says so where it no longer fits
    operations: of => { const [out, clean, next] = ghPairs(of); return !next ? '' : '<div class="ghday1" data-ghdayof="' + [ghHour(out.says), parseFloat(clean.says) || 2, ghHour(next.says)].join() + '"><div class="ghhours"><i class="past"></i><i class="clean"></i><i class="next"></i></div><p class="ghnames"><span>' + esc(out.name) + ' <b data-ghout></b></span><span>' + esc(clean.name) + ' <b data-ghclean></b></span><span>' + esc(next.name) + ' <b>' + esc(next.says) + '</b></span></p><input type="range" min="9" max="15.5" step="0.5" value="' + ghHour(out.says) + '" data-ghout aria-label="' + esc(out.name) + '"><p class="ghsay" data-ghfits role="status"></p></div>'; },
    // two weeks of every home, side by side. The last is no home: who has none yet
    reservations: of => { const all = ghStays(of), homes = [...new Set(all.map(s => s.home))], today = 6;
      return '<div class="ghcal">' + homes.map(h => '<div data-ghhome="' + esc(h) + '"><b>' + esc(h) + '</b><p>' + all.map((s, i) => s.home !== h ? '' : '<button type="button" data-ghstay="' + i + '" class="' + (s.to < today ? 'past' : s.from <= today ? 'here' : 'next') + '" style="--a:' + s.from + ';--b:' + (s.to + 1) + '" aria-label="' + esc(s.who + ', ' + s.home) + '">' + ghIcon(s.at) + '<span>' + esc(s.who) + '</span></button>').join('') + '</p></div>').join('') + '</div><p class="ghsay" data-ghstayis role="status"></p>'; },
    // what is changed and to what, and then every home with what it says now: one change for as many as are ticked
    listings: of => { const [what, ...homes] = ghPairs(of); return !what ? '' : '<div class="ghtable"><label>' + esc(what.name) + ' <select data-ghnew>' + [13, 14, 15, 16, 17, 18].map(h => '<option value="' + ghTimed(h) + '"' + (h === ghHour(what.says) ? ' selected' : '') + '>' + ghTimed(h) + '</option>').join('') + '</select></label><ul>' + homes.map(x => '<li><label><input type="checkbox" checked data-ghold="' + esc(x.says) + '"><span>' + esc(x.name) + '</span></label><s>' + esc(x.says) + '</s><b></b></li>').join('') + '</ul><p><button type="button" class="ghgold" data-ghsend></button></p></div>'; },
    // a rating, what the guest wrote, and what there is to do about it
    channels: of => '<div class="ghrates"><p role="radiogroup">' + ghRates(of).map((m, i) => '<button type="button" role="radio" data-ghrate="' + i + '" aria-checked="' + (i === 1) + '">' + esc(m[1]) + '</button>').join('') + '</p><div data-ghrated aria-live="polite"></div></div>',
    // what guests pay for a stay, and whom it goes to: a night, the cleaning, the taxes and what the channel keeps, in this order
    financials: () => '<div class="ghmoney"><label><span>' + Hx('SayNights', "Nights") + ' <output data-ghnights></output></span><input type="range" min="1" max="14" value="4" data-ghnight></label><div data-ghmoneyis></div></div>',
    // whose number it is
    people: of => '<ul class="ghcalls">' + ghPairs(of).map((x, i) => '<li><b>' + esc(x.name) + '</b><button type="button" class="ghline" data-ghcall="' + i + '">' + icon('phone') + ' ' + Hx('SayPickUp', "Pick up") + '</button></li>').join('') + '</ul>',
    // a paper, what it says, and a signature drawn by hand
    drive: of => { const [paper, says] = ghSays(of); return '<div class="ghpaper"><h4>' + esc(paper) + '</h4><p>' + esc(says) + '</p><svg data-ghsignhere viewBox="0 0 600 160" role="img" aria-label="' + Hx('SaySignHere', "Sign here") + '"><path></path></svg><p class="ghunder" data-ghsigned>' + Hx('SaySignHere', "Sign here") + '</p></div>'; },
    // the spaces under each other, "Your company / Vancouver", and who stands in which: whoever is pressed, what they see
    workspaces: of => { const who = ghPairs(of), at = ghSays(of); return '<div class="ghsees"><p role="radiogroup">' + who.map((x, i) => '<button type="button" role="radio" data-ghsee="' + esc(x.says) + '" aria-checked="' + (i === who.length - 1) + '">' + esc(x.name) + '</button>').join('') + '</p><ul>' + at.map(t => '<li data-ghat="' + esc(t) + '" style="--in:' + (t.split(' / ').length - 1) + '">' + icon('shapes') + ' ' + esc(t.split(' / ').pop()) + '</li>').join('') + '</ul></div>'; },
  };
  const ghPanelApp = tag => { const p = ghNode(tag), own = p.lines.find(l => l[0] && !l[1]); return own ? ghApp(own[0]) : ''; };
  const ghTry = p => (p.tries || { says: '', lines: [] });
  function ghPanel(tag) {
    const p = ghNode(tag), app = ghPanelApp(tag), view = Object.keys(APP_VIEWS).find(v => low(APP_VIEWS[v]) === app), tabs = view && TABS[view] ? menuChoices(TABS[view]) : [];
    return '<h3>' + esc(p.title) + '</h3><div class="ghwords">' + ghPlain(p) + '</div>' + (p.tries ? '<div class="ghtry1"><p class="ghhow">' + esc(p.tries.says) + '</p>' + (GH_TRIES[app] ? GH_TRIES[app](p.tries.lines) : '') + '</div>' : '')
      + (tabs.length ? '<p class="ghintabs"><span>' + Hx('SayInIt', "In it") + '</span> ' + tabs.map(e => '<span>' + esc(e.name) + '</span>').join(' ') + '</p>' : '');
  }
  // what a panel says once it is there, and each time something in it is set
  function ghTried() {
    const root = document.querySelector('[data-ghpanel]'), p = root && ghNode(ghPick('menu', ghKids(ghPart('menu')))); if (!p) return; const at = s => root.querySelector(s), app = ghPanelApp(p.tag), of = ghTry(p).lines;
    if (app === 'today') { const left = root.querySelectorAll('[data-ghtick][aria-checked="false"]').length; at('[data-ghneeds]').innerHTML = left ? (left === 1 ? Hx('SayNeedsYou9red', "{} needs you", '<b>1</b>') : Hx('SayNeedYou0kto', "{} need you", '<b>' + n(left) + '</b>')) : esc(ghSays(of)[0] || ''); }
    if (app === 'operations' && at('[data-ghdayof]')) {
      const [, need, next] = at('[data-ghdayof]').dataset.ghdayof.split(',').map(Number), out = Number(at('input[data-ghout]').value), fits = out + need <= next, pc = h => (100 * (h - 8) / 10) + '%', bar = (s, a, b) => { at(s).style.left = pc(a); at(s).style.width = pc(b - a + 8); };
      bar('.past', 8, out); bar('.clean', out, Math.min(out + need, next)); bar('.next', next, 18); at('.ghday1').classList.toggle('tight', !fits); at('b[data-ghout]').textContent = ghTimed(out); at('[data-ghclean]').textContent = ghTimed(out) + ' – ' + ghTimed(Math.min(out + need, next)); at('[data-ghfits]').textContent = ghSays(of)[fits ? 0 : 1] || '';
    }
    if (app === 'listings') { const to = at('[data-ghnew]').value, li = [...root.querySelectorAll('.ghtable li')]; let many = 0; li.forEach(x => { const box = x.querySelector('input'), does = box.checked && box.dataset.ghold !== to; if (does) many++; x.classList.toggle('on', does); x.classList.remove('sent'); x.querySelector('b').textContent = does ? to : ''; });
      const b = at('[data-ghsend]'); b.disabled = !many; b.textContent = many === 1 ? Tx('SayChange1Home7dzx', "Change 1 home") : Tx('SayChangeHomes17gl', "Change {} homes", many); }
    if (app === 'channels') { const on = at('[data-ghrate][aria-checked="true"]'), m = on && ghRates(of)[Number(on.dataset.ghrate)]; if (m) at('[data-ghrated]').innerHTML = '<blockquote>' + esc(m[2]) + '</blockquote><p class="' + (m[1] === '10' ? 'ghfine' : 'ghfix') + '">' + icon(m[1] === '10' ? 'star' : 'wrench') + ' <span>' + (m[1] === '10' ? '' : '<b>' + Hx('SayToFix', "To fix") + '</b> ') + esc(m[3]) + '</span></p>'; }
    if (app === 'financials') {
      const nights = Number(at('[data-ghnight]').value), [night, clean, tax, keeps] = ghPairs(of).map(x => ({ name: x.name, v: parseFloat(x.says.replace(/[$,]/g, '')) || 0 })); if (!keeps) return; at('[data-ghnights]').textContent = n(nights);
      const stay = nights * night.v + clean.v, taxes = stay * tax.v / 100, channel = stay * keeps.v / 100, ours = stay * ((ghAt.d.rates || {}).share || 0) / 100, all = stay + taxes, rows = [[Tx('SayForTheHome', "For the home"), stay - clean.v - channel - ours, 'home'], [clean.name, clean.v, 'clean'], [tax.name, taxes, 'tax'], [keeps.name, channel, 'channel'], [Tx('SayGenie', "{Genie}"), ours, 'ours']];
      at('[data-ghmoneyis]').innerHTML = '<p class="ghwhole">' + Hx('SayFromTheGuest6dkd', "{} from the {guest}", '<b>' + ghMoney(all) + '</b>') + '</p><p class="ghparts">' + rows.map(r => '<i class="' + r[2] + '" style="width:' + (100 * r[1] / all).toFixed(2) + '%"></i>').join('') + '</p><dl>' + rows.map(r => '<div class="' + r[2] + '"><dt>' + esc(r[0]) + '</dt><dd>' + ghMoney(r[1]) + '</dd></div>').join('') + '</dl>';
    }
    if (app === 'workspaces') { const on = at('[data-ghsee][aria-checked="true"]'); root.querySelectorAll('[data-ghat]').forEach(li => { const t = li.dataset.ghat, top = on ? on.dataset.ghsee : ''; li.classList.toggle('on', t === top || t.startsWith(top + ' / ')); }); }
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-ghpanel] button'), root = t && t.closest('[data-ghpanel]'); if (!t) return; const d = t.dataset, p = ghNode(ghPick('menu', ghKids(ghPart('menu')))), of = ghTry(p).lines, one = () => { t.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b === t))); ghTried(); };
    if (d.ghmsg) { const x = ghPairs(of)[Number(d.ghmsg)], box = t.nextElementSibling, open = box.hidden, tag = ghFind(x.says), a = ghNode(tag) && ghAsk(ghNode(tag)), says = a && a.steps.find(l => ghApp(l[0]) === 'messages'), who = a && a.steps.find(l => l[0] === '!');
      box.hidden = !open; t.setAttribute('aria-expanded', String(open)); if (open && says) box.innerHTML = '<p>' + esc(says[1]) + '</p>' + (who ? '<p class="ghsign">' + icon('check') + ' ' + ghSigned(who[1]) + '</p>' : '') + '<p><button type="button" class="ghline" data-ghask="' + esc(tag) + '">' + Hx('SayWatchItGetFinished', "Watch it get finished") + '</button></p>'; return; }
    if (d.ghstay) { const all = ghStays(of), s = all[Number(d.ghstay)], homes = [...new Set(all.map(x => x.home))], rest = homes.filter(h => h !== s.home), last = homes[homes.length - 1], free = s.home !== last ? [] : rest.filter(h => !all.some(x => x.home === h && x.from <= s.to && s.from <= x.to)), many = s.to - s.from + 1;
      root.querySelectorAll('[data-ghstay]').forEach(b => b.classList.toggle('on', b === t)); root.querySelectorAll('[data-ghhome]').forEach(r => r.classList.toggle('free', free.includes(r.dataset.ghhome))); root.querySelector('.ghcal').style.setProperty('--a', s.from); root.querySelector('.ghcal').style.setProperty('--b', s.to + 1);
      root.querySelector('[data-ghstayis]').innerHTML = '<b>' + esc(s.who) + '</b> ' + esc(ghIs(s.at).name || '') + ', ' + (many === 1 ? Hx('Say1Night2e98', "1 night") : Hx('SayNights2p49', "{} nights", n(many))) + ', ' + esc(s.pays) + (s.home !== last ? '' : '. ' + (free.length ? Hx('SayFreeOnThoseNights0pqr', "Free on those nights: {}", esc(free.join(', '))) : Hx('SayNoHomeIsFreeOnThoseNights', "No home is free on those nights"))); return; }
    if ('ghsend' in d) { let i = 0; root.querySelectorAll('.ghtable li.on').forEach(li => { li.style.setProperty('--i', i++); li.classList.add('sent'); }); t.disabled = true; t.textContent = Tx('SayDone', "Done"); return; }
    if (d.ghcall) { const x = ghPairs(of)[Number(d.ghcall)]; t.outerHTML = '<span>' + esc(x.says) + '</span>'; return; }
    if ('ghtick' in d) { t.setAttribute('aria-checked', String(t.getAttribute('aria-checked') !== 'true')); return ghTried(); }
    if (d.ghrate || d.ghsee) one();
  });
  document.addEventListener('input', e => { if (e.target.closest('[data-ghpanel]')) ghTried(); });
  document.addEventListener('change', e => { if (e.target.closest('[data-ghpanel]')) ghTried(); });
  // a line drawn on the paper: where the pen is, on a sheet of 600 by 160
  document.addEventListener('pointerdown', e => {
    const svg = e.target.closest('[data-ghsignhere]'); if (!svg) return; e.preventDefault(); const path = svg.querySelector('path'), at = x => { const r = svg.getBoundingClientRect(); return Math.round(600 * (x.clientX - r.left) / r.width) + ' ' + Math.round(160 * (x.clientY - r.top) / r.height); };
    svg.setPointerCapture(e.pointerId); path.setAttribute('d', (path.getAttribute('d') || '') + 'M' + at(e)); const move = x => path.setAttribute('d', path.getAttribute('d') + 'L' + at(x));
    const up = () => { svg.removeEventListener('pointermove', move); const p = ghNode(ghPick('menu', ghKids(ghPart('menu')))), out = document.querySelector('[data-ghsigned]'); if (out && (path.getAttribute('d').match(/L/g) || []).length > 6) out.innerHTML = icon('check') + ' ' + Hx('SaySignedAt8wbv', "Signed at {}", new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })) + '. ' + esc(ghSays(ghTry(p).lines)[2] || ''); };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerup', up, { once: true }); svg.addEventListener('pointercancel', up, { once: true });
  });
