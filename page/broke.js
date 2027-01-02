  // https://mench.com/@3904955 Mench Tests
  /* ---------- what breaks on a page is told ----------
     An error of the page's code is a line in a console that nobody reads, and whoever pressed sees that nothing happens. So the server is told of it (apps/3904955.broke.js), once for each place in the code while a page is open, and what
     comes again and again is a task. Told are what the browser says of it, the lines of the code it came through and which app was open. Who it is is not: it is sent without the cookie that says so.

     Heard are the errors nobody caught, and those a part of the page caught and hands on: broke(e), as where a page could not be drawn. What came before this code ran was kept by the page itself (MENCH_BROKE, web/index.html), which tells
     it where this code never runs at all. What it gives is whether it was a fault of the code at all: then the reader is told that something broke, and not what.

     No fault of the code, and not told: an answer that did not come, was cut off or is none, which each browser says in words of its own; and an Error the page throws itself, with words for the reader. Nor is what another script did,
     such as an extension: the error has to come from a line of ours */
  const brokeHad = new Set(), FAULT = /^(?:Type|Reference|Range|Syntax|URI|Internal|NotFound|InvalidState|InvalidCharacter|HierarchyRequest|DataClone|IndexSize)Error$/, NO_WAY = /JSON|fetch|load failed|networkerror|network|internet|offline|cancell?ed|abort|timed out|hostname|secure connection/i;
  // what a page tells of itself and of nobody: without the cookie that says who is signed in, and whether the screen is touched, which tells an iPad from a Mac. Where it does not arrive it is told the next time
  const unnamed = (path, body) => { fetch(path, { method: 'POST', credentials: 'omit', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, touch: navigator.maxTouchPoints > 1 }) }).catch(() => {}); };
  function broke(e, at) {
    try {
      const says = String((e && e.message) || (at && at.message) || ''), is = String((e && e.name) || (/\b\w+Error\b/.exec(says) || [''])[0]), ours = location.origin + '/app'; if (!FAULT.test(is) || NO_WAY.test(says)) return false;
      const lines = String((e && e.stack) || '').split('\n').map(l => /([\w-]+:\/\/\S+?):(\d+)(?::\d+)?\)?$/.exec(l)).filter(Boolean).map(m => [m[1], Number(m[2])]); if (!lines.length && at && at.filename) lines.push([at.filename, at.lineno]);
      if (!lines.length || !lines[0][0].startsWith(ours)) return false; if (brokeHad.has(lines[0].join())) return true; brokeHad.add(lines[0].join());
      let app = ''; try { app = appPage; } catch (x) { /* before the page has begun */ }
      unnamed('/api/broke', { is, says: says.replace(/"([^"]*)"/g, (all, word) => (/^[\w$]+$/.test(word) ? all : '""')).slice(0, 300), at: lines.filter(([file]) => file.startsWith(ours)).slice(0, 12).map(([file, line]) => [file.slice(location.origin.length), line]), app }); return true;
    } catch (x) { return false; }
  }
  addEventListener('error', e => { if (e.message) broke(e.error, e); }); addEventListener('unhandledrejection', e => broke(e.reason));
  { const before = window.MENCH_BROKE; window.MENCH_BROKE = null; for (const e of before || []) broke(e.error, e); }
