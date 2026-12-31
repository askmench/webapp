  // https://mench.com/@4592 Data Types
  /* ---------- the value of a field, as a person says it ----------
     A line of an intent that opens with a reference to a field gives the rest of the line to it: "@DueDate 2026-12-31 17:00". What a field holds comes with the
     references of the intent, behind its name (apps/4592.js on the server): ":date hour", ":decimal CAD". The reference stays as it is written, and the value is said
     as a person says it: a day by its weekday, a number with what it counts, an address as the way there. Where it is not what the field holds, it stands as it was written.
     Whoever may change the intent presses a value and changes it where it stands. What does that is the Editor's own code, which comes with the first press (data-fv, apps/31911.page.js). */
  const fieldOf = (real, name) => { const says = (real && real.at && real.at.get('@' + low(name))) || ''; return says[0] === ':' ? says.slice(1).split(' ') : null; };      // [what it holds, what else is said of that], or null: no field
  // A day, and the hour where it has one: { at, hour, zone, exact }. With its offset from UTC it is an exact moment, and the reader's own clock tells it
  const WHEN = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(?:\s*(Z|[+-]\d{2}:?\d{2})|\s+([A-Za-z][A-Za-z0-9_+\/-]{1,40}))?)?$/;
  function whenOf(v) {
    const m = WHEN.exec(String(v || '').trim()); if (!m) return null;
    const at = m[6] ? new Date(m[0].replace(' ', 'T')) : new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    return isNaN(at) || (!m[6] && at.getDate() !== +m[3]) ? null : { at, hour: !!m[4], zone: m[7] || '', exact: !!m[6] };
  }
  const WHEN_SAYS = [{}, { hour: 'numeric', minute: '2-digit' }].map(hour => new Intl.DateTimeFormat(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', ...hour }));      // (made once: to make one takes longer than to say a hundred days with it)
  const whenSays = w => WHEN_SAYS[w.hour ? 1 : 0].format(w.at) + (w.zone ? ' ' + w.zone : '');
  // how far away that is: tomorrow, in 3 days, 2 weeks ago. Of what is more than a year away it is not said
  const whenFar = w => { const day = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5, days = day(w.at) - day(new Date()), far = Math.abs(days);
    return far > 365 ? '' : new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(...(far < 14 ? [days, 'day'] : far < 60 ? [Math.round(days / 7), 'week'] : [Math.round(days / 30.4), 'month'])); };
  // both, where a day stands by itself, as in the window of a task: '' where it is no day
  const whenBoth = v => { const w = whenOf(v); return w ? '<time datetime="' + esc(v) + '">' + esc(whenSays(w)) + '</time><small class="dim">' + esc(whenFar(w)) + '</small>' : ''; };
  // a number, and what it counts: minutes with the hours they make, an amount with its currency. One too long to be a number stays as it is written
  const numberSays = (v, unit) => !/^-?(\d+\.?\d*|\.\d+)$/.test(v) || v.replace(/\D/g, '').length > 15 ? '' : unit ? termSays({ value: v, unit }) : Number(v).toLocaleString(undefined, { maximumFractionDigits: 20, useGrouping: 'min2' });
  /* What a value says: { text, far, to }, or null where it is not what the field holds. `far`: how far away a day is; `to`: where a press on it leads, for one that is a way there */
  function valueSays([kind, more], v) {
    const says = (text, to) => (text ? { text, to } : null);
    if (kind === 'date' || kind === 'time') { const w = whenOf(v); return w && { text: whenSays(w), far: whenFar(w) }; }
    if (kind === 'decimal') return says(numberSays(v, more));
    if (kind === 'percent') return says(/^\d+(\.\d+)?$/.test(v) && v + '%');
    if (kind === 'boolean') return says(menuSay('YesOrNo', low(v)));
    if (kind === 'url') return says(/^https?:\/\/\S+$/.test(v) && v.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').replace(/^(.{47}).{2,}$/, '$1…'), v);
    if (kind === 'email') return says(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v, 'mailto:' + v);
    if (kind === 'phone') return says(/^\+?[\d\s().-]{7,}$/.test(v) && v, 'tel:' + v.replace(/[^\d+]/g, ''));
    return null;
  }
  const valueHtml = got => got.to ? '<a href="' + esc(got.to) + '"' + (/^https?:/.test(got.to) ? ' rel="noopener nofollow" target="_blank"' : '') + '>' + esc(got.text) + '</a>' : esc(got.text);
  /* The settings its reader turned off in an intent, by the hashtag of the intent: [{ field, row, at }], by their place. Such a line is out of the intent, and stays where it stood, off, for as long as the page
     stands, so that a press puts it back. row: its place among the lines that are drawn; at: among all the lines of the intent. In both, those that are off are counted */
  const turned = new Map(), editsOf = p => p.edits || turned.has(low(p.hashtag)) ? p.hashtag : '';      // editsOf: what rich is told of an intent whose fields its reader may change
  function turnedIn(tag, rows, real) { for (const x of turned.get(low(tag)) || []) if (!fieldOf(real, x.field) && x.row <= rows.length) { rows.splice(x.row, 0, '@' + x.field); real.add('@' + low(x.field)); real.at.set('@' + low(x.field), ':off'); } }
  /* The line of a field, or '' where it is drawn as any other line. ref: its reference, drawn; F: what the field holds; name: the handle the line opens with; v: what it says; nth: which of the
     lines of that field it is; edits: whether its reader may change it; row: its place among the lines drawn */
  function fieldLine(ref, F, name, v, nth, edits, row) {
    const kind = F[0], turns = kind === 'on' || kind === 'off'; if (/…$/.test(v) || (!v && !turns && kind !== 'one')) return '';      // cut off for a preview; or the field is only named here, and given nothing
    const picks = kind === 'one', got = turns || picks ? null : valueSays(F, v), away = got && got.far ? ' <small class="fvf">' + esc(got.far) + '</small>' : '', line = says => '<div class="fvl' + (kind === 'off' ? ' off' : '') + '">' + ref + ' ' + says + away + '</div>';
    if (!edits || (v && (turns || picks || /(^|[\s(\[{"'])(?:\*{2,3}|_{2,3}|~~|[+\-!?:;.,|=_~^*])?[@#][A-Za-z0-9]/.test(v)))) return got ? line('<span class="fv">' + valueHtml(got) + '</span>') : '';      // (a line that names anything else is changed in the Editor)
    const at = ' data-fv="' + esc(name) + '" data-nth="' + nth + '" data-was="' + esc(v) + '" data-kind="' + esc(F.join(' ')) + '"', say = Tx('SayChange7gv7', "Change @{}", picks ? F[1] : name);
    if (turns) return line('<button type="button" class="fvs" role="switch" aria-checked="' + (kind === 'on') + '" aria-label="@' + esc(name) + '" data-row="' + row + '"' + at + '><i></i></button>');
    const press = (cls, body, pops = 'dialog') => '<button type="button" class="' + cls + '"' + at + ' aria-haspopup="' + pops + '" aria-expanded="false" title="' + esc(say) + '">' + body + '</button>';
    return picks ? line(press('fv of', '<span>' + esc(F.slice(2).join(' ')) + '</span>' + icon('chevron-down'), 'menu')) : got && !got.to ? line(press('fv', '<span>' + valueHtml(got) + '</span>' + icon('pen')))
      : line('<span class="fvt">' + (got ? valueHtml(got) : esc(v)) + '</span> ' + press('fvx', '<span class="vh">' + esc(say) + '</span>' + icon('pen'))).replace('"fvl"', '"fvl words"');      // (words, and an address, are read as the text around them is: what changes them stands behind them)
  }
  /* A box for a web address, typed as people write one, with https:// or without. The server makes it whole, and says no to what is none (web, apps/4592.js) */
  const webBox = () => ' type="text" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" pattern="\\s*([hH][tT][tT][pP][sS]?:\\/\\/)?[^\\s\\/@]+\\.[^\\s\\/@]{2,}(\\/\\S*)?\\s*" placeholder="' + Hx('SayExampleCom8car', "example.com") + '"';
  // what a setting takes, by the data type it is placed under: how it is asked for, and whether what was typed will do
  const SET_KINDS = {
    decimal: { type: 'text', mode: 'decimal', ok: v => /^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(v), bad: () => Tx('SayEnterANumber', "Enter a number"), put: v => v.replace(/,/g, '') },
    percent: { type: 'text', mode: 'decimal', ok: v => /^\d+(\.\d+)?%?$/.test(v) && parseFloat(v) <= 100, bad: () => Tx('SayEnterAPercentageFrom0To1002pcl', "Enter a percentage, from 0 to 100"), put: v => v.replace(/%$/, '') },
    url: { type: 'text', mode: 'url', get hold() { return Tx('SayExampleCom8car', "example.com"); }, ok: v => /^(https?:\/\/)?[^\s\/@]+\.[^\s\/@]{2,}(\/\S*)?$/i.test(v), bad: () => Tx('SayEnterAWebAddressSuchAsExampleCom0x8i', "Enter a web address, such as example.com"), put: v => /^https?:\/\//i.test(v) ? v : 'https://' + v },
    email: { type: 'email', ok: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), bad: () => Tx('SayEnterAnEmailAddress', "Enter an email address") },
    phone: { type: 'tel', ok: v => /^\+?[\d\s().-]{7,20}$/.test(v) && v.replace(/\D/g, '').length >= 7, bad: () => Tx('SayEnterAPhoneNumber', "Enter a phone number") },
    date: { type: 'date', ok: v => /^\d{4}-\d{2}-\d{2}$/.test(v), bad: () => Tx('SayChooseADay', "Choose a day") },
    time: { type: 'datetime-local', ok: v => /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(v), bad: () => Tx('SayChooseADayAndATime', "Choose a day and a time"), put: v => v.replace('T', ' ').slice(0, 16), read: v => String(v).replace(' ', 'T') },
    boolean: { pick: true, ok: v => v === 'yes' || v === 'no', bad: () => Tx('SayChooseYesOrNo', "Choose yes or no") },
    text: { type: 'text', ok: v => v.length > 0 && v.length <= 200, bad: () => Tx('SayEnterUpTo200Characters76k6', "Enter up to 200 characters") } };
