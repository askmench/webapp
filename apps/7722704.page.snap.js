  /* An intent started somewhere else (Mench for Chrome's Snap): /#compose= and its words open the writing window with them,
     to read, change and publish; nothing is published by the address itself. Signed out, the words wait in this tab while
     the member signs in. The words travel after the #, which is never sent to the server. */
  function composeWaiting() {
    let text = ''; try { text = sessionStorage.getItem('menchCompose') || ''; } catch (e) { return; }
    if (!text || !ME) return; try { sessionStorage.removeItem('menchCompose'); } catch (e) { /* kept, and offered again */ }
    setTimeout(() => composer({ text: text.slice(0, 12000) }), 60);
  }
  function composeFromHash() {
    const m = /^#compose=([\s\S]*)$/.exec(location.hash); if (!m) return;
    let text = ''; try { text = decodeURIComponent(m[1]); } catch (e) { return; }
    history.replaceState(history.state, '', location.pathname + location.search);
    if (!text.trim()) return;
    try { sessionStorage.setItem('menchCompose', text.slice(0, 12000)); } catch (e) { if (ME) composer({ text: text.slice(0, 12000) }); return; }
    if (ME) composeWaiting(); else go(loginFor());
  }
  /* Save from the browser (Mench for Chrome's Snap): /#keep= carries the page's address, its title, what was selected and what
     the page says of itself. The server writes the intent that would keep it (about its writer and limited to them, until they
     name another entity) and the writing window opens with it, to read, change and publish: nothing is saved by the address
     itself. Signed out, it waits in this tab while the member signs in. */
  function keepWaiting() {
    let raw = ''; try { raw = sessionStorage.getItem('menchKeep') || ''; } catch (e) { return; }
    if (!raw || !ME) return; try { sessionStorage.removeItem('menchKeep'); } catch (e) { /* kept, and offered again */ }
    let k = null; try { k = JSON.parse(raw); } catch (e) { return; }
    if (!k || typeof k !== 'object') return;
    setTimeout(async () => {
      const r = await post('/api/chromeextension/keep', { url: String(k.u || ''), title: String(k.t || ''), text: String(k.s || ''), description: String(k.d || '') }).catch(() => null);
      if (r && r.ok) { composer({ text: r.text }); if (r.cut) toast(Tx('SayThatSelectionIsLongerThanIsKeptAtOnceItsBegi1d26', "That selection is longer than is kept at once: its beginning is here")); }
      else toast((r && r.error) || Tx('SayThatPageCouldNotBeReadForSaving', "That page could not be read for saving"));
    }, 60);
  }
  function keepFromHash() {
    const m = /^#keep=([\s\S]*)$/.exec(location.hash); if (!m) return;
    let raw = ''; try { raw = decodeURIComponent(m[1]); } catch (e) { return; }
    history.replaceState(history.state, '', location.pathname + location.search);
    if (!raw.trim() || raw.length > 40000) return;
    try { sessionStorage.setItem('menchKeep', raw); } catch (e) { return; }
    if (ME) keepWaiting(); else go(loginFor());
  }
  /* Save to Leads: /#lead= carries the same of a page that is about somebody to be won, and the window of a new lead opens with it (apps/5699101.page.leads.js), to read, change and add: its title as who they are, its address, and
     what was selected as the details. An email address and a phone number that stand in what was selected go into their own fields. Signed out, it waits in this tab as well. */
  const leadOf = k => { const said = String(k.s || ''), first = re => (re.exec(said) || [''])[0].trim(), email = first(/[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}/i), phone = first(/(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b|\+\d[\d\s().-]{7,16}\d/);
    return { name: String(k.t || '').replace(/\s+/g, ' ').trim().slice(0, 120), link: String(k.u || ''), email, phone, details: [email, phone].filter(Boolean).reduce((t, x) => t.split(x).join('…'), said || String(k.d || '')).trim().slice(0, 2000) }; };      // (what is known of how to reach them stands in its field alone: the details are read by whoever they ask)
  function leadWaiting() {
    let k = null; try { k = JSON.parse(sessionStorage.getItem('menchLead') || 'null'); if (!k || !ME) return; sessionStorage.removeItem('menchLead'); } catch (e) { return; }
    if (typeof k === 'object') setTimeout(() => late('plNew', leadOf(k)), 60);
  }
  function leadFromHash() {
    const m = /^#lead=([\s\S]*)$/.exec(location.hash); if (!m) return; let raw = ''; try { raw = decodeURIComponent(m[1]); } catch (e) { return; }
    history.replaceState(history.state, '', location.pathname + location.search); if (!raw.trim() || raw.length > 40000) return; try { sessionStorage.setItem('menchLead', raw); } catch (e) { return; }
    if (ME) leadWaiting(); else go(loginFor());
  }
  const snapFromHash = () => { composeFromHash(); keepFromHash(); leadFromHash(); };
  const snapWaiting = () => { composeWaiting(); keepWaiting(); leadWaiting(); };
