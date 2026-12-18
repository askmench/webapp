  /* Mench for Chrome (Shervin, 14 December 2026, 5:18 pm; apps/7722704.js, extension/). The app's page hands out the
     extension, says how to install it, lists the browsers a member connected (each disconnected, asked first), and is where
     a browser is connected: the extension opens it with a word of its own (?pair=), the member presses Connect, and the key
     made for that browser is handed to the extension through the page itself (window.postMessage, answered by the
     extension's script on this site), never put in an address. */
  const MFC_OS = () => [[/Mac OS X/, Tx('SayMac', "Mac")], [/Windows/, Tx('SayWindows', "Windows")], [/CrOS/, 'ChromeOS'], [/Android/, Tx('SayAndroid', "Android")], [/Linux/, Tx('SayLinux', "Linux")]], MFC_BROWSER = () => [[/Edg\//, Tx('SayEdge', "Edge")], [/Brave/, Tx('SayBrave', "Brave")], [/OPR\//, Tx('SayOpera', "Opera")], [/./, Tx('SayChrome', "Chrome")]];
  const mfcName = () => { const ua = navigator.userAgent, pick = list => (list.find(x => x[0].test(ua)) || [null, ''])[1], os = pick(MFC_OS()), b = navigator.brave ? Tx('SayBrave', "Brave") : pick(MFC_BROWSER()); return os ? b + ' · ' + os : b; };      // what a browser is called until its member names it: its maker and its system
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
    + Hx('SayConnected2qy5', "Connected {}", esc(mfcWhen(b.time))) + (b.used ? ' · ' + Hx('SayUsed443k', "used {}", esc(mfcWhen(b.used))) : '') + '</small></span>'
    + '<button type="button" class="btn small line" data-mfcdrop="' + esc(b.id) + '" data-name="' + esc(b.name) + '">' + Hx('SayDisconnect', "Disconnect") + '</button></li>';
  const mfcBrowsers = r => !r || !r.rows ? '' : '<section class="mfcsec"><h2>' + Hx('SayYourBrowsers', "Your browsers") + ' <span class="hnum">' + n(r.total) + '</span></h2>'
    + (r.rows.length ? '<ul class="mfclist">' + r.rows.map(mfcRow).join('') + '</ul>' : '<p class="dim">' + Hx('SayNoBrowserIsConnectedYetInstallMenchForChrome4rlf', "No browser is connected yet. Install Mench for Chrome, then press Connect in it.") + '</p>') + '</section>';
  const mfcFeature = (ic, title, text) => '<li><span class="mfcfi">' + icon(ic) + '</span><span><b>' + title + '</b><small>' + text + '</small></span></li>';
  views.chromeext = async () => {
    document.title = W('ChromeExtension') + ' | ' + SITE.name;
    const word = new URLSearchParams(location.search).get('pair') || '';
    if (word) return mfcPairPage(word);
    const [r, ext, offered] = await Promise.all([ME ? get('/api/ext/browsers').catch(() => null) : null, mfcAsk('hello'), get('/api/ext/version').catch(() => null)]);
    const here = urlOf('chromeext'), v = (offered && offered.version) || (r && r.version) || '', old = !!ext && !!ext.version && mfcNewer(v, ext.version);
    const state = !ext ? '' : '<p class="mfcstate">' + icon('circle-check') + '<span>' + (ext.connected ? Hx('SayMenchForChromeIsInstalledInThisBrowserAndCon6n6i', "Mench for Chrome is installed in this browser and connected as {}.", '<b>@' + esc(ext.handle || '') + '</b>') : Hx('SayMenchForChromeIsInstalledInThisBrowser0744', "Mench for Chrome is installed in this browser.")) + '</span>'
      + (ext.connected ? '' : '<button type="button" class="btn small" data-mfcstart>' + Hx('SayConnectThisBrowser', "Connect this browser") + '</button>') + '</p>'
      // installed from the zip, it does not update itself: an older one than this site hands out is told how to bring it up to date
      + (old ? '<p class="mfcstate mfcold">' + icon('arrow-up') + '<span>' + Mx('SayThisBrowserHasVersionAndVersionIsReadyDownlo3br1', "This browser has version {} and version {} is ready. Download it below, put its folder in place of the old one, then press the reload arrow on Mench for Chrome in <b>chrome://extensions</b>.", esc(ext.version), esc(v)) + '</span></p>' : '');
    return appHead('ChromeExtension', v ? '<b class="hnum">' + esc(v) + '</b>' : '') + '<div class="mfc">'
      + '<div class="mfchero"><div class="mfclogo">' + pic('ChromeExtension', 'globe') + '</div><div><h2>' + esc(W('ChromeExtension')) + '</h2><p>' + Hx('SayMenchInYourBrowserYourCredentialsWhereYouSig05cr', "Mench, in your browser. Your credentials where you sign in, and every page you read, cross-referenced with Mench.") + '</p></div></div>'
      + '<ul class="mfcfeat">'
      + mfcFeature('key', Hx('SayYourCredentialsWhereYouSignIn02b2', "Your credentials, where you sign in"), Hx('SayOnASignInPageTheCredentialsYourVaultKeepsFor6bo0', "On a sign-in page, the credentials your vault keeps for that site are offered in the field. Choose one and it is filled in. A password is fetched only when it is filled, one at a time."))
      + mfcFeature('floppy-disk', Hx('SaySavedAndUpdatedWhenYouSaySo', "Saved and updated when you say so"), Hx('SaySignInWithAPasswordYourVaultDoesNotHaveOrCha5h05', "Sign in with a password your vault does not have, or change one, and Mench for Chrome asks whether to save it or update the one it keeps. It suggests a strong password on a sign-up page."))
      + mfcFeature('camera', Hx('SaySnapAnyPage', "Snap any page"), Hx('SayOnePressReadsThePageYouAreOnItsKeyIdeasTheSo8m3c', "One press reads the page you are on: its key ideas, the sources it cites, and the users and posts of Mench it speaks of. Post its key ideas with the page as a source."))
      + mfcFeature('bookmark', Hx('SaySaveToYourContext', "Save to your context"), Hx('SayRightClickAPageOrWhatYouSelectedOnItAndChoos1rdr', "Right-click a page, or what you selected on it, and choose Save to my context on Mench: it opens here as a post to keep for your AIs, with the page it came from, limited to you until you choose who reads it. You read it and publish it yourself. From version 1.1.0."))
      + '</ul>' + state
      + '<section class="mfcsec"><h2>' + Hx('SayInstallIt', "Install it") + '</h2>'
      + '<a class="btn mfcdl" href="' + esc(here) + '/download" target="_self" download>' + icon('download') + '<span>' + Hx('SayDownloadForChrome8l7w', "Download for Chrome") + '</span></a>'
      + '<ol class="mfcsteps"><li>' + Hx('SayUnzipTheDownloadItIsAFolderNamedMenchForChro1g5o', "Unzip the download. It is a folder named mench-for-chrome.") + '</li>'
      + '<li>' + Mx('SayOpenChromeExtensionsInChromeAndTurnOnDevelop1s1h', "Open <b>chrome://extensions</b> in Chrome and turn on <b>Developer mode</b>, at the top right.") + '</li>'
      + '<li>' + Mx('SayPressLoadUnpackedAndChooseTheMenchForChromeF9986', "Press <b>Load unpacked</b> and choose the mench-for-chrome folder.") + '</li>'
      + '<li>' + Hx('SayPinItFromThePuzzlePieceInTheToolbarOpenItAnd61am', "Pin it from the puzzle piece in the toolbar, open it, and press Connect. You are brought back here to say yes.") + '</li></ol>'
      + '<p class="dim small">' + Hx('SayItWorksTheSameInEdgeBraveAndOtherBrowsersMad9awn', "It works the same in Edge, Brave and other browsers made on Chrome. Your credentials vault is for members who hold the superpower of Ideation; snapping pages is for every member.") + '</p></section>'
      + (ME ? mfcBrowsers(r) : '<p class="mfcsec dim">' + Hx('SaySignInToSeeTheBrowsersYouConnected9e38', "Sign in to see the browsers you connected.") + '</p>') + '</div>';
  };
  // The page a browser is connected on: who is signing in, what the browser will do, and the answer
  async function mfcPairPage(word) {
    if (!ME) return signInFirst();
    return appHead('ChromeExtension') + '<form class="agask mfcpair" data-mfcpair="' + esc(word) + '" novalidate>'
      + '<h2><span class="mfclogo small">' + pic('ChromeExtension', 'globe') + '</span><span>' + Hx('SayConnectThisBrowserToYourMench22tx', "Connect this browser to your Mench") + '</span></h2>'
      + '<p class="agme">' + Hx('SayYouAreSignedInAs5v2g', "You are signed in as {}.", '<b>@' + esc(ME.handle) + '</b>') + '</p>'
      + '<label class="mfcname"><span>' + Hx('SayNameThisBrowser', "Name this browser") + '</span><input class="field" name="name" maxlength="60" value="' + esc(mfcName()) + '" autocomplete="off"></label>'
      + '<p class="hint">' + Hx('SayMenchForChromeWillActAsYouFromThisBrowserOnl83c8', "Mench for Chrome will act as you, from this browser only: it offers the credentials of your vault on the sites you sign in to, saves or updates one when you say so, and searches Mench for the pages you snap. Disconnect it on this page whenever you like.") + '</p>'
      + '<p class="err" role="alert" hidden></p>'
      + '<div class="agbtns"><a class="btn line" href="' + esc(urlOf('chromeext')) + '">' + Hx('SayNotNow', "Not now") + '</a><button class="btn" data-mfcgo>' + Hx('SayConnect', "Connect") + '</button></div></form>';
  }
  async function mfcPair(f) {
    const err = f.querySelector('[role=alert]'), go = f.querySelector('[data-mfcgo]'), say = text => { err.textContent = text; err.hidden = false; go.disabled = false; };
    go.disabled = true; err.hidden = true;
    const hi = await mfcAsk('hello');
    if (!hi) return say(Tx('SayMenchForChromeDidNotAnswerMakeSureItIsInstal89wb', "Mench for Chrome did not answer. Make sure it is installed and turned on in this browser, then press Connect in it again."));
    const r = await post('/api/ext/pair', { name: f.querySelector('[name=name]').value }).catch(() => null);
    if (!r || !r.ok) return say((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const took = await mfcAsk('pair', { nonce: f.dataset.mfcpair, token: r.token, member: r.member }, 4000);
    if (!took || !took.ok) {                                  // the browser did not take it: the key is taken back at once
      await post('/api/ext/forget', { id: r.id }).catch(() => null);
      return say((took && took.error) || Tx('SayThisRequestToConnectHasRunOutOpenMenchForChr097g', "This request to connect has run out. Open Mench for Chrome and press Connect again."));
    }
    history.replaceState(null, '', urlOf('chromeext'));
    f.outerHTML = '<div class="agask mfcdone"><h2><span class="mfclogo small">' + pic('ChromeExtension', 'globe') + '</span><span>' + Hx('SayThisBrowserIsConnected', "This browser is connected") + '</span></h2>'
      + '<p>' + Hx('SayMenchForChromeIsSignedInAsOpenItFromTheToolb98ul', "Mench for Chrome is signed in as {}. Open it from the toolbar to see your credentials, or snap the page you are on.", '<b>@' + esc(ME.handle) + '</b>') + '</p>'
      + '<p><a class="btn line" href="' + esc(urlOf('chromeext')) + '">' + Hx('SayYourBrowsers', "Your browsers") + '</a></p></div>';
  }
  document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-mfcpair]'); if (!f) return; e.preventDefault(); mfcPair(f); });
  // the extension's script came after the page asked it: the page is drawn again, once, now that it can answer
  let mfcReady = false;
  window.addEventListener('message', e => { if (e.source !== window || !e.data || e.data.menchExt !== 'ready' || mfcReady) return; mfcReady = true; if (route()[0] === 'chromeext' && !new URLSearchParams(location.search).get('pair') && !document.querySelector('.mfcstate')) render(); });
  document.addEventListener('click', async e => {
    const start = e.target.closest('[data-mfcstart]'), drop = e.target.closest('[data-mfcdrop]');
    if (start) { start.disabled = true; const r = await mfcAsk('start'); if (!r || !r.ok) { start.disabled = false; toast(Tx('SayMenchForChromeDidNotAnswerOpenItFromTheToolb83im', "Mench for Chrome did not answer. Open it from the toolbar and press Connect.")); } return; }
    if (drop) {
      if (!(await sure(Tx('SayDisconnect8skx', "Disconnect {}?", drop.dataset.name), Tx('SayDisconnect', "Disconnect"), Tx('SayMenchForChromeStopsWorkingInThatBrowserUntil3yoo', "Mench for Chrome stops working in that browser until it is connected again. Nothing in your vault changes.")))) return;
      const r = await post('/api/ext/forget', { id: drop.dataset.mfcdrop }).catch(() => null);
      if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
      toast(Tx('SayDisconnected', "Disconnected")); render();
    }
  });
