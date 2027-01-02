  // https://mench.com/@12524 Uploads
  /* ---------- photos and videos in an intent ----------
     A file is sent to the server by itself, which answers its address; the address goes into the intent on a line of its
     own, where a card shows it as a picture or a video. A photo is made smaller here first (at most 2560 points on its
     long side), which also leaves behind what the camera wrote into it; the server checks and cleans whatever arrives. */
  const sizeOf = b => b >= 1048576 ? Tx('SayMB2heh', "{} MB", (b / 1048576).toFixed(b >= 10485760 ? 0 : 1)) : Tx('SayKB6buq', "{} KB", Math.max(1, Math.round(b / 1024)));
  async function smaller(file) {                            // a JPEG, PNG or WebP, drawn again no larger than it needs to be; anything else as it is
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || !window.createImageBitmap || file.size <= SITE.uploads.photo) return file;      // only a photo too large to take: the same file must stay the same bytes, so Mench knows it again
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }), MAX = 2560, k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
      const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const out = await new Promise(done => c.toBlob(done, type, 0.9));
      return out && (k < 1 || out.size < file.size || type === 'image/jpeg') ? out : file;
    } catch (e) { return file; }
  }
  // Where somebody with no account sends a photo, and what says whose it is: { to, as: { a header: what it holds } }, while the form they have the link of is open (apps/44328.page.js)
  let fileDoor = null;
  function sendFile(blob, onPart, sealed, voice, paper, call) {      // paper: it may be a PDF, which is kept sealed alone; call: a recording of a call, of which only what is said is kept
    return new Promise(resolve => {
      const x = new XMLHttpRequest();
      x.open('POST', fileDoor ? fileDoor.to : '/api/media' + (sealed || voice ? '?' + [sealed ? 'sealed=1' : '', voice ? 'voice=1' : '', paper ? 'paper=1' : '', call ? 'call=1' : ''].filter(Boolean).join('&') : '')); x.setRequestHeader('x-mench', 'upload'); for (const [k, v] of Object.entries(fileDoor ? fileDoor.as : {})) x.setRequestHeader(k, v); if (appNow()) x.setRequestHeader('x-mench-app', appNow()); x.setRequestHeader('content-type', blob.type || 'application/octet-stream');
      x.upload.onprogress = e => { if (e.lengthComputable) onPart(e.loaded / e.total); };
      x.onload = () => { let r = null; try { r = JSON.parse(x.responseText); } catch (e) { /* not ours */ } menuNums(); resolve(r && typeof r === 'object' ? r : { ok: false, error: Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again") }); };
      x.onerror = x.onabort = () => resolve({ ok: false, error: Tx('SayTheUploadWasInterruptedCheckYourConnectionAn39wp', "The upload was interrupted. Check your connection and try again") });
      x.send(blob);
    });
  }
