  /* Skills (Shervin, 16 December 2026, 1:44 am; apps/7704290.js): the skills of a project, each a post that references
     @Skill, as Genie AI answers by them. One line a skill: its name, what it applies to (every property Genie is on for,
     or the ones it names), where it came from (written by one of the project's people, or brought in by a connection as
     a saved reply), and when it applies; pressed, it opens to what it says in full, with its post. Found by typing, and
     narrowed to the skills in force for one property. A skill another skill leads to is drawn under it. Whoever runs
     the project adds one here: its name, when it applies, what Genie says or does, and the properties it is for. */
  /* Tags (Shervin, 18 December 2026, 5:26 am: "let them group the skills by different tags, such as Loops or any other tags
     that they may have, so that they can further browse through their skills"). A row of the tags the project's skills
     carry, most used first: one press narrows the list to that tag, another shows them all again. Grouped, the list is
     drawn in sections, one a tag, each skill under every tag it carries. A loop that is a skill says so: Genie does not
     answer guests by it. */
  const sk = { project: '', q: '', prop: '', tag: '', grouped: false, open: new Set(), form: false, busy: false, data: null, only: [], scope: 'every', hot: -1, draft: { name: '', when: '', how: '' } };
  views.skills = async () => {
    document.title = W('Skill') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/skills' + (sk.project ? '?project=' + encodeURIComponent(sk.project) : ''));
    if (!r || !r.ok) return appHead('Skill') + empty(Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"), esc((r && r.error) || ''));
    if (!r.ready) return appHead('Skill') + empty(Tx('SaySkillsIsNotOnThisSiteYet', "Skills is not on this site yet"), Tx('SayItIsWrittenWhenTheServerStartsTryAgainInAMin9yhi', "It is written when the server starts. Try again in a minute."));
    sk.data = r; sk.project = r.project;
    if (r.loading) setTimeout(() => { if (route()[0] === 'skills' && !sk.busy && !sk.form) render(); }, 4000);
    const none = !r.projects.some(x => !x.core);      // no team of theirs with a property Genie is on for: what Mench itself works by is still theirs to read
    if (!r.projects.length) return appHead('Skill') + empty(Tx('SayNoTeamWithPropertiesYet', "No team with properties yet"),
      Tx('SayASkillBelongsToATeamWhoseConnectionsBringIts9rqy', "A skill belongs to a team whose connections bring its listings in, and applies to the ones Genie is on for. Ask whoever runs this team to add you to it in Teams."));
    if (sk.prop && !r.listings.some(l => l.h === sk.prop)) sk.prop = '';
    if (sk.tag && !(r.tags || []).some(t => t.key === sk.tag)) sk.tag = '';
    sk.only = sk.only.filter(h => r.listings.some(l => l.h === h));
    const add = r.can.add ? '<button class="btn small" type="button" data-sknew>' + icon('plus') + ' ' + Hx('SayNewSkill', "New skill") + '</button>' : '';
    return appHead('Skill', add) + '<div class="pf ex sk">' + (none ? '<p class="skhint dim">' + Hx('SayASkillBelongsToATeamWhoseConnectionsBringIts9rqy', "A skill belongs to a team whose connections bring its listings in, and applies to the ones Genie is on for. Ask whoever runs this team to add you to it in Teams.") + '</p>' : '') + skBar(r) + '<div id="skformat">' + (sk.form ? skForm(r) : '') + '</div><div id="sktagsat">' + skTags(r) + '</div><div id="sklistat">' + skList(r) + '</div></div>';
  };
  const skText = t => esc(t || '').replace(/\n/g, '<br>');
  const skTitle = h => { const l = sk.data && sk.data.listings.find(x => x.h === h); return l ? l.t : ''; };
  function skBar(r) {
    return '<div class="skbar">'
      + (r.projects.length > 1 ? '<select class="field skproj" data-skproj aria-label="' + Hx('SayTeam', "Team") + '">' + r.projects.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === r.project ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select>' : '')
      + '<div class="excombo skfind">' + icon('search') + '<input class="field" id="skq" type="search" autocomplete="off" value="' + esc(sk.q) + '" placeholder="' + Hx('SaySearchTheSkills', "Search the skills") + '" aria-label="' + Hx('SaySearchTheSkills', "Search the skills") + '"></div>'
      + (r.listings.length ? '<select class="field skprop" data-skprop aria-label="' + Hx('SayProperty', "Property") + '"><option value="">' + Hx('SayEveryProperty', "Every property") + '</option>' + r.listings.map(l => '<option value="' + esc(l.h) + '"' + (l.h === sk.prop ? ' selected' : '') + '>' + esc((l.parent && !l.multi ? l.parent + ' · ' : '') + l.t) + '</option>').join('') + '</select>' : '')
      + '</div>';
  }
  // a tag as it is shown: a user by its own name and picture, a folder by its name
  const skTagName = (r, key) => { const t = (r.tags || []).find(x => x.key === key); return t ? t.name : key.replace(/^(@|f:)/, ''); };
  const skTagIcon = t => t.folder ? icon('folder') : coverIcon(t.cover, 'tag');
  function skTags(r) {
    const every = r.tags || [], tags = every.length > 24 ? every.filter(t => t.count > 1 || t.key === sk.tag) : every; if (!every.length) return '';      // of very many tags, the ones two skills or more carry (grouped, every one is a section)
    const chip = (key, label, count, pic) => '<button type="button" class="pfchip sktag" data-sktag="' + esc(key) + '" aria-pressed="' + (sk.tag === key) + '">' + (pic || '') + '<span>' + esc(label) + '</span> <b>' + n(count) + '</b></button>';
    return '<div class="sktags" role="group" aria-label="' + Hx('SayTags', "Tags") + '">' + chip('', Tx('SayAll', "All"), r.skills.length) + tags.map(t => chip(t.key, t.name, t.count, skTagIcon(t))).join('')
      + '<label class="skgroup"><input type="checkbox" data-skgroup' + (sk.grouped ? ' checked' : '') + '> ' + Hx('SayGroupByTag', "Group by tag") + '</label></div>';
  }
  // the skills that pass what was typed, the property chosen and the tag chosen, in the server's order (newest first)
  function skShown(r) {
    const words = low(sk.q).split(/\s+/).filter(Boolean);
    return r.skills.filter(s => (!sk.prop || s.every || (s.listings || []).includes(sk.prop)) && (!sk.tag || (s.tags || []).includes(sk.tag))
      && (!words.length || (hay => words.every(w => hay.includes(w)))(low([s.name, s.when, s.how, s.by.connection, s.by.folder, s.by.name].join(' ')))));
  }
  function skList(r) {
    const shown = skShown(r), brought = r.skills.filter(s => s.by.connection).length, written = r.skills.length - brought;
    const sum = '<p class="sksum"><span>' + (r.skills.length === 1 ? Hx('Say1Skill5q76', "1 skill") : Hx('SaySkills1hvu', "{} skills", n(r.skills.length))) + '</span>'
      + (written ? '<span>' + Hx('SayWrittenHere2baz', "{} written here", n(written)) + '</span>' : '') + (brought ? '<span>' + Hx('SayBroughtInByAConnection775v', "{} brought in by a connection", n(brought)) + '</span>' : '')
      + (r.core ? '<span>' + Hx('SayWhatMenchItselfWorksByAnyoneMayReadItAndAdmi87s3', "What Mench itself works by: anyone may read it, and administrators change it") + '</span>' : r.loading ? '<span>' + Hx('SayYourListingsAreBeingRead4hhx', "Your listings are being read…") + '</span>' : r.listings.length === 1 ? '<span>' + Hx('SayGenieIsOnFor1PropertyInThisTeam7ceo', "Genie is on for 1 property in this team") + '</span>' : '<span>' + Hx('SayGenieIsOnForPropertiesInThisTeam4ovp', "Genie is on for {} properties in this team", n(r.listings.length)) + '</span>')
      + (shown.length !== r.skills.length ? '<span>' + Hx('SayShown68e3', "{} shown", n(shown.length)) + '</span>' : '') + '</p>';
    if (!r.skills.length) return sum + '<div class="empty"><b>' + Hx('SayNoSkillYet', "No skill yet") + '</b><span>' + Hx('SayASkillIsAPostThatReferencesItsFirstLineTheNa032x', "A skill is a post that references @{}: its first line the name, then when it applies, an empty line, and what Genie says or does.", esc(r.kind.handle)) + '</span>' + (r.can.add ? ' <span>' + Hx('SayAddTheFirstOneWithNewSkill85of', "Add the first one with New skill.") + '</span>' : '') + '</div>';
    if (!shown.length) return sum + '<p class="pad dim">' + Hx('SayNoSkillFits5dii', "No skill fits.") + '</p>';
    // a skill another skill leads to is drawn under it, when both are shown
    const tags = new Set(shown.map(s => s.tag)), kids = new Map(), tops = [];
    for (const s of shown) { if (s.under && tags.has(s.under) && s.under !== s.tag) kids.set(s.under, [...(kids.get(s.under) || []), s]); else tops.push(s); }
    const out = [], seen = new Set();
    const walk = (s, depth) => { if (seen.has(s.tag)) return; seen.add(s.tag); out.push(skRow(s, depth)); for (const k of (kids.get(s.tag) || []).sort((a, b) => a.place - b.place)) walk(k, Math.min(depth + 1, 4)); };      // (what it leads to, in the order it leads to them)
    for (const s of tops) walk(s, 0);
    for (const s of shown) walk(s, 0);      // (a ring of skills leading to each other has no top: drawn flat)
    if (sk.grouped && !sk.tag) {      // a section a tag, most used first, each skill under every tag it carries; then the ones with none
      const sections = (r.tags || []).map(t => [t, shown.filter(s => (s.tags || []).includes(t.key))]).filter(([, list]) => list.length);
      const none = shown.filter(s => !(s.tags || []).length);
      return sum + sections.map(([t, list]) => '<h2 class="sec sksec">' + skTagIcon(t) + ' <span>' + esc(t.name) + '</span> <b>' + n(list.length) + '</b></h2><ul class="sklist">' + list.map(s => skRow(s, 0)).join('') + '</ul>').join('')
        + (none.length ? '<h2 class="sec sksec"><span>' + Hx('SayNoTag', "No tag") + '</span> <b>' + n(none.length) + '</b></h2><ul class="sklist">' + none.map(s => skRow(s, 0)).join('') + '</ul>' : '');
    }
    return sum + '<ul class="sklist">' + out.join('') + '</ul>';
  }
  function skRow(s, depth) {
    const open = sk.open.has(s.tag), where = sk.data && sk.data.core ? '' : s.every ? '<i class="skchip">' + Hx('SayEveryProperty', "Every property") + '</i>'
      : (s.listings || []).length === 1 ? '<i class="skchip">' + esc(skTitle(s.listings[0]) || Tx('SayOneProperty', "One property")) + '</i>'
      : (s.listings || []).length ? '<i class="skchip" title="' + esc(s.listings.map(skTitle).filter(Boolean).join(', ')) + '">' + Hx('SayProperties8ouj', "{} properties", n(s.listings.length)) + '</i>' : '';
    const from = s.by.connection ? '<i class="skchip soft">' + esc([s.by.connection, s.by.folder].filter(Boolean).join(' · ')) + '</i>' : '';
    const flags = (s.off ? '<i class="skchip warn" title="' + Hx('SayItNamesAPropertyGenieIsNotOnForInThisTeam7pvf', "It names a property Genie is not on for in this team") + '">' + (s.off === 1 ? Hx('Say1PropertyWithoutGenie9cy2', "1 property without Genie") : Hx('SayPropertiesWithoutGenie0x07', "{} properties without Genie", n(s.off))) + '</i>' : '')
      + (s.waits ? '<i class="skchip warn" title="' + Hx('SayGenieAnswersByTheSkillsOfWhoeverRunsTheTeam', "Genie answers by the skills of whoever runs the team") + '">' + Hx('SayNotInForce', "Not in force") + '</i>' : '')
      + (s.loop ? '<i class="skchip soft" title="' + Hx('SayALoopRunsOnAScheduleGenieDoesNotAnswerGuests29lh', "A loop runs on a schedule: Genie does not answer guests by it") + '">' + icon('arrows-rotate') + ' ' + esc(W('Loops') || Tx('SayLoops', "Loops")) + '</i>' : '')
      + (s.tags || []).filter(k => k !== (sk.data && sk.data.loopTag) && k !== sk.tag).slice(0, 4).map(k => '<i class="skchip soft sktg">' + esc(skTagName(sk.data, k)) + '</i>').join('');
    const first = (s.how || '').replace(/\s+/g, ' ').trim().slice(0, 220);      // the start of what it says, on one line
    return '<li class="skrow' + (open ? ' open' : '') + '" style="--skd:' + depth + '" data-skrow="' + esc(s.tag) + '">'
      + '<button type="button" class="skhead" data-sktoggle="' + esc(s.tag) + '" aria-expanded="' + open + '"><span class="skname"><b>' + esc(s.name || '#' + s.tag) + '</b>' + where + from + flags + '</span>'
      + (s.when ? '<small class="skwhen">' + esc(s.when) + '</small>' : '') + (!open && first ? '<small class="skprev">' + esc(first) + '</small>' : '') + '</button>'
      + (open ? '<div class="skfull">' + (s.how ? '<p class="skhow">' + skText(s.how) + '</p>' : s.when ? '<p class="skhow dim">' + Hx('SayItSaysNothingBeyondItsNameAndWhenItApplies5o4c', "It says nothing beyond its name and when it applies.") + '</p>' : '<p class="skhow dim">' + Hx('SayItSaysNothingBeyondItsName1dn2', "It says nothing beyond its name.") + '</p>')
        + '<p class="skmeta">' + (s.by.connection ? '<span>' + Hx('SayBroughtInBy6df4', "Brought in by {}", esc(s.by.connection)) + '</span>' : '<span>' + Hx('SayWrittenBy9f3p', "Written by {}", (esc(s.by.name || s.by.handle || ''))) + '</span>') + '<span>' + esc(tmStamp(s.time)) + '</span>'
        + (s.by.language ? '<span>' + esc(s.by.language) + '</span>' : '') + '<a href="/' + esc(s.tag) + '">' + Hx('SayOpenItsPost', "Open its post") + '</a></p></div>' : '') + '</li>';
  }
  function skForm(r) {
    const p = r.projects.find(x => x.handle === r.project) || {}, d = sk.draft;
    return '<form class="skform" id="skform" novalidate>'
      + '<label class="skf"><span>' + Hx('SayName', "Name") + '</span><input class="field" id="skname" type="text" maxlength="120" autocomplete="off" value="' + esc(d.name) + '" placeholder="' + Hx('SayLateCheckout', "Late checkout") + '"></label>'
      + '<label class="skf"><span>' + Hx('SayWhenItApplies', "When it applies") + '</span><small>' + Hx('SayTheSituationOrTheQuestionItAnswersInASentenc99k7', "The situation or the question it answers, in a sentence or two. Genie matches a guest's message to it.") + '</small>'
      + '<textarea class="field" id="skwhen" rows="2" maxlength="600" placeholder="' + Hx('SayAGuestAsksToLeaveLaterThanTheCheckoutTime', "A guest asks to leave later than the checkout time") + '">' + esc(d.when) + '</textarea></label>'
      + '<label class="skf"><span>' + Hx('SayWhatGenieSaysOrDoes5ey1', "What Genie says or does") + '</span><small>' + Hx('SayWhatHoldsTrueAndHowToAnswerGenieAnswersFromT3v7e', "What holds true, and how to answer. Genie answers from this and never beyond it.") + '</small>'
      + '<textarea class="field" id="skhow" rows="7" maxlength="6000" placeholder="' + Hx('SayCheckoutIsAt11AmALaterCheckoutIsFreeUntil1Pm3ddn', "Checkout is at 11 am. A later checkout is free until 1 pm when nobody arrives that day…") + '">' + esc(d.how) + '</textarea></label>'
      + '<fieldset class="skf skscope"><legend>' + esc(W('SkillAppliesTo')) + '</legend>'
      + menuPairs('SkillAppliesTo', {}, { every: [esc(p.name || '')] }).map(([k, name]) => '<label class="skopt"><input type="radio" name="skscope" value="' + k + '"' + (sk.scope === k ? ' checked' : '') + (k === 'only' && !r.listings.length ? ' disabled' : '') + '><span>' + name + '</span></label>').join('')
      + '<div id="skonly"' + (sk.scope === 'only' ? '' : ' hidden') + '>' + skOnly(r) + '</div></fieldset>'
      + '<div class="skgo"><p class="exsay" id="sksay" role="status" hidden></p><button class="btn line" type="button" data-skcancel>' + Hx('SayCancel', "Cancel") + '</button><button class="btn" type="submit" id="skadd">' + icon('check') + ' ' + Hx('SayAddTheSkill', "Add the skill") + '</button></div></form>';
  }
  function skOnly(r) {
    return '<p class="skpicked" id="skpicked">' + sk.only.map(h => '<span class="skchip">' + esc(skTitle(h)) + '<button type="button" data-skdrop="' + esc(h) + '" aria-label="' + Hx('SayTakeOut8d51', "Take {} out", (esc(skTitle(h)))) + '">×</button></span>').join('') + '</p>'
      + '<div class="excombo skcombo">' + icon('search') + '<input class="field" id="skpq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="skplist" autocomplete="off" placeholder="' + esc(r.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your listings are being read…") : Tx('SayTypeANicknameOrAnAddress', "Type a nickname or an address")) + '">'
      + '<ul id="skplist" class="exlist" role="listbox" hidden></ul></div>';
  }
  function skFind(typed) {
    const r = sk.data, words = low(typed).split(/\s+/).filter(Boolean);
    if (!r || !words.length) return [];
    return r.listings.filter(l => !sk.only.includes(l.h) && (hay => words.every(w => hay.includes(w)))(low([l.t, l.address, l.parent].join(' ')))).slice(0, 30);
  }
  function skOffer() {
    const box = $('skplist'), q = $('skpq'); if (!box || !q) return;
    const found = skFind(q.value);
    box.hidden = !q.value.trim(); q.setAttribute('aria-expanded', String(!box.hidden));
    sk.hot = found.length ? Math.min(Math.max(sk.hot, 0), found.length - 1) : -1;
    box.innerHTML = found.length ? found.map((l, i) => '<li role="option" id="skpo' + i + '" data-skpick="' + esc(l.h) + '"' + (i === sk.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(l.t) + '</b><small>' + esc([l.address, l.multi ? '' : l.parent].filter(Boolean).join(' · ')) + '</small></li>').join('')
      : '<li class="exnone dim">' + Hx('SayNoListingGenieIsOnForFits6347', "No listing Genie is on for fits") + '</li>';
    if (sk.hot >= 0) q.setAttribute('aria-activedescendant', 'skpo' + sk.hot); else q.removeAttribute('aria-activedescendant');
  }
  const skSay = (text, bad) => { const s = $('sksay'); if (!s) return; s.hidden = !text; s.className = 'exsay' + (bad ? ' bad' : ''); s.innerHTML = text; };
  const skKeep = () => { for (const k of ['name', 'when', 'how']) { const el = $('sk' + k); if (el) sk.draft[k] = el.value; } };
  const skRedraw = () => { const at = $('sklistat'); if (at && sk.data) at.innerHTML = skList(sk.data); const tg = $('sktagsat'); if (tg && sk.data) tg.innerHTML = skTags(sk.data); };
  function skPick(h) {
    if (!sk.only.includes(h)) sk.only.push(h);
    const at = $('skonly'); if (at) { at.innerHTML = skOnly(sk.data); const q = $('skpq'); if (q) q.focus(); }
    skSay('');
  }
  async function skSubmit() {
    if (sk.busy) return;
    skKeep();
    const d = sk.draft, miss = d.name.trim().length < 3 ? Tx('SayGiveTheSkillAName', "Give the skill a name") : d.how.trim().length < 3 ? Tx('SayWriteWhatGenieSaysOrDoes8l6o', "Write what Genie says or does") : sk.scope === 'only' && !sk.only.length ? Tx('SayChooseThePropertiesItIsForOrHaveItApplyToEve4rck', "Choose the properties it is for, or have it apply to every one") : '';
    if (miss) return skSay(esc(miss), true);
    sk.busy = true; const go = $('skadd'); if (go) go.disabled = true;
    const done = await post('/api/skills', { project: sk.data.project, name: d.name, when: d.when, how: d.how, listings: sk.scope === 'only' ? sk.only : [] }).catch(() => null);
    sk.busy = false; if (go) go.disabled = false;
    if (!done || !done.ok) return skSay(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true);
    Object.assign(sk, { form: false, only: [], scope: 'every', draft: { name: '', when: '', how: '' } });
    sk.open.add(done.hashtag);
    toast(Tx('SayTheSkillWasAdded', "The skill was added"), '/' + done.hashtag, Tx('SayOpenIt', "Open it"));
    render(); scrollTo(0, 0);
  }
  document.addEventListener('input', e => {
    if (!e.target.closest || !e.target.closest('.pf.sk')) return;
    if (e.target.id === 'skq') { sk.q = e.target.value; skRedraw(); }
    else if (e.target.id === 'skpq') { sk.hot = 0; skOffer(); }
    else if (e.target.closest('#skform')) { if ($('sksay') && !$('sksay').hidden) skSay(''); skKeep(); }
  });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'skpq') return;
    const found = skFind(e.target.value);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!found.length) return; sk.hot = (sk.hot + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length; skOffer(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (found[sk.hot]) skPick(found[sk.hot].h); }
    else if (e.key === 'Escape') { const box = $('skplist'); if (box) box.hidden = true; e.target.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('[data-sknew]')) { if (!sk.data) return; sk.form = true; const at = $('skformat'); if (at) { at.innerHTML = skForm(sk.data); const f = $('skname'); if (f) f.focus(); } return; }
    if (!document.querySelector('.pf.sk')) return;
    const tagged = e.target.closest('[data-sktag]');
    if (tagged) { sk.tag = sk.tag === tagged.dataset.sktag ? '' : tagged.dataset.sktag; return skRedraw(); }
    const toggle = e.target.closest('[data-sktoggle]');
    if (toggle) { const t = toggle.dataset.sktoggle; if (sk.open.has(t)) sk.open.delete(t); else sk.open.add(t); return skRedraw(); }
    if (e.target.closest('[data-skcancel]')) { skKeep(); sk.form = false; const at = $('skformat'); if (at) at.innerHTML = ''; return; }
    const pick = e.target.closest('[data-skpick]');
    if (pick) { e.preventDefault(); return skPick(pick.dataset.skpick); }
    const drop = e.target.closest('[data-skdrop]');
    if (drop) { sk.only = sk.only.filter(h => h !== drop.dataset.skdrop); const at = $('skonly'); if (at) at.innerHTML = skOnly(sk.data); return; }
    if (!e.target.closest('.skcombo')) { const box = $('skplist'); if (box) box.hidden = true; }
  });
  document.addEventListener('change', e => {
    if (!e.target.matches) return;
    if (e.target.matches('[data-skproj]')) { skKeep(); Object.assign(sk, { project: e.target.value, prop: '', only: [], q: '', tag: '' }); sk.open.clear(); render(); }
    else if (e.target.matches('[data-skprop]')) { sk.prop = e.target.value; skRedraw(); }
    else if (e.target.matches('[data-skgroup]')) { sk.grouped = e.target.checked; skRedraw(); }
    else if (e.target.matches('input[name="skscope"]')) { sk.scope = e.target.value; const at = $('skonly'); if (at) at.hidden = sk.scope !== 'only'; skSay(''); }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'skform') { e.preventDefault(); skSubmit(); } });
