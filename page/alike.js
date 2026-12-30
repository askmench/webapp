  // https://mench.com/@6287 Apps
  /* ---------- what several apps say alike ----------
     An app's own part of the page (apps/<id>.page.js) is there while something of that app is. What more than one of them says stands here, so none has to bring another along for a word:
     a day and how long ago it was, how often something runs, a sum, the address of an app on something, the choice of an AI model. */
  const low = v => String(v || '').toLowerCase();
  const rxSafe = h => String(h).replace(/[^A-Za-z0-9_]/g, '\\$&');      // handles are letters and digits; a name used in a pattern is made safe all the same
  // a day of the reader's own calendar as it is written, and how a due date is said: Today, Tomorrow, the weekday within a week, else its date, with its time where it has one, by the clock as the reader writes it
  const dayOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function dueLabel(due) {
    if (!due) return '';
    const [y, m, d] = due.slice(0, 10).split('-').map(Number), at = new Date(y, m - 1, d), now = new Date();
    const diff = Math.round((at - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000), time = due.length > 10 ? ' ' + new Date(y, m - 1, d, ...due.slice(11).split(':').map(Number)).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
    return (diff === 0 ? Tx('SayToday', "Today") : diff === 1 ? Tx('SayTomorrow', "Tomorrow") : diff === -1 ? Tx('SayYesterday', "Yesterday") : diff > 1 && diff < 7 ? at.toLocaleDateString(undefined, { weekday: 'long' })
      : at.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(y !== now.getFullYear() ? { year: 'numeric' } : {}) })) + time;
  }
  const dueLine = () => new RegExp('^@(' + H('DueDate') + '|' + H('StartAfter') + ')(\\s|$)', 'i');      // the lines of a task that hold its two dates: its window shows them as fields
  /* One month of a calendar to choose a day from: a week from Monday to Sunday, six of them whatever the month, so that nothing moves from one to the next. The days of the month before and after
     fill what it leaves: gray, and chosen like any other. p: { y, m, sel }, the month on show and the day that is chosen. A press in it is read by calPress */
  function calMonth({ y, m, sel }) {
    const today = dayOf(new Date()), first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7;
    const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(y, m, 1 - lead + i), v = dayOf(d);
      return '<button type="button" data-tday="' + v + '"' + (d.getMonth() === m ? '' : ' class="off" aria-label="' + esc(d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })) + '"')
        + (v === sel ? ' aria-pressed="true" data-tfocus' : '') + (v === today ? ' aria-current="date"' : '') + '>' + d.getDate() + '</button>'; }).join('');
    return '<div class="tcalh"><button type="button" class="ins" data-tcal="-1" aria-label="' + Hx('SayTheMonthBefore', "The month before") + '">' + (icon('chevron-left') || '‹') + '</button><b aria-live="polite">' + esc(first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })) + '</b>'
      + '<button type="button" class="ins" data-tcal="1" aria-label="' + Hx('SayTheMonthAfter', "The month after") + '">' + (icon('chevron-right') || '›') + '</button></div>'
      + '<div class="tcal">' + [...Array(7)].map((_, i) => '<i>' + esc(new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2)) + '</i>').join('') + cells + '</div>';
  }
  // what a press in it means: 'month' where an arrow moved the one on show, the day that was pressed, or ''
  function calPress(e, p) { const nav = e.target.closest('[data-tcal]'), day = e.target.closest('[data-tday]');
    if (nav) { const d = new Date(p.y, p.m + Number(nav.dataset.tcal), 1); p.y = d.getFullYear(); p.m = d.getMonth(); return 'month'; } return day ? day.dataset.tday : ''; }
  // a moment, with its time; a day; and a span of days
  const tmStamp = iso => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
  const anyOf = names => new Intl.ListFormat(document.documentElement.lang || undefined, { type: 'disjunction' }).format(names);      // one of these: Ana, Bob or Cara
  const prDay = d => { if (!d) return ''; const [y, m, dd] = d.split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); };
  const prSpan = p => { const [a, b] = [prDay(p.start), prDay(p.end)]; return a.replace(/,? \d{4}$/, '') + ' – ' + b; };
  // how long ago: in whole words, and as short as a list says it
  const agoWords = t => { const s = (Date.now() - new Date(t).getTime()) / 1000, m = Math.floor(s / 60), h = Math.floor(s / 3600), d = Math.floor(s / 86400), y = Math.floor(s / 31536000);
    if (!(s >= 60)) return Tx('SayJustNow7at0', "just now");
    return s < 3600 ? (m === 1 ? Tx('Say1MinuteAgo90be', "1 minute ago") : Tx('SayMinutesAgo3j8p', "{} minutes ago", n(m))) : s < 86400 ? (h === 1 ? Tx('Say1HourAgo3kgw', "1 hour ago") : Tx('SayHoursAgo1d5r', "{} hours ago", n(h)))
      : s < 31536000 ? (d === 1 ? Tx('Say1DayAgo1v9r', "1 day ago") : Tx('SayDaysAgo3c6z', "{} days ago", n(d))) : (y === 1 ? Tx('Say1YearAgo4ak2', "1 year ago") : Tx('SayYearsAgo2xeu', "{} years ago", n(y))); };
  const pmsAgo = t => ago(t) === 'now' ? Hx('SayJustNow7at0', "just now") : Hx('SayAgo072k', "{} ago", esc(ago(t)));
  // how long until a loop runs next, as short as the times of its last run are said: "9m", "8h", "3d"
  const loopUntil = t => { const s = (new Date(t).getTime() - Date.now()) / 1000; return !(s > 30) ? Tx('SayAMoment8apw', "a moment") : s < 3600 ? Tx('SayM26r3', "{}m", Math.max(1, Math.round(s / 60))) : s < 86400 ? Tx('SayH7zlk', "{}h", Math.round(s / 3600)) : Tx('SayD9grl', "{}d", Math.round(s / 86400)); };
  // How often a loop runs, said shortly and in the reader's own clock: "Daily 5:00 pm", "Hourly :34", "Mondays 5:01 pm",
  // "Every 15 min". Mench keeps the schedule in UTC; the day and the hour here are moved to where the reader is, so a
  // loop of Monday 00:01 UTC reads "Sundays 5:01 pm" in Vancouver. Any other schedule is its five fields.
  const loopOften = l => {
    if (l.every !== undefined) return l.every > 0 ? bgOften(l.every) : Tx('SayAtAStart', "At a start");      // one Mench keeps for itself: so many seconds, or once at each start of a server
    const o = l.often; if (!o) return l.cron;
    const two = v => String(v).padStart(2, '0'), at = new Date(); at.setUTCHours(o.hour || 0, o.minute || 0, 0, 0);
    const clock = at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }).replace(/\s?([ap])\.?\s?m\.?$/i, (m, a) => ' ' + a.toLowerCase() + 'm');
    const shift = at.getDay() - at.getUTCDay(), moved = shift > 1 ? -1 : shift < -1 ? 1 : shift;      // the reader's day against UTC's, at that hour: a day before, the same, or a day after
    const DAYS = [0, 1, 2, 3, 4, 5, 6].map(d => menuSay('DaysOfTheWeek', d)), SHORT = [0, 1, 2, 3, 4, 5, 6].map(d => menuSay('DaysInShort', d));
    if (o.kind === 'minute') return Tx('SayEveryMinute', "Every minute");
    if (o.kind === 'minutes') return Tx('SayEveryMin6vab', "Every {} min", o.every);
    if (o.kind === 'hourly') return Tx('SayHourly88ob', "Hourly :{}", two(o.minute));
    if (o.kind === 'hours') return Tx('SayEveryH0iuf', "Every {}h :{}", o.every, two(o.minute));
    if (o.kind === 'daily') return Tx('SayDaily45g7', "Daily {}", clock);
    if (o.kind === 'weekly') { const days = o.days.map(d => (d + moved + 7) % 7); if (days.length === 5 && [1, 2, 3, 4, 5].every(d => days.includes(d))) return Tx('SayWeekdays0gdv', "Weekdays {}", clock); return days.length === 7 ? Tx('SayDaily45g7', "Daily {}", clock) : (days.length === 1 ? DAYS[days[0]] : days.map(d => SHORT[d]).join(', ')) + ' ' + clock; }
    if (o.kind === 'monthly') return moved ? l.cron : o.days.length === 1 ? Tx('SayMonthlyDay279v', "Monthly, day {} {}", o.days[0], clock) : Tx('SayMonthlyDays18iv', "Monthly, days {}, {}", new Intl.ListFormat(document.documentElement.lang || undefined).format(o.days.map(String)), clock);
    return l.cron;
  };
  const bgOften = ms => ms < 60000 ? Tx('SayEveryS9np8', "Every {} s", Math.round(ms / 1000)) : ms < 3600000 ? Tx('SayEveryMin6vab', "Every {} min", Math.round(ms / 60000)) : Tx('SayEveryH6qbt', "Every {} h", Math.round(ms / 360000) / 10);
  const loopWhen = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  // how something Mench does by itself stands
  const bgState = st => st === 'ok' ? Tx('SayOnTime', "On time") : st === 'running' ? Tx('SayRunningNow', "Running now") : st === 'late' ? Tx('SayLate', "Late") : st === 'stuck' ? Tx('SayStuck', "Stuck") : st === 'failing' ? Tx('SayFailing', "Failing") : st === 'waiting' ? Tx('SayWaitingForTheServerToStart', "Waiting for the server to start") : st === 'paused' ? Tx('SayPaused', "Paused") : st;
  // whether an intent is a loop of the reader's to look at: its own page says how it runs (apps/3904406.page.js). And whether it is a report of the inventory (apps/7929284.page.js)
  const loopOf = p => !!ME && (p.known || []).some(k => low(k.split(' ')[0]) === '@' + low(H('Loops')));
  const ivIsReport = t => { const h = H('InventoryReport'); return new RegExp('(^|\\s)@' + rxSafe(h) + '(?![A-Za-z0-9_])', 'im').test(String(t.text || '')); };
  // a sum in its currency; what a question to an AI model costs, in US$; and how many tokens it has
  const gbMoney = (v, cur) => { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: String(cur || 'USD').toUpperCase() }).format(Number(v) || 0); } catch (e) { return (Number(v) || 0).toFixed(2) + ' ' + cur; } };
  const cxCost = c => c === null || c === undefined ? '' : c >= 0.1 ? '$' + c.toFixed(2) : c >= 0.01 ? '$' + c.toFixed(3) : c > 0 ? '$' + c.toFixed(4) : '$0';
  const cxTokens = t => shortNum(Math.round(t || 0));
  // what a number says with what it counts, as a term of a task does: minutes with the hours they make, an amount with its currency
  const termSays = x => { const v = String(x.value || '').trim(), n = Number(v);
    if (x.unit === 'min' && n > 0) return n >= 60 ? Tx('SayMinHMin46q3', "{} min ({} h {} min)", n, Math.floor(n / 60), n % 60) : Tx('SayMin1ukc', "{} min", n);
    return x.unit && x.unit !== 'min' && v !== '' && isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: Math.min(20, Math.max(2, (v.split('.')[1] || '').length)) }) + ' ' + x.unit : v; };      // (as many decimals as were written: what an answer of an AI model cost is far less than a cent)
  // the address of an app on something: Context, a conversation (its key: a thread of a connection, people, an AI model), a search
  const ctxAt = of => appOn('context', of), ctxTokens = v => n(Math.round(v || 0));      // `of`: '@Handle', or '#Hashtag'
  const chatHref = key => appOn('messages', /^in:/i.test(key) ? key.slice(3) : '') + (/^in:/i.test(key) ? '' : '/' + key.replace(/^ai:/i, '').split('+').map(h => '@' + plainly(h.replace(/^@/, '') || ME.handle)).join('+'));
  const chatKey = arg => { const at = String(arg || ''); return !at || /^(in|ai):/i.test(at) ? at : at.includes('@') ? at.split('+').map(h => h.replace(/^@/, '')).join('+') : 'in:' + at; };
  const searchAt = text => urlOf('explore') + typedTo(String(text || '').trim());
  // an intent opened as a sheet, a document or a presentation, and the row of those it is opened as already and those it could be (Drive, apps/5990204.page.js)
  const driveHref = (a, tag) => '/' + String(a.handle).toLowerCase() + '/' + encodeURIComponent(tag);
  const driveBar = p => { const list = p.drive || []; if (!list.length) return '';
    const on = list.filter(a => a.on), off = list.filter(a => !a.on);
    return '<div class="drvbar" aria-label="' + esc(W('Drive')) + '">' + on.map(a => '<a class="drvchip on" href="' + driveHref(a, p.hashtag) + '">' + coverIcon(a.cover, 'file') + '<span>' + esc(a.name) + '</span></a>').join('')
      + off.map(a => '<a class="drvchip" href="' + driveHref(a, p.hashtag) + '" title="' + Hx('SayOpenThisAs9n33', "Open this as {}", esc(a.name)) + '">' + icon('plus') + '<span>' + esc(a.name) + '</span></a>').join('') + '</div>'; };
  // where a visitor was going when they were asked to sign in (?next=), or ''
  const onward = () => {
    const next = new URLSearchParams(location.search).get('next') || '';
    const page = next.split(/[?#]/)[0].toLowerCase();
    // an agent's request to connect is long, and comes back whole once its member has signed in (Connectors)
    const most = [appPath('apps'), appPath('pms'), appPath('agents')].includes(page) && /[?&]connect=[A-Za-z0-9_-]{40,6000}$/.test(next) ? 6200 : 600;
    return next.length <= most && /^\/(?![\/\\])/.test(next) && !/[\s\\]/.test(next) && page !== urlOf('login') && page !== urlOf('logout') ? next : '';
  };
  const ctxFrom = () => onOf(route()[1]).entity;      // the entity whose Context a page was opened from
  const ctxNs = (k, of = k) => k < of ? Hx('SayOfIntents7gid', "{} of {} {intents}", n(k), n(of)) : k === 1 ? Hx('Say1Intent2zao', "1 {intent}") : Hx('SayIntents0htp', "{} {intents}", n(k)), ctxPics = k => k === 1 ? Hx('Say1PictureOrVideo0lhe', "1 picture or video") : Hx('SayPicturesAndVideos5skj', "{} pictures and videos", n(k));      // how many of them, in words
  // who writes: the AI model that is asked where nothing is chosen, each AI app a member connected, and each of its versions
  const agModel = (to, choices, label) => '<select class="field aifby agm" ' + label + '><option value=""' + (to ? '' : ' selected') + '>' + esc(W('DefaultAI') === 'DefaultAI' ? Tx('SayYourDefaultAIModel85vz', "Your default {AI model}") : W('DefaultAI')) + '</option>'
    + choices.map(c => '<optgroup label="' + esc(c.app.name) + '"><option value="' + esc(c.app.handle) + '"' + (String(to).toLowerCase() === c.app.handle.toLowerCase() ? ' selected' : '') + '>' + Hx('SayWhicheverModelItAnswersWith3zvd', "{}, whichever {model} it answers with", esc(c.app.name)) + '</option>'
      + c.versions.map(v => '<option value="' + esc(v.handle) + '"' + (String(to).toLowerCase() === String(v.handle).toLowerCase() ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</optgroup>').join('') + '</select>';
  // which entity something added is about: the member, a project of theirs, or the entity whose Context it was opened from (`list`: as the server says them)
  const ctxAbout = (list, now) => fl('ctxabout', Tx('SayWhatItIsAbout', "What it is about"), '<select class="field" id="ctxabout" name="about">' + (list || []).map((x, i) => '<option value="' + esc(x.handle) + '"' + ((now ? now.toLowerCase() === x.handle.toLowerCase() : !i) ? ' selected' : '') + '>' + esc(x.name) + (x.you ? ' (' + Hx('SayYou8pmq', "you") + ')' : '') + '</option>').join('') + '</select>',
    Hx('SayAnAIModelIsToldItWhenAnIntentReferencesThisE5m1a', "{An AI model} is told it when {an intent} references this {entity}. What is about you goes with every question of yours."));
  // whether the page is open as an app of the device, and whether the device is Apple's
  const asAnApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const onApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // A name as a signature: drawn by hand on a sheet of 600 by 200 (its strokes, as the walk keeps them: apps/44328.page.js), or written
  const SIG_OK = /^(?:M\d{1,3} \d{1,3}(?:L\d{1,3} \d{1,3})*){1,200}$/;
  const sigShow = (name, drawn, cls) => drawn && SIG_OK.test(drawn)
    ? '<svg class="agrsig drawn ' + (cls || '') + '" viewBox="0 0 600 200" role="img" aria-label="' + Hx('SayTheDrawnSignatureOf13a2', "The drawn signature of {}", esc(name)) + '"><path d="' + esc(drawn) + '" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<span class="agrsig hand ' + (cls || '') + '">' + esc(name) + '</span>';
  // how the reader's calendar is set, once Calendar has said it (apps/44349.page.js)
  const cal = { set: null, open: false };
