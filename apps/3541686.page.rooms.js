  // https://mench.com/@3541686 Messages
  /* ---------- people and agents in one conversation (apps/3541686.rooms.js) ----------
     An agent there speaks where it is named, where it is answered, or where its own work comes up. Who that is, a fixed rule of the server says, at no cost, a moment after the last letter: it stands over the box before anything is sent, and a press on its
     x keeps it out of this one message. */
  const rmAt = { key: '', who: [], no: new Set(), turn: 0, wait: 0 };
  const rmBox = r => (r.agents && r.kind === 'groups' ? '<p class="chatwho rmwho" id="chatspeaks" role="status" hidden></p>' : '');
  const rmQuiet = () => (rmAt.key === chatState.key ? [...rmAt.no] : []);      // those its writer said no to, for the message that is sent
  function rmDraw() {
    const at = $('chatspeaks'); if (!at) return; const who = rmAt.who.filter(a => !rmAt.no.has(a.handle)); at.hidden = !who.length;
    at.innerHTML = icon('robot') + '<span>' + who.map(a => '<span class="rmone"><span>' + Hx('SayAnswers0bff', "{} answers", '<b>' + esc(a.name) + '</b>') + '</span>' + (a.why === 'named' ? '' : '<button type="button" class="tdots" data-rmno="' + esc(a.handle) + '" aria-label="' + Hx('SayDoesNotAnswerThisOne9ekm', "{} does not answer this one", esc(a.name)) + '" title="' + Hx('SayDoesNotAnswerThisOne9ekm', "{} does not answer this one", esc(a.name)) + '">' + icon('times') + '</button>') + '</span>').join(' ') + '</span>';
  }
  async function rmAsk() {
    const box = $('chatbox'), f = box && box.closest('[data-chatsend]'); if (!f || !$('chatspeaks')) return; const text = box.value, turn = ++rmAt.turn; if (!text.trim()) { rmAt.who = []; rmAt.no.clear(); return rmDraw(); }
    const r = await post('/api/inbox/speaks', { to: f.dataset.chatsend.split('+'), text, reply: chatState.reply ? chatState.reply.tag : undefined }).catch(() => null); if (turn !== rmAt.turn || !r || !r.ok) return; rmAt.who = r.agents; rmDraw();
  }
  const rmSoon = () => { if (!$('chatspeaks')) return; if (rmAt.key !== chatState.key) Object.assign(rmAt, { key: chatState.key, who: [], no: new Set() }); clearTimeout(rmAt.wait); rmAt.wait = setTimeout(rmAsk, 350); };
  document.addEventListener('input', e => { if (e.target.id === 'chatbox') rmSoon(); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rmno]'); if (b) { e.preventDefault(); rmAt.no.add(b.dataset.rmno); rmDraw(); const box = $('chatbox'); if (box) box.focus(); } else if (e.target.closest && e.target.closest('[data-mreply], [data-mreoff]')) setTimeout(rmSoon); });
