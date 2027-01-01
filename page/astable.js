  // https://mench.com/@3898679 Interface
  /* ---------- what stands in columns, as a spreadsheet ----------
     Whatever an app shows in columns can be taken along as a file that Excel, Numbers and Google Sheets open. Its button stands at the end of the app's name wherever there is a table, and wherever the app says what the
     columns of its list are, as its code comes:

       asTable.reservations = () => [{ name, cols: [[what the column is called, line => what it says], …], rows: async () => [every line the list holds as it is narrowed now] }]

     A press on it is answered by Sheet (apps/13790.page.file.js), which says what a column may say. What is drawn with a button of its own for it has data-rvfile */
  const asTable = {}, tablesHere = () => [...document.querySelectorAll('#main table')].filter(t => t.tHead && t.rows.length > t.tHead.rows.length && !t.closest('.mktable, article.intent'));
  const fileOffers = () => { const says = asTable[route()[0]]; return says ? says() : tablesHere(); };
  function fileButton() {
    const at = document.querySelector('#main > .head h1'), had = document.querySelector('#main [data-astable]'), is = !!at && !!ME && !document.querySelector('#main [data-rvfile]') && fileOffers().length > 0; if (is === !!had) return;
    if (had) had.remove(); else at.insertAdjacentHTML('beforeend', '<button type="button" class="btn line small astable" data-astable aria-haspopup="dialog" title="' + Hx('SaySaveAsASpreadsheet', "Save as a spreadsheet") + '">' + icon('download') + '<span>' + Hx('SaySpreadsheet', "Spreadsheet") + '</span></button>');
  }
  if ('MutationObserver' in window) { let soon = 0; new MutationObserver(() => { clearTimeout(soon); soon = setTimeout(fileButton, 120); }).observe($('main'), { childList: true, subtree: true }); }
