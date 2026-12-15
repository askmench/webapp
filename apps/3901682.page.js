  /* ---------- the API app: making a key, copying it once, revoking one ---------- */
  let apiFresh = null;                                       // a key just made: on the page until its member says it is copied, ten minutes at most, and never kept anywhere else
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-keynew]');
    if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('button.btn'), err = f.querySelector('.err'), may = f.querySelector('input[name=may]:checked');
    btn.disabled = true; err.hidden = true;
    const r = await post('/api/keys', { name: f.name.value.trim(), may: may ? may.value : 'read' }).catch(() => null);
    if (!r || !r.ok) { btn.disabled = false; err.textContent = (r && r.error) || f.dataset.failed; err.hidden = false; return; }
    apiFresh = { key: r.key, id: r.id, until: Date.now() + 600000 };
    await render(); window.scrollTo({ top: 0 });
  });
  document.addEventListener('click', async e => {
    const t = e.target.closest ? e.target : null, copy = t && t.closest('[data-keycopy]'), done = t && t.closest('[data-keydone]'), drop = t && t.closest('[data-keydrop]');
    if (copy && apiFresh) {
      try { await navigator.clipboard.writeText(apiFresh.key); toast(copy.dataset.said); }
      catch (err) { const c = copy.parentNode.querySelector('code'), sel = window.getSelection(); if (c && sel) { const range = document.createRange(); range.selectNodeContents(c); sel.removeAllRanges(); sel.addRange(range); } }      // copying is blocked here: the key is selected instead
      return;
    }
    if (done) { apiFresh = null; return render(); }
    if (drop) {
      if (!(await sure(drop.dataset.ask, drop.dataset.word))) return;
      const r = await post('/api/keys/' + encodeURIComponent(drop.dataset.keydrop) + '/remove', {}).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || drop.dataset.failed);
      if (apiFresh && apiFresh.id === drop.dataset.keydrop) apiFresh = null;
      return render();
    }
  });

