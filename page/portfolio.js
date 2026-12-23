  /* ---------- Listings, People, Reservations and Channels (Shervin, 9 December, 9:35 and 10:28 pm) ----------
     What a member's PMS connections brought in, opened for them by the server (portfolio.js). Listings come whole and
     are filtered here, so a filter answers at once and a mass change takes exactly what it shows; people and bookings
     are many, so the server filters them and sends a page at a time. While the server is still opening them the first
     time, the page says how far it has come and asks again. */
  const pf = {
    l: { data: null, q: '', tag: '', type: 'main', genie: '', src: '', pms: '' },
    p: { q: '', kind: '', genie: '', source: '', rows: [], total: 0, more: false, kinds: [], skip: 0, seq: 0, sources: [], gn: { on: 0, off: 0 }, bulk: { on: 0, off: 0 }, can: false },
    r: { view: 'list', q: '', f: {}, sort: '', from: '', days: 30, rows: [], skip: 0, seq: 0 }
  };
  const PF_KIND = { Guests: 'user', TeamUsers: 'id-badge', HomeOwners: 'house-user', Vendors: 'screwdriver-wrench', PhoneBook: 'address-book' };
  const pfMoney = (v, cur) => { if (v === null || v === undefined || v === '') return ''; const x = Number(v); try { return cur ? new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: Math.abs(x) >= 1000 || Number.isInteger(x) ? 0 : 2 }).format(x) : n(Math.round(x * 100) / 100); } catch (e) { return n(Math.round(x * 100) / 100) + ' ' + cur; } };
  const pfDay = (d, year) => { if (!d) return ''; const t = new Date(d + 'T12:00:00'); return isNaN(t) ? d : t.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(year || t.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
  const pfToday = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  const pfShift = (d, days) => { const t = new Date(d + 'T12:00:00'); t.setDate(t.getDate() + days); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
  // a rating as the booking site gives it: out of 10 on Booking.com, in stars elsewhere (they are kept from 1 to 10)
  const pfRate = (site, v) => v === null || v === undefined ? '' : /booking/i.test(site) ? (Math.round(v * 10) / 10).toFixed(1) + '/10' : (Math.round(v / 2 * 100) / 100).toFixed(2) + ' ★';
  const pfX = () => '<button type="button" class="pfx" data-close aria-label="' + Hx('SayClose', "Close") + '">' + icon('times') + '</button>';
  // a picture a booking site or a PMS no longer serves: its place stays, empty
  document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && (t.classList.contains('pfpic') || t.classList.contains('pfface'))) { t.removeAttribute('src'); t.classList.add('none'); } }, true);
  const pfPic = (src, cls) => src ? '<img class="' + cls + '" src="' + esc(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="' + cls + ' none" aria-hidden="true">' + icon('house') + '</span>';
  // the first time a member's connections are opened, the server reads them in parts: the page says how far it is, and asks again
  function pfLoading(handle, view, r) {
    const p = Object.values(r.progress || {}).find(x => x.total) || null;
    setTimeout(() => { if (route()[0] === view) render(); }, 1200);
    return appHead(handle) + '<div class="empty pfload" role="status"><b>' + Hx('SayOpeningWhatYourConnectionsBroughtIn', "Opening what your connections brought in") + '</b>'
      + (p ? Hx('SayOfRead4q6z', "{} of {} read", n(p.done), n(p.total)) + '<span class="pfbar" aria-hidden="true"><i style="width:' + Math.round(p.done / Math.max(1, p.total) * 100) + '%"></i></span>' : Hx('SayThisTakesAMomentTheFirstTime6zyo', "This takes a moment the first time.")) + '</div>';
  }
  const pfNone = handle => appHead(handle) + '<div class="empty"><b>' + Hx('SayNothingBroughtInYet', "Nothing brought in yet") + '</b>' + Hx('SayConnectYourPMSInAndBringItsListingsGuestsAnd01op', "Connect your PMS in {} and bring its listings, guests and bookings in.", '<a class="at" href="' + urlOf('pms') + '">' + esc(W('PMSImporter')) + '</a>') + '</div>';
  const pfPill = (attr, name, options, now, base = '') => '<label class="fpill' + (now !== base ? ' on' : '') + '"><span>' + name + '</span><select ' + attr + ' aria-label="' + name + '">'
    + options.map(([v, label, count]) => '<option value="' + esc(v) + '"' + (v === now ? ' selected' : '') + '>' + label + (count !== undefined ? ' (' + n(count) + ')' : '') + '</option>').join('') + '</select></label>';
  // a record its PMS no longer has, with the day that was found
  const pfGone = day => day && day !== '-' ? Tx('SayDeletedInThePMS8ogl', "Deleted in the PMS, {}", pfDay(day, true)) : Tx('SayDeletedInThePMS2zr6', "Deleted in the PMS");
  const pfFields = list => list.length ? '<dl class="pfdl">' + list.map(f => '<dt>' + esc(f.name) + '</dt><dd>' + (f.type === 'url' && /^https:\/\//.test(f.value) ? '<a href="' + esc(f.value) + '" target="_blank" rel="noopener noreferrer">' + esc(f.value.replace(/^https:\/\/(www\.)?/, '').slice(0, 60)) + '</a>' : esc(f.value)) + '</dd>').join('') + '</dl>' : '';

