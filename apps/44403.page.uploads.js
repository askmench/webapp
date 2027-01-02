  /* Photos and videos in an intent, sent from the window New: chosen, pasted or dropped, each goes into the words as a reference to the entity that stands for it, on a line of its own, where a card shows it.
     How a file is made smaller and sent: page/media.js. */
  const UP = { busy: 0 };
  /* Who reads an intent decides how a file of it is kept. One a few read is kept encrypted, and handed to them alone, by this site
     (server.js); one everyone reads has an address of its own. That is known as the file is sent, and where it changed since, the file is
     sent once more as the intent is published (sealFiles). */
  const fewRead = text => { const w = whoOf(text); return w.mine || w.ps.length > 0 || w.others.length > 0; }, sentOpen = new Map();      // sentOpen: what this window sent to be read by everyone: the name it has → the file
  async function sealFiles(text) {
    if (fewRead(text)) for (const [name, blob] of sentOpen) { const at = '@' + name + '(?![A-Za-z0-9])'; if (!new RegExp(at, 'i').test(text)) continue;
      const r = await sendFile(blob, () => {}, true); if (!r.ok) return { error: r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again") };
      text = text.replace(new RegExp(at, 'gi'), '@' + r.handle); }
    return { text };
  }
  async function upload(files) {
    const ta = $('ta'), bar = $('upbar'), lim = SITE.uploads;
    if (!ta || !bar || !lim || !files.length) return;
    const say = (text, bad) => { bar.hidden = !text; bar.className = 'upbar' + (bad ? ' bad' : ''); bar.textContent = text; };
    if (UP.busy) return say(Tx('SayOneAtATimeWaitForTheUploadToFinish4f00', "One at a time: wait for the upload to finish"), true);
    const list = [...files].slice(0, Number(decides('FilesPutInAtOnce')));
    UP.busy = 1; $('pub').disabled = true;
    let failed = '';
    for (let i = 0; i < list.length; i++) {
      const f = list[i], video = /^video\//.test(f.type), name = f.name || (video ? Tx('SayVideo4m90', "video") : Tx('SayPhoto793q', "photo")), label = list.length > 1 ? Tx('SayOf8xj0', "{} of {}: {}", i + 1, list.length, name) : name;
      if (!/^(image|video)\//.test(f.type)) { failed = Tx('SayIsNotAPhotoOrAVideo0dff', "{} is not a photo or a video", f.name || Tx('SayThatFile', "That file")); continue; }
      say(Tx('SayPreparing1gz1', "Preparing {}…", label));
      const blob = video ? f : await smaller(f);
      if (blob.size > (video ? lim.video : lim.photo)) { failed = (video ? Tx('SayIsTooLargeAVideoCanBeUpTo9c8l', "{} is too large: a video can be up to {}", f.name || Tx('SayThatFile', "That file"), sizeOf(lim.video)) : Tx('SayIsTooLargeAPhotoCanBeUpTo4jhq', "{} is too large: a photo can be up to {}", f.name || Tx('SayThatFile', "That file"), sizeOf(lim.photo))); continue; }
      const few = fewRead(ta.value), r = await sendFile(blob, part => say(Tx('SaySendingOf3ese', "Sending {}: {}% of {}", label, (Math.round(part * 100)), sizeOf(blob.size))), few);
      if (!r.ok) { failed = r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"); continue; }
      if (!few) sentOpen.set(r.handle, blob);
      if (!$('ta')) break;                                   // the reader left the page while it was on its way
      const at = ta.selectionStart, before = ta.value.slice(0, at), after = ta.value.slice(ta.selectionEnd);
      ta.setRangeText((before && !before.endsWith('\n') ? '\n' : '') + '@' + r.handle + (after.startsWith('\n') ? '' : '\n'), at, ta.selectionEnd, 'end');      // the intent references the entity that stands for the file, on a line of its own
      ta.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(sg.timer); closeSug(); plan();
    }
    UP.busy = 0; if ($('pub')) $('pub').disabled = false;
    say(failed || (files.length > list.length ? Tx('SayTheFirstAreHerePutTheOtherInNext8iyk', "The first {} are here. Put the other {} in next", n(list.length), n(files.length - list.length)) : ''), true);
  }
  // Under the text: every photo, video and voice note the intent references, as it will be shown, in the order the words
  // reference them (the server names the references in that order). None has a button to take it out: it is there for as
  // long as its reference is in the words, and leaves when the reference is deleted.
  function upPreview(refs) {
    const box = $('uppre');
    if (!box) return;
    const seen = new Set(), files = (refs || []).filter(x => x.file && !seen.has(String(x.name).toLowerCase()) && seen.add(String(x.name).toLowerCase())), key = files.map(x => x.name + ' ' + x.value).join('\n');
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.innerHTML = files.map(x => '<figure' + (x.file.kind === 'audio' ? ' class="voice"' : '') + ' title="@' + esc(x.name) + '">' + (x.file.kind === 'audio' ? '<audio controls preload="metadata" src="' + esc(x.file.url) + '"></audio>' : x.file.kind === 'document' ? paperLink(x.file) : x.file.kind === 'video' ? '<video src="' + esc(x.file.url) + '#t=0.1" muted playsinline preload="metadata"></video>' : '<img src="' + esc(x.file.url) + '" alt="@' + esc(x.name) + '" loading="lazy">') + '</figure>').join('');
  }
  document.addEventListener('change', e => { if (e.target.id === 'upfile') { upload(e.target.files); e.target.value = ''; } });
  document.addEventListener('click', e => { if (e.target.closest('[data-upload]')) { e.preventDefault(); const f = $('upfile'); if (f) f.click(); } });
  document.addEventListener('paste', e => { if (e.target.id !== 'ta' || !SITE.uploads) return; const files = [...(e.clipboardData ? e.clipboardData.files : [])].filter(f => /^(image|video)\//.test(f.type)); if (files.length) { e.preventDefault(); upload(files); } });
  document.addEventListener('dragover', e => { if (SITE.uploads && $('ta') && e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); document.querySelector('.write').classList.add('over'); } });
  document.addEventListener('dragleave', e => { const w = document.querySelector('.write'); if (w && !e.relatedTarget) w.classList.remove('over'); });
  document.addEventListener('drop', e => { const w = document.querySelector('.write'); if (!w || !SITE.uploads || !e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); w.classList.remove('over'); upload(e.dataTransfer.files); });

