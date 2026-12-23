  /* AI Settings (Shervin, 15 December 2026): the fields of the AI Harness and the AI Guardrails, answered on the page. Apply
     Changes is pressable once something differs from what is saved, and sends only that, through the member's own editor's
     address (the user's handle, name, picture and description go as they are, so only the profile changes). Answers that
     would be given up are named and asked about once, as the editor asks. */
  let aisetUser = null;
  // the limits on one app or one model whose boxes were changed: [{ to, value }]
  const aisetLimits = f => [...f.querySelectorAll('[data-ailimit]')].filter(i => i.value.trim() !== i.dataset.was).map(i => ({ to: i.dataset.ailimit, value: i.value.trim() }));
  // the AI features whose tick or whose doer was changed: [{ feature, to }] with `to` 'off', '' (their default) or the handle of an app or a model
  const aisetFeatures = f => [...f.querySelectorAll('[data-aifeat]')].map(c => { const by = f.querySelector('[data-aifby="' + CSS.escape(c.dataset.aifeat) + '"]');
      return { feature: c.dataset.aifeat, was: c.dataset.was === '1' ? (by ? by.dataset.was : '') : 'off', to: c.checked ? (by ? by.value : '') : 'off' }; }).filter(x => x.was !== x.to).map(({ feature, to }) => ({ feature, to }))
      .concat([...f.querySelectorAll('[data-aidflt]')].filter(x => x.value !== x.dataset.was).map(x => ({ feature: x.dataset.aidflt, to: x.value })));      // and their Default AI, set the same way
  const aisetDirty = f => { const b = f.querySelector('.aisave [type=submit]'), c = dpRead(f) || (aisetLimits(f).length || aisetFeatures(f).length ? {} : null); if (b) b.disabled = !c; const s = f.querySelector('.aisaid'); if (s && c) s.textContent = ''; return c; };
  function aisetReady() {
    const f = document.querySelector('form[data-aiset]'); if (!f) return;
    f.querySelectorAll('.dpo input[type=radio]').forEach(x => { if (x.checked) x.dataset.held = '1'; });      // a chosen answer pressed again is let go, as in the editor
    f.querySelectorAll('.dpta').forEach(dpGrow);
  }
  ['input', 'change'].forEach(t => document.addEventListener(t, e => { const f = e.target.closest && e.target.closest('form[data-aiset]'); if (!f) return;
    if (e.target.matches('[data-aifeat]')) { const by = f.querySelector('[data-aifby="' + CSS.escape(e.target.dataset.aifeat) + '"]'); if (by) by.disabled = !e.target.checked; }      // a feature turned off is done by nobody
    aisetDirty(f); }));
  document.addEventListener('click', e => { const f = e.target.closest && e.target.closest('form[data-aiset]'); if (f && e.target.closest('.dpo')) setTimeout(() => aisetDirty(f), 0); });      // a choice let go fires no change
  document.addEventListener('submit', async e => {
    const f = e.target; if (!f.matches || !f.matches('form[data-aiset]')) return;
    e.preventDefault();
    const btn = f.querySelector('.aisave [type=submit]'), said = f.querySelector('.aisaid'), changed = dpRead(f), limits = aisetLimits(f), feats = aisetFeatures(f), u = aisetUser;
    if ((!changed && !limits.length && !feats.length) || !u || String(u.id) !== f.dataset.aiset) return;
    btn.disabled = true;
    const body = { handle: u.handle, name: u.name, cover: u.cover, bio: u.bio, profile: changed };
    try {
      let chains = 0;
      if (changed) {
        let r = await post('/api/manage/user/' + encodeURIComponent(u.id), body);
        if (!r.ok && r.ask) {                                 // answers were given up: named, and asked once more before they are taken off the ledger
          if (!(await sure(r.ask.join(' · '), W('Unlink')))) { btn.disabled = false; return; }
          r = await post('/api/manage/user/' + encodeURIComponent(u.id), { ...body, profile: { ...changed, sure: true } });
        }
        if (!r.ok) { btn.disabled = false; if (said) said.textContent = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
        chains += r.chains || 0;
      }
      for (const l of limits) {                               // each limit on one app or one model, as its box says (empty: none)
        const r = await post('/api/ai/limit', l);
        if (!r.ok) { btn.disabled = false; if (said) said.textContent = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
        chains += r.chains || 0; const box = f.querySelector('[data-ailimit="' + CSS.escape(l.to) + '"]'); if (box) box.dataset.was = l.value;
      }
      for (const x of feats) {                                // each AI feature turned on or off, or given to another model (apps/3895805.js)
        const r = await post('/api/ai/feature', x); if (ME && r.autos) ME.autos = r.autos;      // (which of them the New Note window asks: page/composer.js)
        if (!r.ok) { btn.disabled = false; if (said) said.textContent = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); return; }
        chains += r.chains || 0;
      }
      toast(chains ? W('Updated') : Tx('SayNothingWasChanged', "Nothing was changed"));
      const y = window.scrollY; await render(); window.scrollTo(0, y);      // read again, so every figure above stands as now saved
    } catch (err) { btn.disabled = false; if (said) said.textContent = Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); }
  });
