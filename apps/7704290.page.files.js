  // https://mench.com/@7704290 Skills
  /* A skill as the file other AI agents read, SKILL.md (apps/7704290.files.js). One is brought in from a file, a folder packed as a .zip or .skill, an address, or words that are pasted: what it says is shown first, to be read and changed, and nothing
     is written before whoever reads it adds it. And any skill is taken out the same way: its folder to keep, its words to copy, and an address for a program. */
  const skf = { skill: null, head: '' };
  const skfOpen = (title, sign, body) => { const d = dialog(title, icon(sign), '<div data-skfbox>' + body + '</div>', {}); d.classList.add('wide'); skf.head = d.querySelector('h2').outerHTML; d.addEventListener('close', () => d.classList.remove('wide'), { once: true }); return d; };
  const skfForm = (kind, body, button) => '<form data-skf="' + kind + '" novalidate>' + skf.head + body + '<p class="err" data-msg role="alert"></p><div class="dlgbtns"><button type="button" class="btn line" data-close>' + Hx('SayCancel', "Cancel") + '</button><button class="btn">' + button + '</button></div></form>';
  const skfPut = html => { const at = document.querySelector('#dlg [data-skfbox]'), f = at && at.closest('form'); if (f) f.outerHTML = '<div data-skfbox>' + html + '</div>'; else if (at) at.innerHTML = html; };      // (a window is a form of its own, and a form holds no other)
  function skBring() {
    skf.skill = null; skfOpen(Tx('SayBringInASkill', "Bring in {a skill}"), 'file-import', '');
    skfPut(skfForm('read', '<p class="hint">' + Hx('SaySkillsForClaudeChatGPTAndOtherAIAgentsAreSha1f2u', "{Skills} for Claude, {ChatGPT} and other {AI agents} are shared as a file named SKILL.md. Bring one in here. You read it first, and nothing is added before you say so.") + '</p>'
      + fl('skfat', Tx('SayItsAddress', "Its address"), '<input class="field" id="skfat" name="at" type="url" autocomplete="off" placeholder="https://github.com/…">', Hx('SayThePageOfTheFileOrOfItsFolderAtGitHubWillDo8x2r', "The page of the file, or of its folder, at {GitHub} will do."))
      + fl('skffile', Tx('SayOrItsFile', "Or its file"), '<input class="field" id="skffile" name="file" type="file" accept=".md,.markdown,.txt,.zip,.skill">', Hx('SaySKILLMdOrItsFolderAsAZipOrASkill19nz', "SKILL.md, or its folder as a .zip or a .skill."))
      + fl('skftext', Tx('SayOrItsWords', "Or its words"), '<textarea class="field" id="skftext" name="text" rows="6"></textarea>'), Hx('SayReadIt', "Read it")));
  }
  // the files somebody chose, each text with its words: opened here, in their own browser. What is no text is named alone
  async function skfFiles(file) {
    if (!/\.(zip|skill)$/i.test(file.name)) return [{ name: file.name, text: await file.text() }]; await come('7663199.browser'); const out = [];
    for (const e of await window.MenchData.zipList(file)) { if (/\/$/.test(e.name) || /(^|\/)(__MACOSX\/|\.)/.test(e.name) || out.length >= 400) continue; const text = /\.(md|markdown|txt)$/i.test(e.name) && e.size < 400000; out.push({ name: e.name, text: text ? await new Response(await window.MenchData.zipStream(file, e)).text() : null }); } return out;
  }
  function skfShow(r) {
    const s = r.skill, notes = [s.left.length ? Hx('SayMenchRunsNoCodeSoTheseFilesStayOut3tqg', "{Mench} runs no code, so these files stay out: {}.", esc(s.left.slice(0, 8).join(', ') + (s.left.length > 8 ? ' …' : ''))) : '', s.needs ? Hx('SayItSaysThatItNeeds98n4', "It says that it needs: {}", esc(s.needs)) : '', s.tools ? Hx('SayItAsksForTheseToolsHereItMayDoWhatYouAllowAI159m', "It asks for these tools: {}. Here it may do what you allow {AI models} to do, and no more.", esc(s.tools)) : '', s.license ? Hx('SayItsLicense05fu', "Its license: {}", esc(s.license)) : ''].filter(Boolean); skf.skill = s;
    skfPut(skfForm('keep', '<p class="hint">' + Hx('SayReadWhatItTellsAnAIModelToDoAndChangeWhatYou4x6t', "Read what it tells {an AI model} to do, and change what you like. From then on it guides the {AI model} that works for you.") + '</p>' + (notes.length ? '<ul class="skfn">' + notes.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '')
      + fl('skftitle', Tx('SayName', "Name"), '<input class="field" id="skftitle" name="title" maxlength="' + r.most.title + '" autocomplete="off" value="' + esc(s.title) + '">') + fl('skfwhen', Tx('SayWhenItApplies', "When it applies"), '<textarea class="field" id="skfwhen" name="when" rows="3">' + esc(s.when) + '</textarea>')
      + fl('skfwords', Tx('SayWhatItSays', "What it says"), '<textarea class="field" id="skfwords" name="words" rows="14">' + esc(s.words) + '</textarea>')
      + s.parts.map((p, i) => '<details class="skfp"><summary>' + esc(p.title) + ' <span class="dim">' + esc(p.file) + '</span></summary><textarea class="field" data-skfpart="' + i + '" rows="10" aria-label="' + esc(p.title) + '">' + esc(p.text) + '</textarea></details>').join('')
      + fl('skffor', Tx('SayForWhom', "For whom"), '<select class="field" id="skffor" name="for">' + r.places.map(p => '<option value="' + esc(p.handle) + '">' + esc(p.you ? Tx('SayYou', "You") : p.name) + '</option>').join('') + '</select>', Hx('SayYouASpaceYouRunOrAnAgentYouMake7iik', "You, {a space} you run, or {an agent} you make.")), Hx('SayAddTheSkill', "Add the {skill}")));
    const d = $('dlg'); if (d) d.scrollTop = 0;
  }
  document.addEventListener('submit', async e => {
    const f = e.target.matches && e.target.matches('form[data-skf]') ? e.target : null; if (!f) return; e.preventDefault(); const msg = f.querySelector('[data-msg]'), btn = f.querySelector('button.btn:not(.line)'), lost = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); if (btn.disabled) return; btn.disabled = true; msg.textContent = ''; const no = r => { btn.disabled = false; msg.textContent = (r && r.error) || lost; };
    if (f.dataset.skf === 'read') {
      const at = f.elements.at.value.trim(), file = f.elements.file.files[0], text = f.elements.text.value; if (!at && !file && !text.trim()) return no({ error: Tx('SayGiveItsAddressItsFileOrItsWords26d1', "Give its address, its file or its words") });
      const files = file ? await skfFiles(file).catch(() => null) : text.trim() ? [{ name: 'SKILL.md', text }] : []; if (!files) return no({ error: Tx('SayThatFileCouldNotBeOpenedHere', "That file could not be opened here") });
      const r = await post('/api/skills/file', { do: 'read', ...(files.length ? { files } : { address: at }) }).catch(() => null); return r && r.ok ? skfShow(r) : no(r);
    }
    const s = skf.skill, v = k => f.elements[k].value, r = await post('/api/skills/file', { do: 'keep', title: v('title'), when: v('when'), words: v('words'), for: v('for'), address: s.address, license: s.license, parts: s.parts.map((p, i) => ({ title: p.title, text: f.querySelector('[data-skfpart="' + i + '"]').value })) }).catch(() => null); if (!r || !r.ok) return no(r);
    const d = $('dlg'); d.dataset.dirty = ''; d.close(); toast(Tx('SayAdded', "Added"), '/' + r.skill, '#' + r.skill); go('/' + r.skill);
  });
  // taken out: its folder, its words, and where a program reads it
  let skOut = async (tag, entry) => {
    const at = '/' + tag + '/SKILL', d = skfOpen((entry && entry.name) || doName('skillFile'), 'download', '<p class="say dim">' + Hx('SayReading8m1r', "Reading #{}…", esc(tag)) + '</p>' + dlgEnd('')), text = await fetch(at + '.md', { credentials: 'same-origin' }).then(r => (r.ok ? r.text() : '')).catch(() => ''); if (!d.open) return; skf.out = text;
    const box = d.querySelector('[data-skfbox]'); if (!box) return; box.innerHTML = (text ? '<p class="hint">' + Hx('SayThisIsTheSkillAsClaudeChatGPTAndOtherAIAgent7z8x', "This is the {skill} as Claude, {ChatGPT} and other {AI agents} read it. Put its folder among their skills, or give them its address.") + '</p><pre class="skfo">' + esc(text) + '</pre><p class="skfb"><a class="btn" href="' + esc(at) + '.zip" download>' + icon('download') + ' ' + Hx('SayItsFolder', "Its folder") + '</a><button type="button" class="btn line" data-skfcopy="text">' + Hx('SayCopyItsWords', "Copy its words") + '</button><button type="button" class="btn line" data-skfcopy="' + esc(location.origin + at) + '.md">' + Hx('SayCopyItsAddress', "Copy its address") + '</button></p>'
      : '<p class="err" role="alert">' + Hx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again") + '</p>') + dlgEnd('');
  };
  skOut = windowOnce(skOut);
  document.addEventListener('click', e => { const b = e.target.closest('[data-skfcopy]'), add = e.target.closest('[data-skin]'); if (add) { e.preventDefault(); return skBring(); } if (b) { e.preventDefault(); copyText(b.dataset.skfcopy === 'text' ? skf.out : b.dataset.skfcopy); } });
