// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: what another password app wrote into a file, read as credentials. What Mench is, in full: https://mench.com/about
// It is read in this browser and nowhere else. (It asks nothing of Chrome, so Node's tests read it as it is.)
export const FIELDS = ['title', 'url', 'username', 'password', 'notes', 'otp'];

// A table to rows of cells: cells apart by tabs, as copied from a spreadsheet, or by commas or semicolons, as an app exports them
export function table(text) {
  const s = String(text || '').replace(/^\ufeff/, ''), first = s.split(/\r?\n/, 1)[0] || '', sep = first.includes('\t') ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < s.length; i++) { const ch = s[i];
    if (quoted) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += ch; continue; }
    if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(c => c.trim())) rows.push(row); row = []; }
    else cell += ch; }
  row.push(cell); if (row.some(c => c.trim())) rows.push(row);
  return rows;
}
// Which column is which, by its heading: the names Apple Passwords, Chrome, 1Password, Bitwarden, LastPass, Dashlane and a hand-made sheet
// use. { headed, map }: each field a column number, or -1; `headed` is false when the first row is no heading.
const HEADS = { title: /^(name|title|account|site ?name|service|entry|item|label)$/, url: /^(urls?|uri|website|web ?site|site|login_?uri|address|link|web ?address|domain|location)$/,
  username: /^(user ?name|user|login|login_?name|login_?username|e-?mail|email ?address|user ?id|account ?name|id)$/, password: /^(password|pass|pwd|login_?password|pass ?word|secret|passcode)$/, notes: /^(notes?|extra|comments?|description|memo|remarks?|notesplain)$/,
  otp: /^(otp ?auth|otp ?secret|otp|totp|login_?totp|one[- ]?time ?(password|code)|2fa|authenticator|verification ?code)$/ };
export function columns(rows) {
  const head = (rows[0] || []).map(c => String(c).trim().toLowerCase()), map = Object.fromEntries(FIELDS.map(f => [f, -1]));
  for (const f of FIELDS) map[f] = head.findIndex((h, i) => HEADS[f].test(h) && !Object.values(map).includes(i));
  const headed = map.password >= 0 || (map.username >= 0 && map.url >= 0);
  if (headed) return { headed, map };
  const n = Math.max(0, ...rows.slice(0, 5).map(r => r.length)), order = n >= 4 ? ['title', 'url', 'username', 'password', 'notes'] : n === 3 ? ['title', 'username', 'password'] : ['title', 'password'];      // no heading: the usual order of a hand-made sheet
  return { headed, map: Object.fromEntries(FIELDS.map(f => [f, order.indexOf(f) < n ? order.indexOf(f) : -1])) };
}
export const credentialsOf = (rows, { headed, map }) => rows.slice(headed ? 1 : 0).map(r => Object.fromEntries(FIELDS.map(f => [f, map[f] >= 0 ? String(r[map[f]] ?? '').trim() : '']))).filter(e => e.password || (e.title && (e.username || e.notes || e.otp)));
// The same the other way: a file any password app reads, for whoever leaves
export const written = list => [['Title', 'URL', 'Username', 'Password', 'Notes', 'OTPAuth'], ...list.map(e => FIELDS.map(f => e[f] || ''))].map(r => r.map(c => /[",\r\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(',')).join('\r\n') + '\r\n';
