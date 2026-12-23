  /* ---------- All AI Agents: an agent asks to be let in ----------
     An agent a member is connecting sends them to this site, and this is what they are asked: who is asking, by its own
     user where the ledger knows where it sends people back to, and by the name it gives itself otherwise; where they will
     be sent once they answer; and what it may do, which nothing chooses for them. Their answer goes to the server, which
     says where to go next. It is never drawn inside another page. */
  /* The connections of AI agents, as rows of Connectors' one list of connections (Shervin, 10 December, 2:40 pm: "merge
     the AI models with all the other connections, as they are also connections"). Each row says whether it is live and
     when it was last used; what else there is to say of it is under it. Two kinds: a member's connection to an AI app
     with a key of theirs, a user they named (one to each app); and an agent that brings Mench in (@FullAccess), signed
     in from its own app. d: /api/agents. Each row: { at: when it was last active, html }. */
  function agentRows(d) {
    const mayName = k => (d.scopes.find(x => x.key === k) || { name: k }).name;
    // how to connect: the post that says it, whole, with where it is on the ledger
    const steps = p => !p ? '' : '<details class="aghow"><summary>' + icon('list-check') + '<span>' + esc(p.title) + '</span>' + icon('chevron-down') + '</summary><div class="text">' + rich(p.text, p.known, p.files, 'home').html + '</div>'
      + '<p class="agsrc"><a class="tag" href="/' + esc(p.hashtag) + '">#' + esc(p.hashtag) + '</a> <a class="at" href="/@' + esc(p.author.handle) + '">@' + esc(p.author.handle) + '</a></p></details>';
    const row = (key, iconHtml, name, href, sub, live, when, details) => { const open = pmsWide.has(key);
      return '<article class="pmsc' + (open ? ' open' : '') + '" data-pmskey="' + esc(key) + '"><div class="pmsl">'
        + '<span class="pmsnm"><a class="pmsln" href="' + esc(href) + '"' + (href.startsWith('/@') ? ' data-glance="' + esc(href.slice(1)) + '"' : '') + '><span class="pmsci">' + iconHtml + '</span><b>' + esc(name) + '</b></a><span class="pmsls">' + sub + '</span></span>'
        + '<span class="pmsst">' + live + '</span><span class="pmswhen">' + when + '</span>'
        + '<span class="pmsb"><button type="button" class="pmsib pmstg" data-pmswide="' + esc(key) + '" aria-expanded="' + open + '"' + pmsTip(Hx('SayDetails', "Details")) + '>' + icon('chevron-down') + '</button></span></div>'
        + '<div class="pmsd"' + (open ? '' : ' hidden') + '>' + details + '</div></article>'; };
    const ok = tip => '<span class="pmsok" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' + pic('InSync', 'circle-check') + '</span>';
    const out = [];
    for (const a of d.agents) {
      const c = a.key.conn;
      if (c) {
        const bad = a.last && !a.last.ok;
        out.push({ at: c.used || c.since || 0, bad: !!bad, html: row('ai-' + c.handle.toLowerCase(), coverIcon(c.cover, 'robot') || avatar(a, 's'), c.name, '/@' + c.handle, esc(a.name) + (a.default ? ' <span class="aidfb" data-glance="@' + esc(a.default.handle) + '">' + icon('star') + esc(a.default.name) + (a.default.model ? ': ' + esc(a.default.model) : '') + '</span>' : ''),
          bad ? '<span class="agbad" title="' + esc(a.last.error) + '">' + icon('circle-xmark') + ' <span>' + esc(a.last.error) + '</span></span>' : ok(Tx('SayConnectedWithYourKey', "Connected with your key")),
          c.used ? cnxWhen('used', c.used) : '<span class="dim cnxt" tabindex="0" title="' + Hx('SayNotUsedYet94fi', "not used yet") + '" aria-label="' + Hx('SayNotUsedYet94fi', "not used yet") + '">–</span>',
          '<p class="pmsm"><a href="/@' + esc(c.handle) + '" data-glance="@' + esc(c.handle) + '">@' + esc(c.handle) + '</a> · <a href="/@' + esc(a.handle) + '" data-glance="@' + esc(a.handle) + '">' + esc(a.name) + '</a> ' + Hx('SayConnected7q58', "· connected {}", pmsAgo(c.since)) + '</p>'
          + (a.key.version ? '<p class="pmsev">' + icon('robot') + '<span>' + Hx('SayItAnswersWithTheNewestVersionYourKeyCanUseWh24si', "It answers with {}, the newest version your key can use, when a note references @{}.", '<a href="/@' + esc(a.key.version.handle) + '" data-glance="@' + esc(a.key.version.handle) + '">' + esc(a.key.version.name) + '</a>', esc(a.handle)) + '</span></p>' : '')
          + (bad ? '<p class="pmsrun bad">' + icon('circle-xmark') + ' <span>' + esc(a.last.error) + '</span></p>' : '')
          // Default AI, the same setting as in AI Settings: the connection that is it says so, any other is made it with one press
          + (a.default ? '<p class="pmsev">' + icon('star') + '<span>' + Hx('SayThisIsYourItAnswersANoteThatReferencesAndDoe7hso', "This is your {}: it answers a note that references @{}, and does the AI features you gave to nobody else.", esc(a.default.name), esc(a.default.handle)) + '</span></p>' : '')
          + '<p class="pmsacts"><button type="button" class="btn small line" data-aiopen="' + esc(a.handle) + '">' + Hx('SayManage', "Manage") + '</button>'
          + (!a.default && d.defaultAI ? ' <button type="button" class="btn small line" data-aidefault="' + esc(a.handle) + '" data-aidfof="' + esc(d.defaultAI.handle) + '">' + icon('star') + ' ' + Hx('SayMakeItMy02s3', "Make it my {}", esc(d.defaultAI.name)) + '</button>' : '') + '</p>' + steps(a.steps.partial)) });
      }
      for (const k of a.connections) out.push({ at: k.used || k.time || 0, html: inRow(k, a) });
    }
    for (const k of d.connections) out.push({ at: k.used || k.time || 0, html: inRow(k, null) });
    // an agent that brings Mench in: what it calls itself, what it may do, where it sends the member back to, and the way to end it
    function inRow(k, a) {
      return row('in-' + k.id, a ? avatar(a, 's') : icon('plug'), k.name, a ? '/@' + a.handle : '#', (a ? esc(a.name) + ' · ' : '') + esc(d.full ? d.full.name : ''), ok(Tx('SayItCanReachMench2t16', "It can reach Mench")),
        k.used ? cnxWhen('used', k.used) : cnxWhen('connected', k.time),
        '<p class="pmsm">' + esc(mayName(k.may)) + (k.back ? ' ' + Hx('SayReturnsTo0tln', "· returns to {}", esc(k.back)) : '') + ' ' + Hx('SayConnected7q58', "· connected {}", pmsAgo(k.time)) + '</p>'
        + '<p class="pmsacts"><button type="button" class="btn small line bad" data-keydrop="' + esc(k.id) + '" data-ask="' + Hx('SayEndTheConnectionTheAgentStopsReachingMenchAt3swc', "End the connection {}? The agent stops reaching Mench at once.", esc(k.name)) + '" data-word="' + Hx('SayEnd', "End") + '" data-failed="' + Hx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again") + '">' + Hx('SayEnd', "End") + '</button></p>'
        + steps(a ? a.steps.full : d.other));
    }
    return out;
  }
  // the address an agent is given to bring Mench in, said once under the connections
  const agentAddress = d => '<p class="agaddr"><span>' + Hx('SayConnectorAddress', "Connector address") + '</span><code>' + esc(d.address) + '</code><button type="button" class="btn small" data-agcopy="' + esc(d.address) + '" data-said="' + Hx('SayCopied', "Copied") + '">' + Hx('SayCopy', "Copy") + '</button></p>';
  // When a connection was last synced or used (Shervin, 11 December, 3:32 pm): the time alone, as short as it is said
  // ("38m", "23h"), so the column stays clean. The pointer on it says the whole of it, "Synced 38 minutes ago" or "Used
  // 23 hours ago", and the date. What the column is, is said once, by the clock on the line of Live Connections.
  const agoWords = t => { const s = (Date.now() - new Date(t).getTime()) / 1000, m = Math.floor(s / 60), h = Math.floor(s / 3600), d = Math.floor(s / 86400), y = Math.floor(s / 31536000);
    if (!(s >= 60)) return Tx('SayJustNow7at0', "just now");
    return s < 3600 ? (m === 1 ? Tx('Say1MinuteAgo90be', "1 minute ago") : Tx('SayMinutesAgo3j8p', "{} minutes ago", n(m))) : s < 86400 ? (h === 1 ? Tx('Say1HourAgo3kgw', "1 hour ago") : Tx('SayHoursAgo1d5r', "{} hours ago", n(h)))
      : s < 31536000 ? (d === 1 ? Tx('Say1DayAgo1v9r', "1 day ago") : Tx('SayDaysAgo3c6z', "{} days ago", n(d))) : (y === 1 ? Tx('Say1YearAgo4ak2', "1 year ago") : Tx('SayYearsAgo2xeu', "{} years ago", n(y))); };
  function cnxWhen(how, t) {
    if (!t) return '<span class="dim">–</span>';
    let full = ''; try { full = new Date(t).toLocaleString(); } catch (e) { full = ''; }
    const said = (how === 'synced' ? Tx('SaySynced5jhu', "Synced {}", agoWords(t)) : how === 'used' ? Tx('SayUsed49u8', "Used {}", agoWords(t)) : Tx('SayConnected2qy5', "Connected {}", agoWords(t))) + (full ? ' · ' + full : '');
    return '<span class="cnxt" tabindex="0" title="' + esc(said) + '" aria-label="' + esc(said) + '">' + esc(ago(t) || '–') + '</span>';
  }
  // the clock that says what the times are, on the line of Live Connections: its name where the pointer rests
  const cnxClock = () => { const name = W('LastSyncedOrUsed'); return '<span class="cnxclock" tabindex="0" title="' + esc(name) + '" aria-label="' + esc(name) + '">' + pic('LastSyncedOrUsed', 'clock') + '</span>'; };
  // the reason an agent's request to connect was turned away (?refused=), said where agents are connected
  const agentRefused = refused => refused === 'app' ? Hx('SayMenchDoesNotKnowTheAppThatSentYouHereRemoveM23w8', "Mench does not know the app that sent you here. Remove Mench in that app, add it again, and connect once more.")
    : refused === 'address' ? Hx('SayTheAppThatSentYouHereAskedToBeAnsweredAtAnAd3yth', "The app that sent you here asked to be answered at an address it did not register. Nothing was connected.")
    : refused ? Hx('SayTheAppThatSentYouHereAskedInAWayMenchDoesNot53ss', "The app that sent you here asked in a way Mench does not take. Nothing was connected.") : '';
  function agentAsk(word, a) {
    const home = '<a class="btn line" href="' + urlOf('pms') + '#aimodels">' + esc(W('PMSImporter')) + '</a>';
    if (window.top !== window.self) return '<div class="agask"><h2><span>' + Hx('SayAnAgentAsksToConnectToYourMench9z7i', "An agent asks to connect to your Mench") + '</span></h2><p>' + Hx('SayOpenThisPageInAWindowOfItsOwnToAnswer0nx3', "Open this page in a window of its own to answer.") + '</p><p><a class="btn" target="_top" href="' + esc(location.pathname + location.search) + '">' + Hx('SayOpenIt', "Open it") + '</a></p></div>';
    if (!a || !a.ok) return '<div class="agask"><h2><span>' + Hx('SayThisRequestToConnectHasRunOut', "This request to connect has run out") + '</span></h2><p>' + Hx('SayGoBackToTheAppThatSentYouHereAndConnectAgain5bsr', "Go back to the app that sent you here and connect again. A request waits half an hour for its answer.") + '</p><p>' + home + '</p></div>';
    const who = a.agent ? '<a href="/@' + esc(a.agent.handle) + '" data-glance="@' + esc(a.agent.handle) + '">' + esc(a.agent.name) + '</a>' : '<b>' + esc(a.name) + '</b>';
    return '<form class="agask" data-agask="' + esc(word) + '" novalidate>'
      + '<h2>' + (a.agent ? avatar(a.agent) : '<span class="agq">' + icon('robot') + '</span>') + '<span>' + Hx('SayAsksToConnectToYourMench5zoz', "{} asks to connect to your Mench", who) + '</span></h2>'
      + '<p class="agme">' + Hx('SayYouAreSignedInAs5v2g', "You are signed in as {}.", '<b>@' + esc(ME.handle) + '</b>') + '</p>'
      + '<p class="agto">' + icon('arrow-right') + '<span>' + (a.back.local ? Hx('SayOnceYouAnswerYouAreSentBackToAnAppOnThisDevi799v', "Once you answer, you are sent back to an app on this device.") : Hx('SayOnceYouAnswerYouAreSentBackTo0bmi', "Once you answer, you are sent back to {}.", '<b>' + esc(a.back.host) + '</b>')) + '</span></p>'
      + (a.agent ? '' : '<p class="agwarn">' + icon('circle-question') + '<span>' + (a.back.local ? Hx('SayMenchCannotTellWhichAppOnThisDeviceIsAskingI2swd', "Mench cannot tell which app on this device is asking: {} is what it calls itself. Go on only if you started this yourself, a moment ago.", '<b>' + esc(a.name) + '</b>')
          : Hx('SayMenchDoesNotKnowThisAppByWhereItSendsYouBack8c8u', "Mench does not know this app by where it sends you back: {} is what it calls itself. Go on only if you started this yourself, a moment ago, in an app you trust.", '<b>' + esc(a.name) + '</b>')) + '</span></p>')
      + (a.full ? '<p class="err">' + Hx('SayYouHaveConnectionsTheMostAMemberHoldsEndOneF3u7i', "You have {} connections, the most a member holds. End one first.", esc(a.most)) + '</p><p>' + home + '</p>'
        : '<fieldset class="apks"><legend>' + Hx('SayWhatItMayDo', "What it may do") + '</legend>' + a.scopes.map(x => '<label><input type="radio" name="may" value="' + esc(x.key) + '"><span><b data-glance="@' + esc(x.handle) + '">' + esc(x.name) + '</b><small>' + esc(x.about) + '</small></span></label>').join('') + '</fieldset>')
      + '<p class="hint">' + Hx('SayItActsAsYouItReadsWhatYouCanReadYourLimitedN5tfe', "It acts as you: it reads what you can read, your limited notes and your messages included, and what it writes is written as you. A note by someone else can ask an agent to do things, so let an agent that writes ask you first. You end the connection on this page whenever you like.") + '</p>'
      + '<p class="err" role="alert" hidden></p>'
      + '<div class="agbtns"><button type="button" class="btn line" data-agno>' + Hx('SayDoNotConnect', "Do not connect") + '</button>' + (a.full ? '' : '<button class="btn" data-aggo disabled>' + Hx('SayConnect', "Connect") + '</button>') + '</div></form>';
  }
  async function agentAnswer(f, may) {
    const err = f.querySelector('[role=alert]'), all = [...f.querySelectorAll('button')];
    all.forEach(b => { b.disabled = true; }); err.hidden = true;
    const r = await post('/api/connect', { r: f.dataset.agask, may }).catch(() => null);
    if (r && r.ok && r.to) { location.href = r.to; return; }                    // back to the agent: with what it needs when the answer was yes, with the refusal otherwise
    if (r && r.gone) return render();
    err.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); err.hidden = false;
    all.forEach(b => { b.disabled = b.hasAttribute('data-aggo') && !f.querySelector('input[name=may]:checked'); });
  }
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('[data-agask]'), go = f && f.querySelector('[data-aggo]'); if (go) go.disabled = !f.querySelector('input[name=may]:checked'); });
  document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-agask]'); if (!f) return; e.preventDefault(); const may = f.querySelector('input[name=may]:checked'); if (may) agentAnswer(f, may.value); });
  document.addEventListener('click', async e => {
    const t = e.target.closest ? e.target : null, no = t && t.closest('[data-agno]'), copy = t && t.closest('[data-agcopy]');
    if (no) { e.preventDefault(); return agentAnswer(no.closest('form'), ''); }
    if (!copy) return;
    try { await navigator.clipboard.writeText(copy.dataset.agcopy); toast(copy.dataset.said); }
    catch (err) { const c = copy.parentNode.querySelector('code'), sel = window.getSelection(); if (c && sel) { const range = document.createRange(); range.selectNodeContents(c); sel.removeAllRanges(); sel.addRange(range); } }      // copying is blocked here: the address is selected instead
  });
  // PMS Importer (Shervin, 8 December): the PMSs the ledger lists under @PMSApps, as a shelf like the apps', the member's
  // own connections, and for each what it has brought in, a preview of what it holds, and the import of what is left
  // ticked there. A connection's credentials are typed into a window and sent once, and the server keeps them as private values: nothing here
  // keeps them, and nothing the server answers holds one.
  /* All AI Agents (Shervin, 8 December; a dashboard since 10 December, 2:16 pm: "simplified to just the view-only dashboard
     that links to the Connectors app for managing those AI agents"). How many AI agents there are, which this member has
     connected and how, and the way to Connectors, where every key is added, changed and removed and agents are let in.
     Referenced in a post, @AllAIAgents still has every agent the member connected answer it (ai.js). */
  views.agents = async () => {      // off the App Store on 12 December (Shervin): the AI apps are in Connectors, so its address leads there, an agent's sign-in included
    location.replace(urlOf('pms') + location.search + '#aimodels');
    return appHead('AllAIAgents') + '<p class="hint pad">' + Hx('SayTakingYouTo3bpy', "Taking you to {}…", esc(W('PMSImporter'))) + '</p>';
  };
