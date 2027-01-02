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
  // the button that begins a task, on the day it is given, beside the name of Tasks: in its list and in its calendar
  const taskNew = (day = '') => '<button type="button" class="btn small" data-tnew="' + esc(day) + '">' + icon('plus') + '<span>' + Hx('SayNewTask', "New {task}") + '</span></button>';
  // Keep as a Skill, where a press on it is all it takes (apps/7704290.page.keep.js): on an update of a task, and on a message of a conversation with a guest. Lit, it is one already. `of`: that conversation
  const skillBtn = (tag, on, of = '') => { const e = doEntry('keepSkill'); return !e.name ? '' : '<button type="button" class="skb' + (on ? ' on' : '') + '" data-skkeep="' + esc(tag) + '"' + (of ? ' data-of="' + esc(of) + '"' : '') + ' aria-label="' + esc(e.name) + '" title="' + esc(e.name) + '">' + coverIcon(e.cover, 'bolt') + '</button>'; };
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
  /* For how long what somebody writes holds (apps/7723776.until.js): until it is changed, up to a day, or until they are asked on a day whether it still does. A choice and, where it takes one, its day; `holdsLine` is the line of it for the words of an intent, out of what a form holds */
  const holdsPick = id => '<span class="holdsfor"><select class="field" id="' + id + '" name="holds" aria-label="' + Hx('SayHowLongItHolds', "How long it holds") + '"><option value="">' + Hx('SayHoldsUntilItIsChanged', "Holds until it is changed") + '</option>' + ['HoldsUntil', 'CheckAgainOn'].map(h => '<option value="' + h + '">' + esc(W(h)) + '</option>').join('') + '</select><input class="field" type="date" name="holdsday" min="' + dayOf(new Date()) + '" aria-label="' + Hx('SayDay', "Day") + '" hidden></span>';
  const holdsLine = d => (d.get('holds') && d.get('holdsday') ? '@' + H(d.get('holds')) + ' ' + d.get('holdsday') : '');
  document.addEventListener('change', e => { const s = e.target.closest('.holdsfor select'); if (!s) return; const day = s.parentElement.querySelector('input'); day.hidden = !s.value; day.required = !!s.value; if (s.value) day.focus(); });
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
  // who asked the same before, when, and who answered it: over the box of a conversation with an AI model, and in the window of a new intent (apps/3467924.before.js)
  const answeredSays = b => { const day = '<time datetime="' + esc(b.time) + '" title="' + esc(new Date(b.time).toLocaleString()) + '">' + esc(agoWords(b.time)) + '</time>', who = '<b>' + esc(b.by.name) + '</b>'; return b.asked.mine ? Hx('SayYouAskedThisAndAnswered0b23', "You asked this {}, and {} answered", day, who) : Hx('SayAskedThisAndAnswered7jwt', "{} asked this {}, and {} answered", '<b>' + esc(b.asked.by.name) + '</b>', day, who); };
  // when a key was last used: how long ago, or the day alone, where that is all that is kept (apps/3901682.keys.js)
  const usedWhen = t => /^\d{4}-\d{2}-\d{2}$/.test(t) ? dueLabel(t) : agoWords(t);
  const pmsAgo = t => ago(t) === 'now' ? Hx('SayJustNow7at0', "just now") : Hx('SayAgo072k', "{} ago", esc(ago(t)));
  // how long until a loop runs next, as short as the times of its last run are said: "9m", "8h", "3d"
  const loopUntil = t => { const s = (new Date(t).getTime() - Date.now()) / 1000; return !(s > 30) ? Tx('SayAMoment8apw', "a moment") : s < 3600 ? Tx('SayM26r3', "{}m", Math.max(1, Math.round(s / 60))) : s < 86400 ? Tx('SayH7zlk', "{}h", Math.round(s / 3600)) : Tx('SayD9grl', "{}d", Math.round(s / 86400)); };
  // How often a loop runs, said shortly and in the reader's own clock: "Daily 5:00 pm", "Hourly :34", "Mondays 5:01 pm",
  // "Every 15 min". Mench keeps the schedule in UTC; the day and the hour here are moved to where the reader is, so a
  // loop of Monday 00:01 UTC reads "Sundays 5:01 pm" in Vancouver. Any other schedule is its five fields.
  const loopOften = l => {
    if (l.every !== undefined) return l.every > 0 ? bgOften(l.every) : Tx('SayAtAStart', "At a start");      // one Mench keeps for itself: so many seconds, or once at each start of a server
    const o = l.often; if (!o) return l.cron || (l.starts || []).map(e => e.name).join(', ');      // (one that waits for no time says what starts it)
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
  /* How a loop did in the last days: how many of its runs did something, what the others came to, and what it cost. In its line of the list (apps/7704290.page.js) and on its own page */
  const loopLately = (x, whole) => {
    if (!x) return ''; const did = x.did + x.part, cost = x.cost ? cxCost(x.cost) : ''; if (!x.runs) return Hx('SayNoRunInTheLastDays8brm', "No run in the last {} days", n(x.days));
    const rest = [x.part && Hx('SayDidAPartOfTheirWork0ejz', "{} did a part of their work", n(x.part)), x.not && Hx('SayWereNotDone77q9', "{} were not done", n(x.not)), whole && x.none && Hx('SayFoundNothingNew0fzd', "{} found nothing new", n(x.none))].filter(Boolean);
    return [!did ? Hx('SayNoneOfRunsDidSomething7k08', "None of {} runs did something", n(x.runs)) : Hx('SayOfRunsDidSomething30dh', "{} of {} runs did something", n(did), n(x.runs)), ...(whole ? rest : []), cost && esc(cost)].filter(Boolean).join(', ') + (whole ? ' <span class="dim">(' + Hx('SayTheLastDays3xmo', "the last {} days", n(x.days)) + ')</span>' : '');
  };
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
  // the rules of the law an answer of Genie AI kept to (apps/9347229.js), each a press away: for whoever looks at a draft, never for the guest
  const lawKept = list => (list && list.length ? '<p class="lawkept">' + pic('GenieLaw', 'scale-balanced') + '<span>' + Hx('SayItKeptToTheLaw0ljm', "It kept to the law: {}", list.map(r => '<a class="u" href="/' + esc(r.tag) + '">' + esc(r.name) + '</a>' + (r.at ? ' <small>(' + esc(r.at) + ')</small>' : '')).join(', ')) + '</span></p>' : '');
  // the facts an answer of Genie AI stands on, each a press away, and the rule that beats every skill it comes under (apps/7704294.rules.js): for the same readers
  const gaStands = t => (t.facts && t.facts.length ? '<p class="lawkept">' + pic('SkillFacts', 'list-check') + '<span>' + Hx('SayItGoesBy3v9v', "It goes by: {}", t.facts.map(f => '<a class="u" href="/@' + esc(f.handle) + '">' + esc(f.name) + '</a>').join(', ')) + '</span></p>' : '')
    + (t.rule ? '<p class="lawkept">' + pic('GenieRules', 'shield-check') + '<span>' + Hx('SayARuleThatBeatsEverySkill2vjm', "A rule that beats every {skill}: {}", '<a class="u" href="/' + esc(t.rule.tag) + '">' + esc(t.rule.says) + '</a>') + '</span></p>' : '');
  const chatHref = key => appOn('messages', /^in:/i.test(key) ? key.slice(3) : '') + (/^in:/i.test(key) ? '' : '/' + key.replace(/^ai:/i, '').split('+').map(h => '@' + plainly(h.replace(/^@/, '') || ME.handle)).join('+'));
  const chatKey = arg => { const at = String(arg || ''); return !at || /^(in|ai):/i.test(at) ? at : at.includes('@') ? at.split('+').map(h => h.replace(/^@/, '')).join('+') : 'in:' + at; };
  // the story of a home, a guest or a booking: all that happened to it (apps/3445693.page.story.js)
  const storyBtn = h => '<a class="btn small line" href="' + esc(appOn('story', '@' + h)) + '">' + pic('Story', 'timeline') + '<span>' + esc(W('Story')) + '</span></a>';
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
  // who writes: the AI model that is asked where nothing is chosen (`first`: what that is, where it is not their default), each AI app a member connected, and each of its versions
  const agModel = (to, choices, label, first = '') => '<select class="field aifby agm" ' + label + '><option value=""' + (to ? '' : ' selected') + '>' + esc(first || (W('DefaultAI') === 'DefaultAI' ? Tx('SayYourDefaultAIModel85vz', "Your default {AI model}") : W('DefaultAI'))) + '</option>'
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
  const dpHeld = (apps, widgets) => Tx('SayAppsWidgets6dfc', "{} {apps}, {} {widgets}", n(apps), n(widgets));      // what a site's left menu holds, in numbers alone
  // On a reply that offers a new version of an intent of the reader's: a press that opens it beside the intent
  const offerOf = p => !p.offers || !ME ? '' : '<div class="trn aeoffer">' + icon('feather') + '<span>' + (p.offers.taken ? Hx('SayYouTookWordsFromThisVersionInto8pm9', "You took words from this {version} into {}.", '<a class="u" href="/' + esc(p.offers.to) + '">#' + esc(p.offers.to) + '</a>') : Hx('SayANewVersionOfYourIntent4aoq', "A new {version} of your {intent} {}", '<a class="u" href="/' + esc(p.offers.to) + '">#' + esc(p.offers.to) + '</a>')) + '</span>'
    + (p.offers.taken ? '' : '<button type="button" class="btn line small" data-aeoffer="' + esc(p.hashtag) + '" data-to="' + esc(p.offers.to) + '">' + Hx('SaySeeWhatItChanges', "See what it changes") + '</button>') + '</div>';
  // What somebody proposes, for an intent or for an agent, with why and how that stands; and for whoever may say yes or no to it the presses that do (apps/7775451.page.offers.js). `told`: what stands over it says who proposes it and for what
  const proposalOf = (x, told = false) => { if (!x || !ME) return ''; const on = x.to ? '<a class="u" href="/' + esc(x.to.tag) + '">' + esc(x.to.title) + '</a>' : x.of ? '<a class="u" href="' + esc(appOn('apps', '@' + x.of.handle)) + '">' + esc(x.of.name) + '</a>' : '', by = '<a class="u" href="/@' + esc(x.by.handle) + '">' + esc(x.by.name) + '</a>', at = ' data-version="' + esc(x.version) + '" data-name="' + esc(x.title) + '"' + (x.kind === 'part' ? ' data-in="' + esc(x.to.title) + '"' : x.to ? '' : ' data-of="' + esc(x.of ? x.of.name : '') + '"');
    return '<div class="trn aeoffer">' + icon('feather') + '<span>' + (told ? '' : x.state === 'yes' ? Hx('SayTakenFor59j4', "Taken for {}", on) : x.state === 'no' ? Hx('SayNotTakenFor2qi0', "Not taken for {}", on) : x.mine ? Hx('SayYouProposeThisForItWaitsForAYesOrANo6td9', "You propose this for {}. It waits for a yes or a no", on) : x.kind === 'part' ? Hx('SayProposesAPartOf1u5r', "{} proposes a part of {}", by, on) : x.to ? Hx('SayProposesAChangeTo2sn0', "{} proposes a change to {}", by, on) : Hx('SayProposesSomethingFor7kfp', "{} proposes something for {}", by, on))
      + (x.kind && x.kind !== 'part' ? ' <span class="dim">' + esc((menuChoices('WhatGuidesAI').find(c => c.key === x.kind) || {}).name || '') + '</span>' : '') + (told && x.kind === 'part' && x.words && x.words.includes('\n') ? '<span class="prpart">' + esc(x.words.split('\n').slice(1).join('\n').trim()) + '</span>' : '') + (x.sources && x.sources.length ? '<span class="prpart">' + x.sources.map(a => '<a class="u" href="' + esc(a) + '" target="_blank" rel="noopener nofollow">' + esc(a) + '</a>').join(' ') + '</span>' : '') + (x.why ? (told && !x.kind ? '' : '<br>') + '<span class="dim">' + esc(x.why) + '</span>' : '') + '</span>'
      + (x.yours ? (x.to && x.kind !== 'part' ? '<button type="button" class="btn line small" data-aeoffer="' + esc(x.tag) + '" data-to="' + esc(x.to.tag) + '">' + Hx('SaySeeWhatItChanges', "See what it changes") + '</button>' : '') + '<button type="button" class="btn small" data-pryes="' + esc(x.tag) + '"' + at + '>' + Hx('SayYes', "Yes") + '</button><button type="button" class="btn line small" data-prno="' + esc(x.tag) + '"' + at + '>' + Hx('SayNo', "No") + '</button>' : '') + '</div>'; };
  /* What waits for somebody's yes (apps/10957.asks.js): a superpower that is asked for, or what its writer may do only with a yes. It says which and where, how that stands, and what exactly would be done; whoever may say yes or no has the presses that do (apps/10957.page.js) */
  const waitsOf = (x, tag) => { if (!x || !x.what || !ME) return ''; const at = ' data-ask="' + esc(tag) + '"', what = '<a class="u" href="/@' + esc(x.what.handle) + '" data-glance="@' + esc(x.what.handle) + '">' + esc(x.what.name) + '</a>' + (x.space ? ' <span class="dim">' + esc(x.space.name) + '</span>' : ''), by = x.who ? esc(x.who.name) : '', gives = x.kind === 'power';
    return '<div class="trn aeoffer supwait">' + coverIcon(x.what.cover, 'star') + '<span>' + (gives ? what + '<br>' : '') + '<span class="dim">' + (x.state === 'done' ? (gives ? Hx('SaySaidYes3m2r', "{} said yes", by) : Hx('SaySaidYesAndItWasDone4tkt', "{} said yes, and it was done", by)) : x.state === 'no' ? Hx('SaySaidNo1uai', "{} said no", by) : x.state === 'busy' ? Hx('SaySaidYesItIsBeingDone3cgw', "{} said yes. It is being done", by) : x.state === 'not' ? Hx('SaySaidYesAndItDidNotWork6oae', "{} said yes, and it did not work: {}", by, esc(x.said || '')) : gives ? esc(x.what.about || '') : Hx('SayItIsDoneOnceSomebodySaysYes', "It is done once somebody says yes")) + '</span>'
      + (x.facts && x.facts.length ? '<details class="supfacts"><summary>' + Hx('SayExactlyWhatIsDone', "Exactly what is done") + '</summary><ul>' + x.facts.map(f => '<li><span class="dim">' + esc(f.key) + '</span> ' + (f.handle ? '<a class="u" href="/@' + esc(f.handle) + '">' + esc(f.says) + '</a>' : f.tag ? '<a class="u" href="/' + esc(f.tag) + '">' + esc(f.says) + '</a>' : esc(f.says)) + '</li>').join('') + '</ul></details>' : '') + '</span>'
      + (x.yours ? '<button type="button" class="btn small" data-supyes' + at + '>' + Hx('SayYes', "Yes") + '</button>' + (x.first ? '<button type="button" class="btn line small" data-supyes="first"' + at + '>' + Hx('SayYesAndAskMeEachTime0l02', "Yes, and ask me each time") + '</button>' : '') + '<button type="button" class="btn line small" data-supno' + at + '>' + Hx('SayNo', "No") + '</button>' : '') + '</div>'; };
  const TRIGGER = /(^|[\s(\[{"'])(\*{2,3}|_{2,3}|~~|[+\-!?:;.,|=_~^*]?)([@#])([A-Za-z0-9._]{0,40})$/;
  const trigger = ta => { if (ta.selectionStart !== ta.selectionEnd) return null; const upto = ta.value.slice(0, ta.selectionStart), m = TRIGGER.exec(upto); return m ? { sign: m[3], q: m[4], from: upto.length - m[4].length } : null; };
  const tip = text => '<li class="tip">' + text + '</li>';
  // the member's own spaces, as the window New read them last (apps/44403.page.js, spaceData): a change to one has them read again (at: 0)
  const mySpaces = { at: 0, list: null, read: null };
  // How long a model has been out, on the left of the information icon, with the exact date it was released on hovering
  // over it. In days, counted from the day Mench keeps (@ReleasedOn, UTC).
  const wage = v => { if (!v.released) return ''; const t = Date.parse(v.released + 'T00:00:00Z'); if (isNaN(t)) return '';
    // in days, months and years: "New" on its first day, then 1D, 2D, 3D, then 1M, 2M from a month on, then 1Y, 2Y from a
    // year on. Months and years are counted on the calendar, in UTC, as the day is kept.
    const now = new Date(), r = new Date(t), d = Math.max(0, Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - t) / 86400000));
    const months = Math.max(0, (now.getUTCFullYear() - r.getUTCFullYear()) * 12 + now.getUTCMonth() - r.getUTCMonth() - (now.getUTCDate() < r.getUTCDate() ? 1 : 0));
    const said = d < 1 ? Tx('SayNew', "New") : months < 1 ? Tx('SayD76zi', "{}D", d) : months < 12 ? Tx('SayM0wz0', "{}M", months) : Tx('SayY04cy', "{}Y", Math.floor(months / 12));
    const day = new Date(v.released + 'T12:00:00Z').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }), tip = Tx('SayReleasedOn33cj', "Released on {}", day);
    return '<span class="wage" tabindex="0" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + esc(said) + '</span>'; };
  // What a reply is called: Mench's name for it, Public Reply, where everyone will read it; a reply to a limited intent is kept to
  // that intent's readers (readers.js), so it is not called public
  const replyWord = limited => limited ? Tx('SayReply', "{Reply}") : W('PublicReply');
  // the mark a reply opens with, as Mench has it; `as`: 'CommunityNotes', an intent that says another is not right
  const replyMark = as => { const mark = ((word(as || 'PublicReply') || {}).cover || '').trim(); return /^[+\-!?:;.,|=_~^*]#$/.test(mark) ? mark : as ? '!#' : '+#'; };
  // Spaces, as somebody chooses among them, and who reads what is kept to some: in more than @SpacesBeforeASearch says, the list is searched
  const spaceMany = () => Number(decides('SpacesBeforeASearch'));
  // how many lines of a short list stand there before the rest goes behind a press, and how many names are offered while somebody types, wherever they are
  const lineFirst = () => Number(decides('LinesShownAtFirst')), nameMany = () => Number(decides('NamesSuggestedWhileTyping'));
  const faceMany = () => Number(decides('FacesInARow'));      // and how many faces stand side by side, where several belong to one thing
  const spaceWords = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const whoWay = (x, list = mySpaces.list || []) => { const out = []; for (let t = x; t && t.under; ) { t = list.find(y => y.id === t.under); if (t) out.unshift(t.name); } return out.join(' › '); };
  const whoList = xs => xs.length < 2 ? xs[0] || '' : Tx('SayAnd8uyy', "{} and {}", xs.slice(0, -1).join(', '), xs[xs.length - 1]);
  /* Who reads what carries these limits, in the words that go on from "read by": [{ mark: ';@Crew', name: 'Crew' }], each by what Mench says its mark does (limits.js). `it`: what stands there for whom it
     is for. whoLets: whether they say whom it is for, and not only whom it is not for, or when. whoAny, whoNot: that one names whom it is for, or is not for, on its own */
  const WHO_DOES = ['entity', 'intent'].flatMap(by => ['', ' all', ' out', ' out all'].map(how => by + how));      // for whom, any of them or all; not for whom; once they have read one, or all; until they have
  const whoDoes = x => x.does || (LEGEND.limits || {})[String(x.mark).slice(0, 2)] || '', whoAny = x => whoDoes(x) === WHO_DOES[0], whoNot = x => whoDoes(x) === WHO_DOES[2], whoLets = list => list.some(x => whoAny(x) || whoDoes(x) === WHO_DOES[1]);
  const whoOr = xs => xs.length < 2 ? xs[0] || '' : Tx('SayOr6hra', "{} or {}", xs.slice(0, -1).join(', '), xs[xs.length - 1]);
  function readersSay(list, it = '') {
    const [any, every, not, none, once, both, until, past] = WHO_DOES.map(does => list.filter(x => whoDoes(x) === does).map(x => x.name || String(x.mark).slice(1)));
    const all = xs => xs.length < 2 ? xs : [Tx('SayWhoeverIsInAllOf6rrf', "whoever is in all of {}", whoList(xs))]; let says = it || whoList([...any, ...all(every)]) || Tx('SayEveryMember4wk9', "every {member}");
    if (not.length + none.length) says = Tx('SayButNot37cu', "{}, but not {}", says, whoOr([...not, ...all(none)]));
    for (const xs of [whoOr(once), whoList(both)]) if (xs) says = Tx('SayOnceTheyHaveRead0d6q', "{}, once they have read {}", says, xs);
    for (const xs of [whoOr(until), whoList(past)]) if (xs) says = Tx('SayUntilTheyHaveRead3sr8', "{}, until they have read {}", says, xs);
    return says;
  }
  /* Who can open an intent kept to these spaces, counted (GET /api/spaces?reads=1 gives it for each space, /api/spaces/reach for several):
     placed in one of them (`in`), in a space above, in a space under, signed up on its site, or administering the whole one. The number is of everyone who can
     read the intent, so it can be higher than the one Spaces shows. The line that says who they are stands out where most of them
     are in none of the spaces that were chosen: that is when an intent reaches further than its writer may think. */
  const reachHeld = new Map();
  // known of one space; asked of the server for several, once, and `then` is called when it is there
  function reachFor(ps, only, then) {
    const one = ps.length === 1 && ps[0].reach, key = ps.map(x => x.handle.toLowerCase()).sort().join(',') + (only ? '!' : '');
    if (one) return only ? { n: one.in + one.above + one.site, in: one.in, above: one.above, under: 0, signed: 0, site: one.site } : one;
    if (ps.length && !reachHeld.has(key)) { reachHeld.set(key, null); ask('/api/spaces/reach?to=' + encodeURIComponent(ps.map(x => x.handle).join(',')) + (only ? '&only=1' : '')).then(a => { if (a && a.ok) reachHeld.set(key, a); else reachHeld.delete(key); then(); }); }
    return reachHeld.get(key) || null; }
  const reachParts = (r, name) => whoList([r.in && (name ? Tx('SayIn8hig', "{} in {}", n(r.in), name) : Tx('SayInTheseSpaces85qn', "{} in these {spaces}", n(r.in))),
    r.under && (r.under === 1 ? Tx('Say1InASpaceUnder89ti', "1 in {a space} under") : Tx('SayInSpacesUnder3uzr', "{} in {spaces} under", n(r.under))), r.above && (r.above === 1 ? Tx('Say1InASpaceAbove97wh', "1 in {a space} above") : Tx('SayInSpacesAbove2mvy', "{} in {spaces} above", n(r.above))),
    r.signed && Tx('SayWhoSignedUpThere6j7g', "{} who signed up there", n(r.signed)), r.site && (r.site === 1 ? Tx('Say1WhoAdministersTheSite3s5s', "1 who administers the {site}") : Tx('SayWhoAdministerTheSite52n4', "{} who administer the {site}", n(r.site)))].filter(Boolean));
  const sapText = t => esc(t || '').replace(/\n/g, '<br>');
  const sapDay = d => { if (!/^\d{4}-\d{2}-\d{2}/.test(d || '')) return d || ''; const [y, m, dd] = d.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  // something to be counted: its picture, its name, and how many
  function sapThing(name, about, v, data, cover, does = 'data-sapstep') {
    const step = (sign, way) => '<button type="button" class="btn small line" ' + does + '="' + way + '" aria-label="' + (way > 0 ? Hx('SayOneMore60db', "One more {}", esc(name)) : Hx('SayOneFewer8w0b', "One fewer {}", esc(name))) + '">' + sign + '</button>';
    return '<div class="sapitem' + (Number(v) > 0 ? ' on' : '') + '"' + data + '>' + (cover ? '<span class="sappic">' + coverIcon(cover, 'box') + '</span>' : '') + '<span class="sapname"><b>' + esc(name) + '</b>' + (about ? '<small>' + sapText(about) + '</small>' : '') + '</span><span class="sapstep">' + step('−', -1)
      + '<input class="field" type="text" inputmode="decimal" maxlength="12" value="' + esc(String(v || '')) + '" placeholder="0" aria-label="' + Hx('SayHowMany6war', "How many {}", esc(name)) + '">' + step('+', 1) + '</span></div>';
  }
  // what a day, a time of it, or an hour is written in
  const sapType = x => (x.time ? (x.kind === 'date' ? 'datetime-local' : 'time') : x.kind);
  // the day a choice of a day stands for, for the home that was picked: the day its next guest checks out (which can be chosen at any time: with none booked, its day comes later), or today
  const sapWhen = (out, home, today) => !out ? sapDay((home && home.day) || today) : !home ? '' : home.next === undefined ? Tx('SayReadingItsReservations2da7', "Reading its {reservations}…") : home.next ? sapDay(home.next) : Tx('SayNoneIsBookedYetItGetsItsDayAsSoonAsOneIs4us6', "None is booked yet. It gets its day as soon as one is");
  // several of a list, each ticked, or `one` of a long one: it is narrowed by what is typed, and what is ticked stays in sight
  const sapSomes = new Map();
  function sapSome(tag, rows, on, one) {
    sapSomes.set(tag, { rows, one }); return '<div class="sapsome" data-sapsome="' + esc(tag) + '">' + (rows.length > 8 ? '<div class="excombo">' + icon('search') + '<input class="field" type="search" data-sapsomeq autocomplete="off" placeholder="' + Hx('SayTypePartOfItsName', "Type part of its name") + '" aria-label="' + Hx('SayTypePartOfItsName', "Type part of its name") + '"></div>' : '')
      + (rows.length > 1 && !one ? '<label class="saptick sapevery"><input type="checkbox" data-sapevery><span><b>' + Hx('SayAllOfThese', "All of these") + '</b></span></label>' : '') + '<div class="sapticks">' + sapTicks(tag, on, '') + '</div></div>';
  }
  const sapTicks = (tag, on, typed) => { const words = low(typed).split(/\s+/).filter(Boolean); const { rows, one } = sapSomes.get(tag); return rows.filter(x => on.includes(x.h) || words.every(w => low([x.t, x.nick, x.address, x.parent, x.about].join(' ')).includes(w))).map(x => '<label class="saptick"><input type="' + (one ? 'radio" name="sapone' : 'checkbox') + '" value="' + esc(x.h) + '"' + (on.includes(x.h) ? ' checked' : '') + '><span><b>' + esc(x.t) + '</b>' + (x.address || x.parent || x.about ? '<small>' + esc([x.address, x.parent, x.about].filter(Boolean).join(' · ')) + '</small>' : '') + '</span></label>').join('') || '<p class="dim">' + Hx('SayNothingOnTheListFits', "Nothing on the list fits") + '</p>'; };
  // (ticked or unticked, it is told to whatever drew it: this form, or the walk through a tree)
  const sapTicked = box => { const shown = [...box.querySelectorAll('.sapticks input')], every = box.querySelector('[data-sapevery]'); if (every) { const k = shown.filter(x => x.checked).length; every.checked = !!k && k === shown.length; every.indeterminate = !!k && k < shown.length; } box.dispatchEvent(new CustomEvent('sapsome', { bubbles: true, detail: { tag: box.dataset.sapsome, on: shown.filter(x => x.checked).map(x => x.value) } })); };
  document.addEventListener('input', e => { if (!e.target.matches || !e.target.matches('[data-sapsomeq]')) return; const box = e.target.closest('[data-sapsome]'), at = box.querySelector('.sapticks'); at.innerHTML = sapTicks(box.dataset.sapsome, [...at.querySelectorAll('input:checked')].map(x => x.value), e.target.value); });
  document.addEventListener('change', e => { const box = e.target.closest && e.target.closest('[data-sapsome]'); if (!box || !['checkbox', 'radio'].includes(e.target.type)) return; if (e.target.matches('[data-sapevery]')) for (const x of box.querySelectorAll('.sapticks input')) x.checked = e.target.checked; sapTicked(box); });
