  /* ---------- The site kept as an app (Shervin, 22 December 2026, 1:22 pm: "Let people install Mench on a phone") ----------
     The server says what the app is called and shows (sharecard.js, /manifest.webmanifest). A browser that can install it
     says so by an event, kept here until somebody presses Install. An iPhone and an iPad say nothing and do it from their
     Share menu, so there the line says how. It is one line at the top of the Apps page, and there is none where the site
     is open as an app already. */
  let installAsk = null;
  const asAnApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const onApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const installLine = () => asAnApp() ? '' : installAsk ? icon('mobile-screen') + '<span>' + Hx('SayKeepOnThisDeviceAsAnApp1wiv', "Keep {} on this device as an app.", esc(SITE.name)) + '</span><button type="button" class="btn" data-install>' + Hx('SayInstall', "Install") + '</button>'
    : onApple() ? icon('mobile-screen') + '<span>' + Mx('SayKeepOnThisDeviceAsAnAppPressShareThenAddToHo5pos', "Keep {} on this device as an app: press <b>Share</b>, then <b>Add to Home Screen</b>.", esc(SITE.name)) + '</span>' : '';
  const installBox = () => '<div class="instl" id="instl"' + (installLine() ? '' : ' hidden') + '>' + installLine() + '</div>';
  const installDraw = () => { const b = $('instl'); if (b) { b.innerHTML = installLine(); b.hidden = !b.innerHTML; } };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installAsk = e; installDraw(); });
  addEventListener('appinstalled', () => { installAsk = null; installDraw(); });
  document.addEventListener('click', async e => { if (!installAsk || !e.target.closest('[data-install]')) return; const ask = installAsk; installAsk = null; try { await ask.prompt(); await ask.userChoice; } catch (x) { /* the browser no longer offers it */ } installDraw(); });
