  /* Mench for Chrome (apps/7722704.js, extension/). The app's page hands out the extension, says how to install it, lists
     the browsers a member connected (each disconnected, asked first), and is where a browser is connected: the extension
     opens it with a word of its own (?pair=), the member presses Connect, and the key made for that browser is handed to
     the extension through the page itself (window.postMessage, answered by the extension's script on this site), never put
     in an address. */
  const MFC_OS = [[/Mac OS X/, 'mac'], [/Windows/, 'windows'], [/CrOS/, 'chromeos'], [/Android/, 'android'], [/Linux/, 'linux']], MFC_BROWSER = [[/Edg\//, 'edge'], [/Brave/, 'brave'], [/OPR\//, 'opera'], [/./, 'chrome']];
  const mfcName = () => { const ua = navigator.userAgent, pick = list => (list.find(x => x[0].test(ua)) || [null, ''])[1], os = menuSay('BrowserSystems', pick(MFC_OS)), b = menuSay('Browsers', navigator.brave ? 'brave' : pick(MFC_BROWSER)); return os ? b + ' · ' + os : b; };      // what a browser is called until its member names it: its maker and its system
  // whether version a is newer than version b (1.0.10 is newer than 1.0.9)
  const mfcNewer = (a, b) => { const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
  let mfcTurn = 0;
  // A question to the extension in this browser, through the page: its answer, or null when nothing answers in time
  const mfcAsk = (what, extra = {}, wait = 1500) => new Promise(done => {
    const id = 'mfc' + (++mfcTurn) + Math.random().toString(36).slice(2, 8);
    const hear = e => { if (e.source !== window || !e.data || e.data.menchExt !== what + ':re' || e.data.id !== id) return; window.removeEventListener('message', hear); clearTimeout(t); done(e.data); };
    const t = setTimeout(() => { window.removeEventListener('message', hear); done(null); }, wait);
    window.addEventListener('message', hear); window.postMessage({ menchExt: what, id, ...extra }, location.origin);
  });
  const mfcWhen = t => { const a = ago(t); return a === 'now' ? Tx('SayJustNow7at0', "just now") : Tx('SayAgo072k', "{} ago", a); };
  const mfcRow = b => '<li class="mfcrow"><span class="mfcb">' + icon('browser') + '</span><span class="mfcw"><b>' + esc(b.name) + '</b><small class="dim">'
    + Hx('SayConnected2qy5', "Connected {}", esc(mfcWhen(b.time))) + (b.used ? ' · ' + (/^\d{4}-\d{2}-\d{2}$/.test(b.used) ? Hx('SayLastUsed06j6', "last used: {}", esc(usedWhen(b.used))) : Hx('SayUsed443k', "used {}", esc(mfcWhen(b.used)))) : '') + '</small></span>'
    + '<button type="button" class="btn small line" data-mfcdrop="' + esc(b.id) + '" data-name="' + esc(b.name) + '">' + Hx('SayDisconnect', "Disconnect") + '</button></li>';
  const mfcBrowsers = r => !r || !r.rows ? '' : '<section class="mfcsec"><h2>' + Hx('SayYourBrowsers', "Your browsers") + ' <span class="hnum">' + n(r.total) + '</span></h2>'
    + (r.rows.length ? '<ul class="mfclist">' + r.rows.map(mfcRow).join('') + '</ul>' : '<p class="dim">' + Hx('SayNoBrowserIsConnectedYetInstallMenchForChrome4rlf', "No browser is connected yet. Install {Mench for Chrome}, then press {[Connect]} in it.") + '</p>') + '</section>';
  const mfcFeature = (drawn, title, text) => '<li><span class="mfcfi">' + drawn + '</span><span><b>' + title + '</b><small>' + text + '</small></span></li>';      // (`drawn`: its icon, as coverIcon draws it)
  views.chromeext = async () => {
    document.title = W('ChromeExtension') + ' | ' + SITE.name;
    const word = new URLSearchParams(location.search).get('pair') || '';
    if (word) return mfcPairPage(word);
    const [r, ext, offered] = await Promise.all([ME ? get('/api/ext/browsers').catch(() => null) : null, mfcAsk('hello'), get('/api/ext/version').catch(() => null)]);
    const here = urlOf('chromeext'), v = (offered && offered.version) || (r && r.version) || '', old = !!ext && !!ext.version && !ext.store && mfcNewer(v, ext.version);      // (store: Chrome brings that one up to date by itself)
    const state = !ext ? '' : '<p class="mfcstate">' + icon('circle-check') + '<span>' + (ext.connected ? Hx('SayMenchForChromeIsInstalledInThisBrowserAndCon6n6i', "{Mench for Chrome} is installed in this browser and connected as {}.", '<b>@' + esc(ext.handle || '') + '</b>') : Hx('SayMenchForChromeIsInstalledInThisBrowser0744', "{Mench for Chrome} is installed in this browser.")) + '</span>'
      + (ext.connected ? '' : '<button type="button" class="btn small" data-mfcstart>' + Hx('SayConnectThisBrowser', "Connect this browser") + '</button>') + '</p>'
      // installed from the zip, it does not update itself: an older one than this site hands out is told how to bring it up to date
      + (old ? '<p class="mfcstate mfcold">' + icon('arrow-up') + '<span>' + Mx('SayThisBrowserHasVersionAndVersionIsReadyDownlo3br1', "This browser has version {} and version {} is ready. Download it below, put its folder in place of the old one, then press the reload arrow on {Mench for Chrome} in <b>chrome://extensions</b>.", esc(ext.version), esc(v)) + '</span></p>' : '');
    return appHead('ChromeExtension', v ? '<b class="hnum">' + esc(v) + '</b>' : '') + '<div class="mfc">'
      + '<div class="mfchero"><div class="mfclogo">' + pic('ChromeExtension', 'globe') + '</div><div><h2>' + esc(W('ChromeExtension')) + '</h2><p>' + Hx('SayMenchInYourBrowserYourCredentialsWhereYouSig05cr', "{Mench}, in your browser. Your {credentials} where you sign in, and every page you read, cross-referenced with {Mench}.") + '</p></div></div>'
      + '<ul class="mfcfeat">'
      + menuChoices('ChromeFeatures').map(e => mfcFeature(coverIcon(e.cover, 'circle-check'), esc(e.name), esc(e.about || ''))).join('')
      + '</ul>' + state
      + '<section class="mfcsec"><h2>' + Hx('SayInstallIt', "Install it") + '</h2>'
      + '<a class="btn mfcdl" href="' + esc(here) + '/download" target="_self" download>' + icon('download') + '<span>' + Hx('SayDownloadForChrome8l7w', "Download for {Chrome}") + '</span></a>'
      + '<ol class="mfcsteps"><li>' + Hx('SayUnzipTheDownloadItIsAFolderNamedMenchForChro1g5o', "Unzip the download. It is a folder named mench-for-chrome.") + '</li>'
      + '<li>' + Mx('SayOpenChromeExtensionsInChromeAndTurnOnDevelop1s1h', "Open <b>chrome://extensions</b> in {Chrome} and turn on <b>Developer mode</b>, at the top right.") + '</li>'
      + '<li>' + Mx('SayPressLoadUnpackedAndChooseTheMenchForChromeF9986', "Press <b>Load unpacked</b> and choose the mench-for-chrome folder.") + '</li>'
      + '<li>' + Hx('SayPinItFromThePuzzlePieceInTheToolbarOpenItAnd61am', "Pin it from the puzzle piece in the toolbar, open it, and press {[Connect]}. You are brought back here to say yes.") + '</li></ol>'
      + '<p class="dim small">' + Hx('SayItWorksTheSameInEdgeBraveAndOtherBrowsersMad6j61', "It works the same in {Edge}, {Brave} and other browsers made on {Chrome}. Your {credentials} {vault} is for {members} who were given it; snapping pages is for every {member}.") + '</p></section>'
      + (ME ? mfcBrowsers(r) : '<p class="mfcsec dim">' + Hx('SaySignInToSeeTheBrowsersYouConnected9e38', "Sign in to see the browsers you connected.") + '</p>') + mfcPolicy(offered) + '</div>';
  };
  const mfcPolicy = r => r && r.policy ? '<p class="mfcsec small"><a class="u" href="' + esc(r.policy) + '">' + Hx('SayPrivacyPolicy', "Privacy policy") + '</a></p>' : '';      // (once there is one)
  // The page a browser is connected on: who is signing in, what the browser will do, and the answer
  async function mfcPairPage(word) {
    if (!ME) return signInFirst();
    const offered = await get('/api/ext/version').catch(() => null);
    return appHead('ChromeExtension') + '<form class="agask mfcpair" data-mfcpair="' + esc(word) + '" novalidate>'
      + '<h2><span class="mfclogo small">' + pic('ChromeExtension', 'globe') + '</span><span>' + Hx('SayConnectThisBrowserToYourMench22tx', "Connect this browser to your {Mench}") + '</span></h2>'
      + '<p class="agme">' + Hx('SayYouAreSignedInAs5v2g', "You are signed in as {}.", '<b>@' + esc(ME.handle) + '</b>') + '</p>'
      + '<label class="mfcname"><span>' + Hx('SayNameThisBrowser', "Name this browser") + '</span><input class="field" name="name" maxlength="' + longest('CharactersInAName') + '" value="' + esc(mfcName()) + '" autocomplete="off"></label>'
      + '<ul class="mfcgives">' + [Hx('SayPasswordsYouSaveAreLockedInThisBrowserWithAK6yef', "Passwords you save are locked in this browser with a key that only you have. {Mench} keeps them and can open none."), Hx('SayAPageYouOpenSnapOnIsReadInThisBrowserItsAddr3ve3', "A page you open Snap on is read in this browser. Its address, the names on it and the ideas you pick go to {Mench}."),
        Hx('SayWhichOtherPagesYouOpenStaysInThisBrowserNoth2r87', "Which other pages you open stays in this browser. Nothing is sold, or used for ads."), Hx('SayItActsAsYouFromThisBrowserOnlyDisconnectItOn9f5c', "It acts as you, from this browser only. Disconnect it on this page whenever you like.")].map(t => '<li>' + icon('check') + '<span>' + t + '</span></li>').join('') + '</ul>' + mfcPolicy(offered)
      + '<p class="err" role="alert" hidden></p>'
      + '<div class="agbtns"><a class="btn line" href="' + esc(urlOf('chromeext')) + '">' + Hx('SayNotNow', "Not now") + '</a><button class="btn" data-mfcgo>' + Hx('SayAgreeAndConnect', "Agree and connect") + '</button></div></form>';
  }
  async function mfcPair(f) {
    const err = f.querySelector('[role=alert]'), go = f.querySelector('[data-mfcgo]'), say = text => { err.textContent = text; err.hidden = false; go.disabled = false; };
    go.disabled = true; err.hidden = true;
    const hi = await mfcAsk('hello');
    if (!hi) return say(Tx('SayMenchForChromeDidNotAnswerMakeSureItIsInstal89wb', "{Mench for Chrome} did not answer. Make sure it is installed and turned on in this browser, then press {[Connect]} in it again."));
    const r = await post('/api/ext/pair', { name: f.querySelector('[name=name]').value, signer: new URLSearchParams(location.search).get('signer') || '' }).catch(() => null);
    if (!r || !r.ok) return say((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const took = await mfcAsk('pair', { nonce: f.dataset.mfcpair, token: r.token, member: r.member }, 4000);
    if (!took || !took.ok) {                                  // the browser did not take it: the key is taken back at once
      await post('/api/ext/forget', { id: r.id }).catch(() => null);
      return say((took && took.error) || Tx('SayThisRequestToConnectHasRunOutOpenMenchForChr097g', "This request to connect has run out. Open {Mench for Chrome} and press {[Connect]} again."));
    }
    history.replaceState(null, '', urlOf('chromeext'));
    f.outerHTML = '<div class="agask mfcdone"><h2><span class="mfclogo small">' + pic('ChromeExtension', 'globe') + '</span><span>' + Hx('SayThisBrowserIsConnected', "This browser is connected") + '</span></h2>'
      + '<p>' + Hx('SayMenchForChromeIsSignedInAsOpenItFromTheToolb98ul', "{Mench for Chrome} is signed in as {}. Open it from the toolbar to see your {credentials}, or snap the page you are on.", '<b>@' + esc(ME.handle) + '</b>') + '</p>'
      + '<p><a class="btn line" href="' + esc(urlOf('chromeext')) + '">' + Hx('SayYourBrowsers', "Your browsers") + '</a></p></div>';
  }
  document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-mfcpair]'); if (!f) return; e.preventDefault(); mfcPair(f); });
  // the extension's script came after the page asked it: the page is drawn again, once, now that it can answer
  let mfcReady = false;
  window.addEventListener('message', e => { if (e.source !== window || !e.data || e.data.menchExt !== 'ready' || mfcReady) return; mfcReady = true; if (route()[0] === 'chromeext' && !new URLSearchParams(location.search).get('pair') && !document.querySelector('.mfcstate')) render(); });
  document.addEventListener('click', async e => {
    const start = e.target.closest('[data-mfcstart]'), drop = e.target.closest('[data-mfcdrop]');
    if (start) { start.disabled = true; const r = await mfcAsk('start'); if (!r || !r.ok) { start.disabled = false; toast(Tx('SayMenchForChromeDidNotAnswerOpenItFromTheToolb83im', "{Mench for Chrome} did not answer. Open it from the toolbar and press {[Connect]}.")); } return; }
    if (drop) {
      if (!(await sure(Tx('SayDisconnect8skx', "Disconnect {}?", drop.dataset.name), Tx('SayDisconnect', "Disconnect"), Tx('SayMenchForChromeStopsWorkingInThatBrowserUntil3yoo', "{Mench for Chrome} stops working in that browser until it is connected again. Nothing in your {vault} changes.")))) return;
      const r = await post('/api/ext/forget', { id: drop.dataset.mfcdrop }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      toast(Tx('SayDisconnected', "Disconnected")); render();
    }
  });
  /* A story (apps/7722704.story.js): under the intent that references it, what several articles say, side by side. A line for each idea, a column for each outlet, so that
     who says a thing and who leaves it out shows by itself. The ideas stand in the table, and not among the words of the intent once more. */
  const storyWords = p => (p.story ? { keep: true, said: p.story.rows.map(r => '#' + r.hashtag.toLowerCase()).concat('@' + p.story.mark.toLowerCase()) } : {});
  function storyBar(p) {
    const s = p.story; if (!s) return ''; const of = s.outlets.length, art = o => o.articles[0] || {};
    const col = o => '<th scope="col"><a href="/@' + esc(art(o).handle || o.handle) + '" title="' + esc(o.articles.map(a => a.title + (a.day ? ' (' + a.day + ')' : '')).join('\n')) + '">' + avatar(o) + '<span>' + esc(o.name) + '</span></a></th>';
    const row = r => '<tr' + (r.at.length === 1 && of > 1 ? ' class="y"' : '') + '><th scope="row"><a href="/' + esc(r.hashtag) + '">' + esc(r.title) + '</a><small>' + [esc(r.kind), (r.who ? ['<a href="/@' + esc(r.who.handle) + '">' + esc(r.who.name) + '</a>'] : []).concat(r.by ? esc(r.by) : []).join(', ')].filter(Boolean).join(' · ') + '</small></th>'
      + '<td class="stn">' + (r.at.length === 1 && of > 1 ? Hx('SayOnlyOne', "Only one") : Hx('SayOf0d97', "{} of {}", r.at.length, of)) + '</td>'
      + s.outlets.map((o, i) => '<td>' + (r.at.includes(i) ? '<span class="stc on" title="' + Hx('SaySaysIt6ufz', "{} says it", esc(o.name)) + '">' + icon('check') + '</span>' : '<span class="stc" title="' + Hx('SayLeavesItOut8gok', "{} leaves it out", esc(o.name)) + '"></span>') + '</td>').join('') + '</tr>';
    return '<div class="card story"><p class="sth"><span><b>' + (s.articles === 1 ? Hx('Say1ArticleTellsThisStory9jkd', "1 article tells this story.") : Hx('SayArticlesTellThisStory039x', "{} articles tell this story.", s.articles)) + '</b> ' + Hx('SayEachIdeaStandsHereOnceAndEveryArticleThatSay0hy9', "Each idea stands here once, and every article that says it is behind it.") + '</span></p>'
      + '<div class="utw"><table class="stt"><thead><tr>' + menuHeads('StoryColumns', { who: 'stn' }) + s.outlets.map(col).join('') + '</tr></thead><tbody>' + s.rows.map(row).join('') + '</tbody></table></div>'
      + (p.mine ? '<details class="sta"><summary>' + icon('plus') + Hx('SayAddAnArticle', "Add an article") + '</summary><p>' + Hx('SayOpenTheArticleInChromeAndPressSnapOnceItsIde8luv', "Open the article in {Chrome} and press Snap. Once its ideas are on {Mench}, it offers to add them to this story.") + ' <a class="at" href="' + urlOf('chromeext') + '">' + Hx('SayMenchForChrome1sht', "{Mench for Chrome}") + '</a></p></details>' : '') + '</div>';
  }
