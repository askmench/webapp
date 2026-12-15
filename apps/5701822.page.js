  /* Relaunch: the briefing for whoever joins the work, as the server wrote it (apps/5701822.js) */
  views.relaunch = async () => {
    document.title = W('Relaunch') + ' | ' + SITE.name;
    const r = await get('/api/relaunch');
    return appHead('Relaunch', '<a class="btn line small" href="' + esc(r.text) + '">' + icon('file-lines') + '<span>' + Hx('SayPlainText', "Plain text") + '</span></a>') + '<div class="relaunch">' + r.html + '</div>';
  };
