  // https://mench.com/@3904759 Left Menu
  /* ---------- pinned in the left menu, and sorted there ----------
     Every signed-in member pins an intent or an entity, an app among them, from its extended menu (@IntentDropdown,
     @EntityDropdown and the other six, and those of a task and of a space), and unpins it there. What is pinned comes
     last in the menu, before the member's profile. An entry of the menu is then carried up or down among the others with
     a mouse; the window of the cog sorts on every screen (apps/7661209.page.js). Both are written at once (apps/3904759.js
     pin, save), and the line that says so takes it back. */
  // an entry of the menu in words, as the server reads one: "@handle", "#hashtag", and either with the app that opens it
  const menuKey = x => !x ? '' : (x.pin === 'intent' ? '#' + x.hashtag : x.handle ? '@' + x.handle : '') + (x.app ? ' @' + x.app : '');
  // Whether an intent or an entity can be pinned in this reader's menu ('pin') or taken out of it ('unpin'). '': the site or their space put it there, and it stays; or it is an app
  // with nothing to open (a connector, a skill, a loop), which stands in no menu: the server says which intents are (`bare`), and LEGEND.viewless which entities
  const pinCan = c => {
    const bare = x => String(x || '').replace(/^[@#]/, '').toLowerCase(), at = (chromeMenu.list || []).filter(x => c.intent ? x.pin === 'intent' && bare(x.hashtag) === bare(c.intent) : x.pin !== 'intent' && !x.app && bare(x.handle) === bare(c.entity));
    return !at.length ? (c.intent ? c.bare : (LEGEND.viewless || []).includes(bare(c.entity))) ? '' : 'pin' : at.some(x => x.own) || (ME.menu && ME.menu.may && ME.menu.may.out) ? 'unpin' : '';
  };
  // the menu as the server has it now, drawn at once. `key`: the entry to bring into sight
  function menuTaken(menu, key) {
    ME.menu = menu; wdg.at = ''; menuDraw(chromeAt);
    const low = String(key || '').toLowerCase(); if (!low) return;
    for (const a of document.querySelectorAll('#nav [data-k], #tabstrip [data-k]')) { const k = a.dataset.k.toLowerCase(); if (k !== low && !k.startsWith(low + ' ')) continue;
      a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); a.classList.add('justpinned'); setTimeout(() => a.classList.remove('justpinned'), 2600); }
  }
  async function pinDo(does, c, num) {
    const what = c.intent ? '#' + String(c.intent).replace(/^#/, '') : '@' + String(c.entity).replace(/^@/, ''), on = does === 'pin';
    const r = await post('/api/pins', on ? { add: what, num } : { remove: what }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    menuTaken(r.menu, on && what);
    if (on) toast(Tx('SayIsInYourLeftMenu1br8', "{} is in your {left menu}", r.name), () => late('menuEdit'), Tx('SaySortTheMenu', "Sort the menu"));
    else toast(Tx('SayIsOutOfYourLeftMenu5qwx', "{} is out of your {left menu}", r.name), () => pinDo('pin', c, r.num ?? undefined), Tx('SayUndo', "Undo"));
  }
  async function menuSort(items, was) {
    const r = await post('/api/leftmenu', { of: 'own', items }).catch(() => null); if (!r || !r.ok) { menuDraw(chromeAt); return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); }
    menuTaken(r.menu); if (was) toast(Tx('SayTheMenuIsSaved', "The menu is saved"), () => menuSort(was), Tx('SayUndo', "Undo"));
  }
  // A menu taller than the window scrolls between the site's logo and the buttons, which keep their place (page/shell.js): an entry held
  // near one of the two brings on the entries that are past it, and no more than those
  const navEdge = (y, box) => { const at = el => el.getBoundingClientRect(), nav = at($('nav')), own = box === $('nav'), top = own ? nav.top : at(document.querySelector('.rail > .brand')).bottom, foot = own ? nav.bottom : at(document.querySelector('.railkeep')).top;
    return y < top + 24 && (own || nav.top < top - 1) ? -1 : y > foot - 24 && (own || nav.bottom > foot + 1) ? 1 : 0; };
  // carried up or down among the others, the member's profile excepted, which closes the menu
  rowSorter($('nav'), { rows: '#nav > a[data-k]', links: true, held: 'navdrag', can: () => menuMine(), box: nav => nav.closest('.rail'), edge: navEdge,
    moved: nav => { const items = [...nav.children].map(a => a.dataset.k).filter(Boolean), was = (chromeMenu.list || []).map(menuKey); if (String(items) !== String(was)) menuSort(items, was); } });
