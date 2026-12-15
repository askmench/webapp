  // the lines that were new settle into the list: one flash each, then they read like the rest (at once, for a reader who asked for less motion)
  function notesRead() {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.notes li.unread').forEach(li => {
      if (calm) return li.classList.remove('unread');
      li.addEventListener('animationend', () => li.classList.remove('unread', 'cleared'), { once: true });
      li.classList.add('cleared');
    });
  }
