  // https://mench.com/@3904759 Left Menu
  /* ---------- pinned in the left menu, and sorted there ----------
     Whoever may change their own left menu (menuMay, page/shell.js) pins an intent or an entity, an app among them, from its
     extended menu (@IntentDropdown, @EntityDropdown and the other six, and those of a task and of a space), and takes it out of
     the menu there. What is pinned comes last in the menu, before the member's profile. An entry of the menu is then carried up
     or down among the others with a mouse; the window of the cog sorts on every screen (apps/7661209.page.js). Both are written
     at once (apps/3904759.js pin, save), and the line that says so takes it back. Nobody else is offered either.
     What is pinned is also what somebody works with: its plus opens the writing window with it referenced, so that it is the context of what is written there, and of what an AI model is asked. */
  // an entry of the menu in words, as the server reads one: "@handle", "#hashtag", and either with the app that opens it
  const menuKey = x => !x ? '' : (x.pin === 'intent' ? '#' + x.hashtag : x.handle ? '@' + x.handle : '') + (x.app ? ' @' + x.app : '');
  // Whether an intent or an entity can be pinned in this reader's menu ('pin') or taken out of it ('unpin'). '': their menu is not theirs to change; or it is an app with nothing to
  // open (a connector, a skill, a loop), which stands in no menu: the server says which are (`bare`)
  const pinCan = c => {
    if (!menuMay('own')) return '';
    const bare = x => String(x || '').replace(/^[@#]/, '').toLowerCase(), at = (chromeMenu.list || []).filter(x => c.intent ? x.pin === 'intent' && bare(x.hashtag) === bare(c.intent) : x.pin !== 'intent' && !x.app && bare(x.handle) === bare(c.entity));
    return at.length ? 'unpin' : c.bare ? '' : 'pin';
  };
  // A view is pinned in the left menu of whoever keeps it there, like any intent, and leads to its app as the view narrows it (apps/3904759.js). The press for it, where their menu is theirs to change: `attr` says which view, `cls` how it is drawn
  const pinBtn = (v, attr, cls = '') => { const does = v && v.tag ? pinCan({ intent: v.tag }) : '', says = does === 'unpin' ? Hx('SayTakeItOutOfYourLeftMenu', "Take it out of your {left menu}") : Hx('SayPinItInYourLeftMenu', "Pin it in your {left menu}"); return does ? '<button type="button"' + (cls ? ' class="' + cls + '"' : '') + ' ' + attr + (does === 'unpin' ? ' aria-pressed="true"' : '') + ' title="' + says + '" aria-label="' + says + '">' + icon('thumbtack') + '</button>' : ''; };
  // the menu as the server has it now, drawn at once. `key`: the entry to bring into sight
  function menuTaken(menu, key) {
    ME.menu = menu; wdg.at = ''; menuDraw(chromeAt);
    const low = String(key || '').toLowerCase(); if (!low) return;
    for (const a of document.querySelectorAll('#nav [data-k], #tabstrip [data-k]')) { const k = a.dataset.k.toLowerCase(); if (k !== low && !k.startsWith(low + ' ')) continue;
      a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); a.classList.add('justpinned'); setTimeout(() => a.classList.remove('justpinned'), 2600); }
  }
  /* What is taken out is gone at once, and so is it back as that is taken back (`back`: the entry, and where it stood). Of what is pinned anew the page has no entry to show: the server gives it */
  async function pinDo(does, c, num, back) {
    const what = c.intent ? '#' + String(c.intent).replace(/^#/, '') : '@' + String(c.entity).replace(/^@/, ''), on = does === 'pin', was = ME.menu, list = (was && was.list) || [], at = on ? -1 : list.findIndex(x => low(menuKey(x)) === low(what)), entry = at < 0 ? null : list[at];
    if (entry || back) {
      const now = on ? [...list.slice(0, back.at), back.entry, ...list.slice(back.at)] : list.filter(x => x !== entry), name = (entry || back.entry).name || what; let nth;
      atOnce({ on: 'menu', quiet: true, show: is => menuTaken(is ? { ...was, list: now } : was, is && on && what), to: '/api/pins', body: on ? { add: what, num } : { remove: what }, yes: r => { nth = r.num ?? undefined; menuTaken(r.menu); } });
      return toast(on ? Tx('SayIsInYourLeftMenu1br8', "{} is in your {left menu}", name) : Tx('SayIsOutOfYourLeftMenu5qwx', "{} is out of your {left menu}", name), on ? () => late('menuEdit') : () => pinDo('pin', c, nth, { entry, at }), on ? Tx('SaySortTheMenu', "Sort the menu") : Tx('SayUndo', "Undo"));
    }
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
  rowSorter($('nav'), { rows: '#nav > a[data-k]', links: true, held: 'navdrag', can: () => menuMay('own'), box: nav => nav.closest('.rail'), edge: navEdge,
    moved: nav => { const items = [...nav.children].map(a => a.dataset.k).filter(Boolean), was = (chromeMenu.list || []).map(menuKey); if (String(items) !== String(was)) menuSort(items, was); else menuDraw(chromeAt); } });      // (put back where it was: drawn again, so that each plus stands over its own row)
  // What stands in the writing window of a pin: an empty line for what is written, and the pin under it. A space is written as who reads it, so that what is asked about its work stays with its people
  const withWords = (what, spaces) => '\n' + (what[0] === '@' && (spaces || []).some(x => low(x.handle) === low(what.slice(1))) ? ';' : '') + what;
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-with]'); if (!b) return; e.preventDefault(); e.stopPropagation(); withPin(b.dataset.with); }, true);
  async function withPin(what) { const spaces = what[0] === '@' ? await late('spaceData').catch(() => null) : null; return composer({ text: withWords(what, spaces || mySpaces.list), atStart: true, fresh: true }); }
