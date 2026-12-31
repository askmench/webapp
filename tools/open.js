// Which rules still have to be read on their official page: by host and page. node tools/open.js [not|copy] [host part]
const l = JSON.parse(require('fs').readFileSync(__dirname + '/../out/law.json', 'utf8')), want = process.argv[2] || '', part = process.argv[3] || '';
const of = x => { const g = (k) => (new RegExp('^@' + k + ' (.*)$', 'm').exec(x.text) || [])[1] || ''; return { h: x.h, place: x.place, key: x.key, cite: g('LawCitation'), url: g('LawPage'), val: g('LawValue'), how: /^@LawNotRead/m.test(x.text) ? 'not' : /^@LawReadInACopy/m.test(x.text) ? 'copy' : 'read' }; };
const rows = l.intents.filter(x => x.kind === 'rule').map(of).filter(x => x.how !== 'read' && (!want || x.how === want) && (!part || x.url.includes(part)));
const hosts = new Map(); for (const r of rows) { const k = r.how + ' ' + r.place + ' ' + (r.url ? new URL(r.url).host : '-'); hosts.set(k, [...(hosts.get(k) || []), r]); }
if (!part) for (const [k, v] of [...hosts].sort((a, b) => b[1].length - a[1].length)) console.log(v.length, k);
else for (const r of rows) console.log([r.how, r.place, r.key, r.cite, r.val, r.url].join(' | '));
console.log(rows.length);
