  /* Skills (apps/7704290.js) stand in Apps, among the other intents there (apps/6287.page.js). Here is the form that adds one, for whoever runs a space: what the guest wants, of what
     guests want (apps/7704294.wants.js), its name, when it applies, what Genie says or does, and the listings it is for. */
  const sk = { form: false, busy: false, only: [], scope: 'every', space: '', hot: -1, want: '', wants: null, draft: { name: '', when: '', how: '' } };
  const skSpaces = () => (st.data ? st.data.spaces : []).filter(s => s.runs && !s.core), skListings = () => (st.data ? st.data.listings : []).filter(l => l.in.includes(sk.space));      // the spaces a skill can be added for, and the listings of the one chosen
  const skTitle = h => { const l = st.data && st.data.listings.find(x => x.h === h); return l ? l.t : ''; };
  const skText = t => esc(t || '').replace(/\n/g, '<br>');
  const skNew = () => (skSpaces().length ? '<button class="btn small" type="button" data-sknew>' + icon('plus') + ' ' + Hx('SayNewSkill', "New {skill}") + '</button>' : '');
  // what the tab of the skills says where there is none
  const skNone = r => '<div class="empty"><b>' + Hx('SayNoSkillYet', "No {skill} yet") + '</b><span>' + (r.kind ? Hx('SayASkillIsAnIntentThatReferencesItsFirstLineTh8ejg', "{A skill} is {an intent} that references @{}: its first line the name, then when it applies, an empty line, and what {Genie} says or does.", esc(r.kind.handle)) : Hx('SayASkillBelongsToASpaceWhoseConnectionsBringIt8f0p', "{A skill} belongs to {a space} whose {connections} bring its {listings} in, and applies to the ones {Genie} is on for. Ask whoever runs this {space} to add you to it in {Spaces}.")) + '</span></div>';
  function skForm() {
    const all = skSpaces(), d = sk.draft; if (!all.some(s => s.handle === sk.space)) sk.space = (all.find(s => s.handle === st.space) || all[0] || {}).handle || '';
    const p = all.find(s => s.handle === sk.space) || {}, homes = skListings(); sk.only = sk.only.filter(h => homes.some(l => l.h === h));
    return '<form class="skform" id="skform" novalidate>'
      + (all.length > 1 ? '<label class="skf"><span>' + Hx('SaySpace', "{Space}") + '</span><select class="field" data-skspace>' + all.map(s => '<option value="' + esc(s.handle) + '"' + (s.handle === sk.space ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></label>' : '')
      + '<label class="skf"><span>' + Hx('SayWhatTheGuestWants', "What the {guest} wants") + '</span><select class="field" id="skwant">' + skWants() + '</select><small id="skthere">' + skThere() + '</small></label>'
      + '<label class="skf"><span>' + Hx('SayName', "Name") + '</span><input class="field" id="skname" type="text" maxlength="120" autocomplete="off" value="' + esc(d.name) + '" placeholder="' + Hx('SayLateCheckout', "Late checkout") + '"></label>'
      + '<label class="skf"><span>' + Hx('SayWhenItApplies', "When it applies") + '</span><small>' + Hx('SayTheSituationOrTheQuestionItAnswersInASentenc99k7', "The situation or the question it answers, in a sentence or two. {Genie} matches {a guest}'s {message} to it.") + '</small>'
      + '<textarea class="field" id="skwhen" rows="2" maxlength="600" placeholder="' + Hx('SayAGuestAsksToLeaveLaterThanTheCheckoutTime', "{A guest} asks to leave later than the checkout time") + '">' + esc(d.when) + '</textarea></label>'
      + '<label class="skf"><span>' + Hx('SayWhatGenieSaysOrDoes5ey1', "What {Genie} says or does") + '</span><small>' + Hx('SayWhatHoldsTrueAndHowToAnswerGenieAnswersFromT3v7e', "What holds true, and how to answer. {Genie} answers from this and never beyond it.") + '</small>'
      + '<textarea class="field" id="skhow" rows="7" maxlength="6000" placeholder="' + Hx('SayCheckoutIsAt11AmALaterCheckoutIsFreeUntil1Pm3ddn', "Checkout is at 11 am. A later checkout is free until 1 pm when nobody arrives that day…") + '">' + esc(d.how) + '</textarea></label>'
      + '<fieldset class="skf skscope"><legend>' + esc(W('SkillAppliesTo')) + '</legend>'
      + menuPairs('SkillAppliesTo', {}, { every: [esc(p.name || '')] }).map(([k, name]) => '<label class="skopt"><input type="radio" name="skscope" value="' + k + '"' + (sk.scope === k ? ' checked' : '') + (k === 'only' && !homes.length ? ' disabled' : '') + '><span>' + name + '</span></label>').join('')
      + '<div id="skonly"' + (sk.scope === 'only' ? '' : ' hidden') + '>' + skOnly() + '</div></fieldset>'
      + '<div class="skgo"><p class="exsay" id="sksay" role="status" hidden></p><button class="btn line" type="button" data-skcancel>' + Hx('SayCancel', "Cancel") + '</button><button class="btn" type="submit" id="skadd">' + icon('check') + ' ' + Hx('SayAddTheSkill', "Add the {skill}") + '</button></div></form>';
  }
  // what guests want, to choose from: the tree of the space, read as the form opens. What is chosen says what is there already
  const skTree = () => (sk.wants && sk.wants.space === sk.space ? sk.wants.wants : []);
  const skWants = () => '<option value="">' + Hx('SaySomethingElseSaidBelow2xjh', "Something else, said below") + '</option>' + skTree().map(w => '<option value="' + esc(w.tag) + '"' + (w.tag === sk.want ? ' selected' : '') + '>' + '\u2003'.repeat(Math.min(w.depth, 4)) + esc(w.name) + '</option>').join('');
  const skThere = () => { const w = skTree().find(x => x.tag === sk.want), s = w && w.by.find(x => !x.homes && !x.old); return !w ? '' : (w.says ? esc(w.says) : '') + (s ? ' ' + Hx('SayAnswersItTodayAndThisOneTakesItsPlace4wjj', "{} answers it today, and this one takes its place.", '<a href="/' + esc(s.tag) + '">' + esc(s.name) + '</a>') : ''); };
  async function skRead() { const space = sk.space, r = await ask('/api/genieai/wants?space=' + encodeURIComponent(space)); if (!r || !r.ok || sk.space !== space) return; sk.wants = r; const at = $('skwant'), t = $('skthere'); if (at) at.innerHTML = skWants(); if (t) t.innerHTML = skThere(); }
  function skOnly() {
    return '<p class="skpicked" id="skpicked">' + sk.only.map(h => '<span class="skchip">' + esc(skTitle(h)) + '<button type="button" data-skdrop="' + esc(h) + '" aria-label="' + Hx('SayTakeOut8d51', "Take {} out", (esc(skTitle(h)))) + '">×</button></span>').join('') + '</p>'
      + '<div class="excombo skcombo">' + icon('search') + '<input class="field" id="skpq" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="skplist" autocomplete="off" placeholder="' + esc(st.data && st.data.loading ? Tx('SayYourListingsAreBeingRead4hhx', "Your {listings} are being read…") : Tx('SayTypeANicknameOrAnAddress', "Type a nickname or an address")) + '">'
      + '<ul id="skplist" class="exlist" role="listbox" hidden></ul></div>';
  }
  function skFind(typed) {
    const words = low(typed).split(/\s+/).filter(Boolean); if (!words.length) return [];
    return skListings().filter(l => !sk.only.includes(l.h) && (hay => words.every(w => hay.includes(w)))(low([l.t, l.address, l.parent].join(' ')))).slice(0, 30);
  }
  function skOffer() {
    const box = $('skplist'), q = $('skpq'); if (!box || !q) return;
    const found = skFind(q.value);
    box.hidden = !q.value.trim(); q.setAttribute('aria-expanded', String(!box.hidden));
    sk.hot = found.length ? Math.min(Math.max(sk.hot, 0), found.length - 1) : -1;
    box.innerHTML = found.length ? found.map((l, i) => '<li role="option" id="skpo' + i + '" data-skpick="' + esc(l.h) + '"' + (i === sk.hot ? ' aria-selected="true" class="hot"' : '') + '><b>' + esc(l.t) + '</b><small>' + esc([l.address, l.multi ? '' : l.parent].filter(Boolean).join(' · ')) + '</small></li>').join('')
      : '<li class="exnone dim">' + Hx('SayNoListingGenieIsOnForFits6347', "No {listing} {Genie} is on for fits") + '</li>';
    if (sk.hot >= 0) q.setAttribute('aria-activedescendant', 'skpo' + sk.hot); else q.removeAttribute('aria-activedescendant');
  }
  const skSay = (text, bad) => { const s = $('sksay'); if (!s) return; s.hidden = !text; s.className = 'exsay' + (bad ? ' bad' : ''); s.innerHTML = text; };
  const skKeep = () => { for (const k of ['name', 'when', 'how']) { const el = $('sk' + k); if (el) sk.draft[k] = el.value; } };
  function skFormOpen(focus) { const at = $('skformat'); if (!at || !skSpaces().length) return; sk.form = true; at.innerHTML = skForm(); skRead(); const f = $(sk.want ? 'skname' : 'skwant'); if (f && focus) f.focus(); }
  function skPick(h) {
    if (!sk.only.includes(h)) sk.only.push(h);
    const at = $('skonly'); if (at) { at.innerHTML = skOnly(); const q = $('skpq'); if (q) q.focus(); }
    skSay('');
  }
  async function skSubmit() {
    if (sk.busy) return;
    skKeep();
    const d = sk.draft, miss = d.name.trim().length < 3 ? Tx('SayGiveTheSkillAName', "Give the {skill} a name") : d.how.trim().length < 3 ? Tx('SayWriteWhatGenieSaysOrDoes8l6o', "Write what {Genie} says or does") : sk.scope === 'only' && !sk.only.length ? Tx('SayChooseTheListingsItIsForOrHaveItApplyToEvery4ug0', "Choose the {listings} it is for, or have it apply to every one") : '';
    if (miss) return skSay(esc(miss), true);
    sk.busy = true; const btn = $('skadd'); if (btn) btn.disabled = true;
    const done = await post('/api/skills', { space: sk.space, want: sk.want, name: d.name, when: d.when, how: d.how, listings: sk.scope === 'only' ? sk.only : [] }).catch(() => null);
    sk.busy = false; if (btn) btn.disabled = false;
    if (!done || !done.ok) return skSay(esc((done && done.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")), true);
    Object.assign(sk, { form: false, only: [], scope: 'every', want: '', wants: null, draft: { name: '', when: '', how: '' } });
    toast(Tx('SayTheSkillWasAdded', "The {skill} was added")); go('/' + done.hashtag);
  }
  document.addEventListener('input', e => {
    if (!e.target.closest || !e.target.closest('#skformat')) return;
    if (e.target.id === 'skpq') { sk.hot = 0; skOffer(); }
    else { if ($('sksay') && !$('sksay').hidden) skSay(''); skKeep(); }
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
    if (e.target.closest('[data-sknew]')) { skFormOpen(true); return; }
    if (!$('skform')) return;
    if (e.target.closest('[data-skcancel]')) { skKeep(); sk.form = false; const at = $('skformat'); if (at) at.innerHTML = ''; return; }
    const pick = e.target.closest('[data-skpick]');
    if (pick) { e.preventDefault(); return skPick(pick.dataset.skpick); }
    const drop = e.target.closest('[data-skdrop]');
    if (drop) { sk.only = sk.only.filter(h => h !== drop.dataset.skdrop); const at = $('skonly'); if (at) at.innerHTML = skOnly(); return; }
    if (!e.target.closest('.skcombo')) { const box = $('skplist'); if (box) box.hidden = true; }
  });
  document.addEventListener('change', e => {
    if (!e.target.matches) return;
    if (e.target.matches('[data-skspace]')) { skKeep(); Object.assign(sk, { space: e.target.value, only: [] }); skFormOpen(); }
    else if (e.target.id === 'skwant') { sk.want = e.target.value; const t = $('skthere'); if (t) t.innerHTML = skThere(); }
    else if (e.target.matches('input[name="skscope"]')) { sk.scope = e.target.value; const at = $('skonly'); if (at) at.hidden = sk.scope !== 'only'; skSay(''); }
  });
  document.addEventListener('submit', e => { if (e.target.id === 'skform') { e.preventDefault(); skSubmit(); } });
