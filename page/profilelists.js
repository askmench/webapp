  // https://mench.com/@5736774 Profile
  /* ---------- a profile's lists: intents, the intents that mention it, what it did, and the entities above and below it ---------- */
  const storedAs = r => r.stored ? '<code class="dim" title="' + Hx('SayHowMenchStoresIt5okk', "How {Mench} stores it") + '">' + esc(r.stored) + '</code>' : '';
  // a private value this reader may read (an administrator, or the connection's own members) is shown with a lock beside it
  const valOf = r => r.hidden ? '<div class="val dim">' + icon('lock') + ' ' + Hx('SayPrivate', "Private") + '</div>' : r.value ? '<div class="val' + (r.private ? ' priv' : '') + '"' + (r.private ? ' title="' + Hx('SayAPrivateValueShownToYouBecauseYouMayReadIt0jjg', "{A private value}, shown to you because you may read it") + '"' : '') + '>' + (r.private ? icon('lock') + ' ' : '') + esc(r.value) + '</div>' : '';
  // A row about an entity, and a row about an intent. `menu` is the dropdown Mench gives a row of that kind and `c` what it
  // acts on; a row someone may change is wrapped so the dropdown sits beside the link, not inside it.
  const beside = (row, menu) => menu ? '<div class="row' + (menu.includes(' rfol"') ? ' hasfol' : '') + '">' + row + menu + '</div>' : row;
  // A real person the reader does not follow yet is followed right where they are listed: the button sits just left of
  // the row's menu. Who is a real person is Mench's to say (the group @ActiveHumans).
  const followIn = r => r.human && !r.followed && !(ME && ME.handle === r.handle)
    ? '<button type="button" class="btn small rfol" data-act="follow" data-entity="' + esc(r.handle) + '" data-inrow aria-pressed="false" aria-label="' + esc(W('Follow')) + ' @' + esc(r.handle) + '">' + esc(W('Follow')) + '</button>' : '';
  // What an entity's row shows under the name, as an intent's card shows its counts: followers, followings and intents, each
  // under the picture and the name Mench gives that entry of the entity menu.
  const statOf = (r, key, what, count, or, tab) => peekBtn({ entity: r.handle, what, name: W(key), href: '/@' + r.handle + '?tab=' + encodeURIComponent(tab) }, pic(key, or) + ' ' + num(count), Tx('SaySeeThem07s5', "{} {}. See them", n(count), W(key)), true);
  const entityStats = r => !r.counts ? '' : '<div class="acts u">' + statOf(r, 'Followers', 'followers', r.counts.followers, 'user', H('Followers')) + statOf(r, 'Followings', 'following', r.counts.following, 'at', H('Followings')) + statOf(r, 'intents', 'intents', r.counts.intents, 'hashtag', 'intents') + '</div>';
  // where the link puts it in a list sorted by hand: the number the interaction holds, whatever wrote it (Spaces, a menu, Sort)
  const placeOf = r => r.num ? '<span class="dim">' + esc(W('interactionnumber')) + ' ' + n(r.num) + '</span>' : '';
  const relRow = (r, menu, c) => beside('<a class="rel" href="/@' + esc(r.handle) + '">' + avatar(r) + '<div><div class="who"><b>' + esc(r.name || r.handle) + '</b><span>@' + esc(r.handle) + ' · ' + ago(r.time) + '</span></div>'
    + '<div class="ctx">' + via(r.type) + placeOf(r) + (r.hashtag || r.other ? '<span class="dim">' + [r.hashtag ? '#' + esc(r.hashtag) : '', r.other ? '@' + esc(r.other) : ''].filter(Boolean).join(' · ') + '</span>' : '') + storedAs(r) + '</div>' + valOf(r) + entityStats(r) + '</div></a>',
    followIn(r) + (typeof menu === 'string' ? dd(menu, { entity: r.handle, own: !!ME && ME.handle === r.handle, bare: r.view === false ? 1 : undefined, ...c }) : ''));
  const actRow = (r, menu, c) => beside((r.hashtag ? '<a class="rel" href="/' + esc(r.hashtag) + '">' : '<div class="rel">') + '<span class="av sq">#</span><div><div class="who"><b>' + esc(r.title || (r.hashtag ? '#' + r.hashtag : Tx('SayAnIntentThatWasRemoved', "{An intent} that was removed"))) + '</b><span>' + ago(r.time) + '</span></div>'
    + '<div class="ctx">' + via(r.type) + '<span class="dim">' + [r.from ? '#' + esc(r.from) + ' \u2192' : '', r.hashtag ? '#' + esc(r.hashtag) : '', r.chose ? '#' + esc(r.chose) : '', r.other ? '@' + esc(r.other) : ''].filter(Boolean).join(' ').replace(/ (?=#|@)(?<!\u2192 )/g, ' · ') + '</span>' + (r.locked ? '<span class="dim">' + icon('lock') + ' ' + Hx('SayLimited', "Limited") + '</span>' : '') + storedAs(r) + '</div>' + valOf(r) + '</div>' + (r.hashtag ? '</a>' : '</div>'),
    typeof menu === 'string' && r.hashtag && !r.locked ? dd(menu, { intent: r.hashtag, bare: r.view === false ? 1 : undefined, ...c }) : '');
  // (tail: the words the list is searched for, which a chip keeps: apps/3898679.page.js. One that is pressed can be taken back, whatever the search leaves of the others)
  const chipsOf = (types, only, total, href, views, tail = '') => types && (types.length > 1 || (only && tail)) ? '<div class="chips"><a data-keep href="' + href + (views ? '&type=all' : '') + tail + '"' + (only ? '' : ' aria-current="true"') + '>' + Hx('SayAll2svz', "All {}", total === null ? '' : '<i>' + n(total) + '</i>') + '</a>'
    + types.map(t => '<a data-keep href="' + href + (href.includes('?') ? '&' : '?') + 'type=' + t.id + tail + '"' + (only === t.id ? ' aria-current="true"' : '') + '>' + (t.mark ? '<code>' + esc(t.mark) + '</code>' : '') + esc(t.name) + ' <i>' + n(t.count) + '</i></a>').join('') + '</div>' : '';
  // Who is above and under an entity, by the kinds of link its page does not list, and what private fields say of it (what an app keeps for
  // itself, such as the AI a member chose): each leads to its links in History, which administrators read
  const restOf = u => !(u.rest && u.rest.length) ? '' : '<p class="hint pad interactionrest">' + pic('history') + ' ' + Hx('SayAlsoInHistory3d2p', "Also in {History}:") + ' '
    + u.rest.map(t => '<a class="at" href="' + esc(urlOf('history') + '?' + (u.shape === 'up' ? 'down' : 'up') + '=' + encodeURIComponent(u.handle) + (t.up ? '&up=' + encodeURIComponent(t.up) : '&type=' + t.id) + '&state=live') + '">' + esc(t.name) + '</a> ' + n(t.count)).join(', ') + '</p>';
  // A list is drawn by what it is made of: intents as cards, links to an intent as rows about that intent, links to an entity as rows about that entity.
  // on an intent: what comes next and what came before are intents, those that answer it whole and the others a line each; its mentions, its views and who follows it are entities
  // (just: the link that was added a moment ago, which stands first: apps/3898679.page.js)
  const linkRows = l => l.shape === 'next' || l.shape === 'previous' ? [l.rows.filter(r => r.id === l.just), l.intents, l.rows.filter(r => r.id !== l.just)].map((part, i) => part.map(r => i === 1 ? card(r, false, 'intent') : actRow(r, 'intentLink', { link: r.id })).join('')).join('')
    : l.rows.map(r => relRow(r, l.shape === 'views' ? 'entityView' : 'entityIntent', { link: r.id, view: l.shape === 'views', on: l.shape === 'mentions' })).join('');
  // on a profile: intents as cards, what the entity did on intents as rows about those intents, the entities around it as rows about those entities
  const listOf = u => u.shape === 'intents' ? u.intents.map(p => card(p, false, 'intent')).join('') : u.shape === 'mentions' ? u.intents.map(p => card(p, false, 'intentEntity')).join('')
    : u.shape === 'ideas' ? u.rows.map(r => actRow(r, 'intentLink', { link: r.id })).join('') : u.shape === 'views' ? u.rows.map(r => actRow(r, 'intentView', { link: r.id, view: true })).join('')
    : u.shape === 'entities' ? u.rows.map(r => relRow(r, 'entity', {})).join('') : u.rows.map(r => relRow(r, 'entityLink', { link: r.id, between: true, ours: r.ours })).join('');
  // Under the menu: what Mench says the chosen entry is, and, for an entry that is not everyone's to see, who sees it.
  const asSentence = t => (!t || /[.!?…:。！？]$/.test(t) ? t || '' : t + '.');      // what a list says of itself, with another sentence after it
  const noteOf = (entry, whose) => entry && entry.partly ? '<div class="sample">' + esc(entry.about ? asSentence(entry.about) + ' ' : '') + Hx('SayEveryoneSeesThisListExceptTheTypesUnder5kxs', "Everyone sees this list except the types under {}. {}", '<a class="at" href="/@HiddenLinks">' + (esc(W('HiddenLinks'))) + '</a>', '' + icon('lock') + (whose ? ' ' + Hx('SayThoseOnlyAndAdministratorsSee4ew0', "Those only {} and {administrators} see.", esc(whose)) : ' ' + Hx('SayThoseOnlyYouAndAdministratorsSee3zta', "Those only you and {administrators} see."))) + '</div>'
    : !entry || (!entry.about && !entry.closed) ? '' : '<div class="sample">' + esc(asSentence(entry.about)) + (entry.closed ? (entry.about ? ' ' : '') + icon('lock') + (whose ? ' ' + Hx('SayOnlyAndAdministratorsSeeThisList3r3r', "Only {} and {administrators} see this list.", esc(whose)) : ' ' + Hx('SayOnlyYouAndAdministratorsSeeThisList86q0', "Only you and {administrators} see this list.")) : '') + '</div>';
  // The entries of a menu Mench lays out (an entity's, an intent's): each under its own name and icon, with how many it holds.
  // The menu of an entity or an intent stays where the reader left it: pressing an entry redraws the page, and the strip of
  // entries comes back scrolled exactly as it was. Only an entry that would be out of sight is brought just into view.
  const strip = { path: '', left: 0 };
  document.addEventListener('click', e => { const s = e.target.closest('.tabs.sub'); if (s) { strip.path = location.pathname.toLowerCase(); strip.left = s.scrollLeft; } }, true);
  function stripHold() {
    const s = document.querySelector('.tabs.sub'); if (!s) return;
    if (strip.path === location.pathname.toLowerCase()) s.scrollLeft = strip.left;
    const on = s.querySelector('[aria-current]'); if (!on) return;
    const box = s.getBoundingClientRect(), r = on.getBoundingClientRect(), more = s.querySelector('[data-lbmore]'), end = box.right - (more ? more.offsetWidth : 0);      // (the button at its end stands over it)
    if (r.left < box.left) s.scrollLeft -= box.left - r.left + 12; else if (r.right > end) s.scrollLeft += r.right - end + 12;
  }
  // `more`: the button at the end of them, for a list that has nothing in it yet (lbEmpties, apps/3898679.page.js)
  const menuOf = (tabs, now, first, href, keep, more = '') => !tabs.length && !more ? '' : '<div class="tabs sub" id="links" role="tablist">' + tabs.map(t => '<a' + (keep ? ' data-keep' : '') + ' href="' + href(t.key === first ? '' : t.key) + '"' + (t.key === now ? ' aria-current="page"' : '')
    + (t.about ? ' title="' + esc(t.about) + '"' : '') + '><span>' + coverIcon(t.cover) + ' ' + esc(t.name) + (t.count === null ? '' : ' <i>' + n(t.count) + '</i>') + '</span></a>').join('') + more + '</div>';      // (no number: the count was taking too long and was left out)
  // Where a list goes on. The next batch loads by itself as the reader nears this point; the button is what does it, and is
  // there to press where a browser cannot watch the page scroll. `into` names the box the batch is added to, when that is
  // not simply the place just above the button; `bare` asks for cards without their row of counts.
  // the next part of a list, loaded by itself as its end comes near (watchMore): a quiet line, a button again only if a load failed
  const moreAt = (href, into, bare) => '<div class="more"><button type="button" class="btn line automore" data-more="' + esc(href) + '"' + (into ? ' data-into="' + into + '"' : '') + (bare ? ' data-bare' : '') + '>' + Hx('SayLoadingMore4lxg', "Loading more…") + '</button></div>';

