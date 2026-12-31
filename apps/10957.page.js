  /* Superpowers (rights.js): who holds each superpower, and for every key action of the site who may take it: whoever was given it, and whoever
     holds Ideation, which takes them all (its picture beside their name). An administrator gives one here with +, and takes it back from the
     dropdown beside a name. A superpower is given on its own page: it makes somebody an administrator of everything.
     Under them everything else the site gives and does (apps/10957.js), by whom it is open to: an administrator opens one to others from the list beside it. */
  const supOne = (p, over) => '<span class="supone"><a href="/@' + esc(p.handle) + '" data-glance="@' + esc(p.handle) + '"' + (over ? ' title="' + esc(Tx('SayThrough6ifc', "Through {}", over.name)) + '"' : '') + '>' + avatar(p) + '<b>' + esc(p.name) + '</b>' + (over ? '<i>' + coverIcon(over.cover, 'star') + '</i>' : '') + '</a>'
    + (p.link && !over && mayAll() ? dd('entityLink', { entity: p.handle, link: p.link, between: true }) : '') + '</span>';
  function supRow(e, all) {
    const over = all ? all.people.filter(p => !e.people.some(x => x.handle === p.handle)) : [], many = e.people.length + over.length;
    return '<li class="supr">' + avatar(e) + '<div class="supt"><a href="/@' + esc(e.handle) + '" data-glance="@' + esc(e.handle) + '"><b>' + esc(e.name) + '</b></a><p>' + esc(e.about) + '</p>'
      + (e.apps && e.apps.length ? '<p class="dim">' + Hx('SayOpens6drm', "Opens {}", e.apps.map(a => '<a href="/' + esc(a.handle.toLowerCase()) + '">' + esc(a.name) + '</a>').join(', ')) + '</p>' : '') + '</div>'
      + '<div class="supp"><small>' + (e.people.some(p => p.all) ? Hx('SayEveryoneWithAnAccount', "Everyone with an account") : many === 1 ? Hx('Say1Person17jk', "1 person") : Hx('SayPeople4zq0', "{} people", n(many))) + '</small>' + e.people.map(p => supOne(p)).join('') + over.map(p => supOne(p, all)).join('')
      + (all && mayAll() && !ME.viaKey ? '<button type="button" class="supadd" data-supadd="' + e.id + '" title="' + Hx('SayGiveItToAMember', "Give it to {a member}") + '" aria-label="' + Hx('SayGiveItToAMember', "Give it to {a member}") + '">' + icon('plus') + '</button>' : '') + '</div></li>';
  }
  const supSeen = new Set();                                 // the lists that were opened, so that a change in one leaves it open
  const supOpen = open => { const mine = mayAll() && !ME.viaKey, name = Object.fromEntries(menuChoices('OpenTo').map(c => [c.key, c.name]));
    return menuChoices('OpenTo').map(c => { const rows = open.filter(e => e.who === c.key); return !rows.length ? '' : '<details class="opg" data-opg="' + esc(c.key) + '"' + (supSeen.has(c.key) ? ' open' : '') + '><summary>' + coverIcon(c.cover, 'user') + '<span><b>' + esc(c.name) + '</b><small>' + esc(c.about) + '</small></span><b class="opn">' + n(rows.length) + '</b></summary><ul>'
      + rows.map(e => '<li><span class="opi"' + (e.app ? ' title="' + esc(e.app.name) + '"' : '') + '>' + (e.app ? coverIcon(e.app.cover, 'circle') : '') + '</span><span class="opsay"><a href="/@' + esc(e.handle) + '" data-glance="@' + esc(e.handle) + '">' + esc(e.name) + '</a>' + (e.about ? '<small>' + esc(e.about) + '</small>' : '') + '</span>'
        + (mine && e.to.length > 1 ? '<select class="field" data-opento="' + e.id + '" data-was="' + esc(e.who) + '" aria-label="' + esc(Tx('SayWhoMay6fa1', "Who may: {}", e.name)) + '">' + e.to.map(k => '<option value="' + esc(k) + '"' + (k === e.who ? ' selected' : '') + '>' + esc(name[k] || k) + '</option>').join('') + '</select>' : '') + '</li>').join('') + '</ul></details>'; }).join(''); };
  views.superpowers = async () => {
    document.title = W('Superpowers') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/superpowers'), all = r.powers.find(p => p.all), part = (handle, list, over) => !list.length ? '' : '<h2 class="sec"><span>' + pic(handle, 'star') + esc(W(handle)) + '</span><b>' + n(list.length) + '</b></h2><ul class="supl">' + list.map(e => supRow(e, over)).join('') + '</ul>';
    return appHead('Superpowers') + '<div class="sup"><p class="sample">' + (all ? Hx('SayWhoeverHoldsMayDoAllOfThisEachActionCanAlsoB2yv1', "Whoever holds {} may do all of this. Each action can also be given to {a member} by itself: {an administrator} places them under it.", '<b>' + esc(all.name) + '</b>') : '') + '</p>'
      + part('Superpowers', r.powers) + part('KeyActions', r.actions, all)
      + ((r.open || []).length ? '<h2 class="sec"><span>' + pic('OpenTo', 'lock') + esc(W('OpenTo')) + '</span><b>' + n(r.open.length) + '</b></h2><p class="sample">' + (mayAll() ? Hx('SayEverythingElseTheSiteGivesAndDoesByWhoMayCho517j', "Everything else the {site} gives and does, by who may. Choose somebody else beside one and it holds within seconds. What was made for somebody signed in is never open to a visitor.") : Hx('SayEverythingElseTheSiteGivesAndDoesByWhoMay9iir', "Everything else the {site} gives and does, by who may.")) + '</p>' + supOpen(r.open) : '') + '</div>';
  };
  // + becomes the box a member's handle is typed in: the box that adds an entity under another (page/manyatonce.js), which here asks for members alone
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-supadd]'); if (!b) return;
    const box = document.createElement('form'); box.className = 'supgive'; box.noValidate = true;
    box.setAttribute('data-adder', ''); box.setAttribute('data-people', ''); box.dataset.of = b.dataset.supadd; box.dataset.side = 'under';
    box.innerHTML = '<input class="field" name="who" list="addsug" placeholder="@' + Hx('SayHandle72zy', "{handle}") + '" aria-label="' + Hx('SayGiveItToAMember', "Give it to {a member}") + '" maxlength="' + longest('CharactersInANameLookedUp') + '" autocomplete="off" autocapitalize="off" spellcheck="false"><datalist id="addsug"></datalist><button class="btn small" type="submit">' + Hx('SayGive', "Give") + '</button><p class="err" role="alert" hidden></p>';
    const had = $('addsug'); if (had) had.remove();
    b.replaceWith(box); box.who.focus();
  });
  document.addEventListener('toggle', e => { const d = e.target.matches && e.target.matches('.sup details[data-opg]') ? e.target : null; if (d) supSeen[d.open ? 'add' : 'delete'](d.dataset.opg); }, true);
  document.addEventListener('change', async e => {
    const s = e.target.matches && e.target.matches('.sup select[data-opento]') ? e.target : null; if (!s) return;
    const said = s.closest('li').querySelector('.opsay a').textContent, to = s.options[s.selectedIndex].text; let r = null, why = ''; s.disabled = true;
    try { r = await post('/api/superpowers', { action: s.dataset.opento, who: s.value }); } catch (err) { why = err.message; }
    if (!r || !r.ok) { s.value = s.dataset.was; s.disabled = false; return toast((r && r.error) || why || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); }
    toast(said + ': ' + to); render();
  });
