  /* Superpowers (rights.js): who holds each superpower, and for every key action of the site who may take it: whoever was given it, and whoever
     holds Ideation, which takes them all (its picture beside their name). An administrator gives one here with +, and takes it back from the
     dropdown beside a name. A superpower is given on its own page: it makes somebody an administrator of everything. */
  const supOne = (p, over) => '<span class="supone"><a href="/@' + esc(p.handle) + '" data-glance="@' + esc(p.handle) + '"' + (over ? ' title="' + esc(Tx('SayThrough6ifc', "Through {}", over.name)) + '"' : '') + '>' + avatar(p) + '<b>' + esc(p.name) + '</b>' + (over ? '<i>' + coverIcon(over.cover, 'star') + '</i>' : '') + '</a>'
    + (p.link && !over && mayAll() ? dd('entityLink', { entity: p.handle, link: p.link, between: true }) : '') + '</span>';
  function supRow(e, all) {
    const over = all ? all.people.filter(p => !e.people.some(x => x.handle === p.handle)) : [], many = e.people.length + over.length;
    return '<li class="supr">' + avatar(e) + '<div class="supt"><a href="/@' + esc(e.handle) + '" data-glance="@' + esc(e.handle) + '"><b>' + esc(e.name) + '</b></a><p>' + esc(e.about) + '</p>'
      + (e.apps && e.apps.length ? '<p class="dim">' + Hx('SayOpens6drm', "Opens {}", e.apps.map(a => '<a href="/' + esc(a.handle.toLowerCase()) + '">' + esc(a.name) + '</a>').join(', ')) + '</p>' : '') + '</div>'
      + '<div class="supp"><small>' + (e.people.some(p => p.all) ? Hx('SayEveryoneWithAnAccount', "Everyone with an account") : many === 1 ? Hx('Say1Person17jk', "1 person") : Hx('SayPeople4zq0', "{} people", n(many))) + '</small>' + e.people.map(p => supOne(p)).join('') + over.map(p => supOne(p, all)).join('')
      + (all && mayAll() && !ME.viaKey ? '<button type="button" class="supadd" data-supadd="' + e.id + '" title="' + Hx('SayGiveItToAMember', "Give it to {a member}") + '" aria-label="' + Hx('SayGiveItToAMember', "Give it to {a member}") + '">' + icon('plus') + '</button>' : '') + '</div></li>';
  }
  views.superpowers = async () => {
    document.title = W('Superpowers') + ' | ' + SITE.name;
    if (!ME) return signInFirst();
    const r = await get('/api/superpowers'), all = r.powers.find(p => p.all), part = (handle, list, over) => !list.length ? '' : '<h2 class="sec"><span>' + pic(handle, 'star') + esc(W(handle)) + '</span><b>' + n(list.length) + '</b></h2><ul class="supl cards">' + list.map(e => supRow(e, over)).join('') + '</ul>';
    return appHead('Superpowers') + '<div class="sup"><p class="sample">' + (all ? Hx('SayWhoeverHoldsMayDoAllOfThisEachActionCanAlsoB2yv1', "Whoever holds {} may do all of this. Each action can also be given to {a member} by itself: {an administrator} places them under it.", '<b>' + esc(all.name) + '</b>') : '') + '</p>'
      + part('Superpowers', r.powers) + part('KeyActions', r.actions, all) + '</div>';
  };
  // + becomes the box a member's handle is typed in: the box that adds an entity under another (page/manyatonce.js), which here asks for members alone
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-supadd]'); if (!b) return;
    const box = document.createElement('form'); box.className = 'supgive'; box.noValidate = true;
    box.setAttribute('data-adder', ''); box.setAttribute('data-people', ''); box.dataset.of = b.dataset.supadd; box.dataset.side = 'under';
    box.innerHTML = '<input class="field" name="who" list="addsug" placeholder="@' + Hx('SayHandle72zy', "{handle}") + '" aria-label="' + Hx('SayGiveItToAMember', "Give it to {a member}") + '" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false"><datalist id="addsug"></datalist><button class="btn small" type="submit">' + Hx('SayGive', "Give") + '</button><p class="err" role="alert" hidden></p>';
    const had = $('addsug'); if (had) had.remove();
    b.replaceWith(box); box.who.focus();
  });
