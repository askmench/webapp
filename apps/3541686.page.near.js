  /* ---------- whom to write to ----------
     Under the field of a new message stand the member's teammates, whoever is in a space with them, then their spaces, each a group, and the agents they may ask (apps/7694826.js): their own, those they asked lately and the
     first of each group, and all of them as somebody types. They are read as that field opens (near, apps/3541686.own.js). */
  const nearAt = { r: null, at: 0 };
  async function nearRead() {
    nearFind(); if (nearAt.r && Date.now() - nearAt.at < 60000) return;
    const r = await ask('/api/inbox/people').catch(() => null); if (r && r.ok) Object.assign(nearAt, { r, at: Date.now() }); nearFind();
  }
  // a space is square, as an organisation is, and a person round
  const nearRow = (u, more, square) => '<li><a class="nrow" href="' + esc(chatHref(u.handle)) + '" data-near="' + esc(u.handle) + '">' + avatar(u, square ? 's org' : 's') + '<b>' + esc(u.name) + '</b><small>' + esc(more) + '</small>' + (u.unread ? '<i class="indot" aria-label="' + esc(Tx('SayUnread', "Unread")) + '"></i>' : '') + '</a></li>';
  const nearAgent = a => nearRow(a, a.about || ''), nearMate = u => nearRow(u, (u.in || []).join(', ') + (u.more ? ' +' + n(u.more) : '')), nearSpace = t => nearRow(t, [t.n === 1 ? Tx('Say1Person17jk', "1 person") : Tx('SayPeople4zq0', "{} people", n(t.n)), t.up].filter(Boolean).join(' · '), true);
  /* A new message: whom it is for is typed, or pressed among those it narrows to, teammates first. One pressed alone opens the conversation; beside others already named it is added to them */
  const nearTyped = () => { const box = $('chatto'), v = box ? box.value : '', cut = Math.max(v.lastIndexOf(' '), v.lastIndexOf(',')) + 1; return { before: v.slice(0, cut), word: v.slice(cut).replace(/^@/, '').toLowerCase() }; };
  function nearFind() {
    const at = $('chatnear'), form = at && at.closest('form'), r = nearAt.r; if (!at || form.hidden || !r) return;
    const { before, word } = nearTyped(), fits = u => !word || (u.name + ' ' + u.handle).toLowerCase().split(/[\s_]+/).some(w => w.startsWith(word)), have = new Set(before.toLowerCase().split(/[\s,]+/).map(h => h.replace(/^@/, '')));
    const people = r.people.filter(u => fits(u) && !have.has(u.handle.toLowerCase())), html = people.map(nearMate).join('') + (before.trim() ? '' : r.spaces.filter(fits).map(nearSpace).join('')) + (r.agents || []).filter(a => (word ? fits(a) : a.top) && !have.has(a.handle.toLowerCase())).slice(0, 40).map(nearAgent).join('');      // (a message is for people and agents, one or several, or for one space)
    if (at.said !== html) at.innerHTML = at.said = html;
  }
  document.addEventListener('input', e => { if (e.target.id === 'chatto') nearFind(); });
  document.addEventListener('click', e => {
    const one = e.target.closest && e.target.closest('#chatnear [data-near]'), { before } = one ? nearTyped() : {}; if (!one || !before.trim() || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); e.stopPropagation(); const box = $('chatto'); box.value = before + '@' + one.dataset.near + ' '; box.focus(); nearFind();
  }, true);
