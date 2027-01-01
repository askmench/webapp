/* What the corrections of tools/fixes.js change, rule by rule: out/corrections.json, and a count. Run: node tools/list.js */
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), make = env => { execFileSync('node', [path.join(__dirname, 'make.js')], { env: { ...process.env, ...env } }); return JSON.parse(fs.readFileSync(path.join(D, 'out/law.json'), 'utf8')); };
const fixed = make({ FIXES: '1' }), now = make({});
const read = t => { const l = t.split('\n'), at = k => (new RegExp('^@' + k + ' (.*)$', 'm').exec(t) || [])[1] || ''; return { title: l[0], says: l.slice(3).join('\n').split('\n@')[0].trim(), cite: at('LawCitation'), value: at('LawValue'), changes: at('LawChanges'), page: at('LawPage'), up: l[l.length - 1] }; };
const A = new Map(now.intents.map(i => [i.h, i])), B = new Map(fixed.intents.map(i => [i.h, i])), out = [];
const place = i => { const m = /@(?:CITY:([A-Z-]+\/[A-Za-z]+)|([A-Za-z]+)RentalLaw)/g; let c = '', p = ''; for (const x of i.text.matchAll(m)) { if (x[1]) c = x[1]; else p = x[2]; } return { city: c, place: p }; };
for (const [h, b] of B) { if (!/@LawCitation/.test(b.text)) continue; const a = A.get(h), y = read(b.text), x = a && read(a.text); if (!a) { out.push({ h, what: 'new', ...place(b), now: null, then: y }); continue; } if (a.text === b.text) continue; const d = ['title', 'says', 'cite', 'value', 'changes', 'up', 'page'].filter(k => x[k] !== y[k]); out.push({ h, what: d.join(' ') || 'day', ...place(b), now: x, then: y }); }
for (const [h, a] of A) if (/@LawCitation/.test(a.text) && !B.has(h)) out.push({ h, what: 'gone', ...place(a), now: read(a.text), then: null });
fs.writeFileSync(path.join(D, 'out/corrections.json'), JSON.stringify(out, null, 1));
const n = {}; for (const x of out) n[x.what] = (n[x.what] || 0) + 1; console.log(out.length, n);
