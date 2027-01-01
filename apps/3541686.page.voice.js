  /* ---------- an AI model spoken with ----------
     The microphone in the box of a conversation with an AI model turns what its member says into words, and sends them once they stop. The answer is read out to them, and then it listens again, until they press the button once more or say nothing.
     Their browser does all of it on their own computer: the button stands only where it can (processLocally), and only a voice of the computer reads. So nobody hears them but the computer, no sound is kept or sent, and it costs no more than typing */
  const Speech = window.SpeechRecognition, voice = { on: '', rec: null, heard: '', lang: '', reads: false };
  const voiceCan = () => typeof Speech === 'function' && typeof Speech.available === 'function' && 'processLocally' in Speech.prototype && ((navigator.userAgentData || {}).brands || []).length > 2;      // (a browser says who made it beside what it is built on. An app that only holds a page does not, and a page in one may close where this is asked)
  const voiceBtn = () => !voiceCan() ? '' : '<button type="button" class="btn line small chatadd" data-voice aria-pressed="' + !!voice.on + '" title="' + (voice.on ? Hx('SayStopListening', "Stop listening") : Hx('SaySpeak', "Speak")) + '" aria-label="' + (voice.on ? Hx('SayStopListening', "Stop listening") : Hx('SaySpeak', "Speak")) + '">' + icon(voice.on ? 'stop' : 'microphone') + '</button>';
  const voiceSay = text => { const at = document.querySelector('[data-chatsend] [data-msg]'); if (at) at.textContent = text; }, voiceShow = () => { const b = document.querySelector('[data-voice]'); if (b) b.outerHTML = voiceBtn(); };
  // the languages to ask for: the reader's own, then the one most people speak of its kind (en-CA, then en-US), since a browser knows few
  const voiceLangs = (own = navigator.language || 'en-US') => { let usual = ''; try { const x = new Intl.Locale(new Intl.Locale(own).language).maximize(); usual = x.language + '-' + x.region; } catch (e) {} return [...new Set([own, usual])].filter(Boolean); };
  async function voiceReady() {
    for (const lang of voiceLangs()) { const ask = { langs: [lang], processLocally: true }, is = await Speech.available(ask).catch(() => ''); if (!is || is === 'unavailable') continue;
      if (is !== 'available') { voiceSay(Tx('SayYourBrowserGetsWhatItNeedsToUnderstandYouTha8ofq', "Your browser gets what it needs to understand you. That happens once.")); if (!(await Speech.install(ask).catch(() => false))) continue; } voice.lang = lang; return true; }
    return false;
  }
  function voiceOff(why = '') { const rec = voice.rec; Object.assign(voice, { on: '', rec: null, reads: false }); if (rec) rec.abort(); if (window.speechSynthesis) speechSynthesis.cancel(); voiceShow(); voiceSay(why); }
  function voiceListen() {
    const box = $('chatbox'); if (!box || !voice.on) return voiceOff(); const rec = voice.rec = new Speech(), had = box.value.trim(); let said = ''; Object.assign(rec, { lang: voice.lang, processLocally: true, interimResults: true }); voiceSay(Tx('SayListening', "Listening"));
    rec.onresult = e => { said = [...e.results].map(r => r[0].transcript.trim()).join(' ').trim(); box.value = [had, said].filter(Boolean).join(' '); box.dispatchEvent(new Event('input', { bubbles: true })); };      // (kept as what is typed there is)
    rec.onerror = e => { if (voice.rec === rec && !['no-speech', 'aborted'].includes(e.error)) voiceOff(e.error === 'not-allowed' ? Tx('SayYourBrowserDoesNotLetThisSiteHearYou', "Your browser does not let this {site} hear you") : Tx('SayThatWasNotUnderstoodTryAgain8ank', "That was not understood. Try again")); };
    rec.onend = () => { if (voice.rec !== rec) return; voice.rec = null; if (!said || !box.isConnected) return voiceOff(); voiceSay(''); box.form.requestSubmit(); };
    rec.start();
  }
  // the words of an answer as somebody would say them: without what is only looked at (a chart, code, a picture), and no further than the number on Mench says, to the end of a sentence
  function voiceWords(el, most = longest('CharactersReadOut')) {
    const c = el.cloneNode(true); for (const x of c.querySelectorAll('.mkchart, .mktable, .mkcode, figure, svg, button, img, video')) x.remove(); for (const x of c.querySelectorAll('p, li, h3, h4, h5, blockquote')) x.append('\n');
    const all = c.textContent.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).flatMap(l => (/[.!?:…]$/.test(l) ? l : l + '.').split(/(?<=[.!?…])\s+/)).filter(s => /[\p{L}\d]/u.test(s)); let long = 0;
    return all.filter((s, i) => { long += s.length; return !i || long <= most; });
  }
  function voiceRead(li) {
    const at = li.querySelector('.mlong') || li, base = voice.lang.split('-')[0], all = speechSynthesis.getVoices().filter(v => v.localService), by = all.find(v => v.lang.replace('_', '-') === voice.lang) || all.find(v => v.lang.split(/[-_]/)[0] === base), says = by ? voiceWords(at) : []; if (!says.length) return voiceListen();
    voice.reads = true; voiceSay(Tx('SayReadingTheAnswerToYou', "Reading the answer to you")); says.forEach((s, i) => { const u = new SpeechSynthesisUtterance(s); u.voice = by; u.lang = by.lang; u.onstart = () => { if (!document.querySelector('[data-voice]')) voiceOff(); }; if (i === says.length - 1) u.onend = () => { voice.reads = false; if (voice.on) voiceListen(); }; speechSynthesis.speak(u); });
  }
  // as often as the conversation is drawn: an answer that came since is read out. Another conversation ends it
  function voiceDrawn(key, items) {
    if (!voice.on || voice.reads) return; if (voice.on !== key) return voiceOff(); const last = items.filter(m => m.type === 'msg').pop(); if (!last || last.mine || last.hashtag === voice.heard) return;
    const li = document.querySelector('.msg[data-mid="' + esc(last.hashtag) + '"]'); if (!li) return; voice.heard = last.hashtag; if (voice.rec) { const rec = voice.rec; voice.rec = null; rec.abort(); } voiceRead(li);
  }
  document.addEventListener('click', async e => {
    if (!e.target.closest || !e.target.closest('[data-voice]')) return; if (voice.on) return voiceOff(); const all = document.querySelectorAll('.msg[data-mid]'), last = all[all.length - 1];
    Object.assign(voice, { on: chatState.key, heard: last ? last.dataset.mid : '' }); voiceShow(); if (window.speechSynthesis) speechSynthesis.getVoices();      // (the first time a browser is asked for its voices it only begins to look for them)
    if (!(await voiceReady())) return voiceOff(Tx('SayYourBrowserDoesNotUnderstandYourLanguageByIt98bm', "Your browser does not understand your language by itself yet")); if (voice.on) voiceListen();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && voice.on) voiceOff(); });      // nothing listens on a page nobody looks at
